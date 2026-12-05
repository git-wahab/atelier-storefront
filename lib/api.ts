import type {
  CartConflict,
  CartLine,
  CartReconcile,
  CreateOrderRequest,
  Faq,
  Figure,
  Img,
  Order,
  Paginated,
  Product,
  ProductCard,
  ReconcileCartRequest,
  Settings,
  Single,
  ValidationError,
} from "./api-types";

/**
 * The storefront's client for the admin API.
 *
 * The base URL is deliberately public. The API has no authentication at all —
 * it decides who may call it from the request's Origin, against the admin's
 * `STOREFRONT_ORIGINS` allowlist — which means the browser is the intended
 * caller and there is no secret in the URL to protect. If a signed endpoint is
 * ever added, its key goes in a server-only variable: anything named
 * `NEXT_PUBLIC_*` is compiled into the bundle and is readable by everyone.
 *
 * Nothing here runs when the variable is unset, which is how the shop renders
 * from the local fixture during design work and in the tests.
 */
export function apiBase(): string | null {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  // Trailing slashes would double up against the paths below.
  return raw ? raw.replace(/\/+$/, "") : null;
}

/** The API's own limits on a cart, enforced here as well as in `lib/cart`. */
export const MAX_CART_LINES = 20;
export const MAX_LINE_QTY = 10;

/**
 * The field lengths `POST /orders` accepts.
 *
 * These drive the form's own `maxLength` attributes, so an over-long value is
 * never typed rather than being typed and then rejected by the server.
 */
export const ORDER_LIMITS = {
  email: 190,
  firstName: 80,
  lastName: 80,
  address1: 190,
  address2: 190,
  city: 120,
  postcode: 32,
  country: 80,
  phone: 40,
  discountCode: 40,
  customerNote: 1000,
} as const;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Status 0 means the call never reached the API: no base URL, or the network failed. */
export class ApiUnreachable extends ApiError {
  constructor(message: string) {
    super(0, message);
    this.name = "ApiUnreachable";
  }
}

async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const base = apiBase();
  if (!base) throw new ApiUnreachable("NEXT_PUBLIC_API_URL is not set");

  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (cause) {
    // An aborted request is the caller's own doing, so let it through as-is for
    // the caller to recognise; everything else is a dead network.
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiUnreachable(`POST ${path} could not be reached`);
  }

  // A 4xx or 5xx may still carry a useful body (a 422's field errors, a 409's
  // line conflicts), so read it either way and hand it to the caller.
  const payload: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, `POST ${path} answered ${res.status}`, payload);
  return payload as T;
}

/**
 * Prices and stock-checks a whole cart in one call.
 *
 * The response is the only thing a cart row should render from: it carries the
 * name, image, remaining sizes, unit price and line total, so the storefront
 * never fetches each product separately to draw one cart.
 */
export async function reconcileCart(
  items: CartLine[],
  options: { discountCode?: string; signal?: AbortSignal } = {},
): Promise<CartReconcile> {
  if (items.length === 0) throw new ApiError(0, "A cart must have at least one line");

  const body: ReconcileCartRequest = { items };
  if (options.discountCode) body.discountCode = options.discountCode;

  const payload = await postJson<Single<CartReconcile>>(
    "/cart/reconcile",
    body,
    options.signal,
  );

  // Check the envelope before handing it to a component. A wrong shape here
  // otherwise surfaces as a crash deep in render, pointing at the wrong thing.
  const data = payload?.data;
  if (!data || !Array.isArray(data.lines) || typeof data.totals?.total !== "number") {
    throw new ApiError(200, "POST /cart/reconcile answered in an unexpected shape", payload);
  }
  return data;
}

/**
 * Places the order. One transaction at the other end: either all of it
 * happened or none of it did.
 *
 * The response's figures are the authoritative ones and the order keeps them
 * forever, so a confirmation renders them and never recomputes them.
 */
export async function createOrder(
  order: CreateOrderRequest,
  signal?: AbortSignal,
): Promise<Order> {
  const payload = await postJson<Single<Order>>("/orders", order, signal);

  const data = payload?.data;
  if (!data || typeof data.orderNumber !== "string" || !Array.isArray(data.items)) {
    throw new ApiError(201, "POST /orders answered in an unexpected shape", payload);
  }
  return data;
}

/**
 * The failing lines from a 409, or null if this was some other failure.
 *
 * A 409 is not a validation failure: nothing the customer typed is wrong and
 * the same request would have worked a minute earlier, so it is worth telling
 * them apart. Note `errors` is an ARRAY here and an object on a 422 — the
 * reason both shapes are read through a function instead of by hand.
 */
export function conflictLines(error: unknown): CartConflict["errors"] | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  const body = error.body as CartConflict | null;
  return Array.isArray(body?.errors) ? body.errors : null;
}

/** The field errors from a 422, keyed by field path, or null for anything else. */
export function fieldErrors(error: unknown): ValidationError["errors"] | null {
  if (!(error instanceof ApiError) || error.status !== 422) return null;
  const errors = (error.body as ValidationError | null)?.errors;
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return null;
  return errors;
}

// ---------------------------------------------------------------- catalogue reads

/**
 * How long a page may serve a catalogue read from Next's cache, in seconds.
 *
 * Without it Next 14 caches a server `fetch` indefinitely, so a photograph
 * uploaded in the admin would never reach a built shop. The API already holds
 * stock behind a five-minute cache, so a minute here adds little.
 */
export const CATALOGUE_REVALIDATE = 60;

/** The most pages `fetchProducts` follows, so a looping `links.next` cannot hang a render. */
const MAX_PRODUCT_PAGES = 20;

/** A GET against the API. Null on a 404, so a missing product reads as "not found". */
async function getJson<T>(url: string): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: CATALOGUE_REVALIDATE },
    });
  } catch {
    throw new ApiUnreachable(`GET ${url} could not be reached`);
  }
  if (res.status === 404) return null;
  const payload: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, `GET ${url} answered ${res.status}`, payload);
  return payload as T;
}

// The contract (`Storefont API.md`) says every copy field below is always
// sent. An admin that is behind the contract still has to render a page rather
// than crash in the middle of one, so each field is read with a fallback, and
// the fields that were missing are reported once on the server console.

type Raw = Record<string, unknown>;

const reported = new Set<string>();
function reportMissing(slug: string, raw: Raw, keys: readonly string[]) {
  const missing = keys.filter((k) => raw[k] === undefined);
  const key = `${slug}:${missing.join(",")}`;
  if (missing.length === 0 || reported.has(key)) return;
  reported.add(key);
  console.warn(`[api] product "${slug}" arrived without: ${missing.join(", ")}`);
}

const text = (v: unknown): string => (typeof v === "string" ? v : "");
const textOrNull = (v: unknown): string | null => (typeof v === "string" ? v : null);
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

function image(v: unknown): Img | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Raw;
  if (typeof o.src !== "string" || o.src === "") return null;
  return {
    src: o.src,
    alt: text(o.alt),
    width: typeof o.width === "number" ? o.width : null,
    height: typeof o.height === "number" ? o.height : null,
  };
}

const CARD_KEYS = [
  "nameLead", "number", "fleece", "dot", "threads", "short", "motif", "motifNote",
] as const;
const DETAIL_KEYS = [
  "description", "story", "artHeading", "closeHeading", "sizes", "variants", "gallery", "figures",
] as const;

function toCard(raw: Raw): ProductCard {
  const slug = text(raw.slug);
  const name = text(raw.name);
  return {
    slug,
    name,
    nameLead: text(raw.nameLead) || name,
    nameTail: textOrNull(raw.nameTail),
    number: text(raw.number),
    fleece: text(raw.fleece),
    dot: text(raw.dot),
    threads: text(raw.threads),
    short: text(raw.short),
    motif: text(raw.motif),
    motifNote: text(raw.motifNote),
    price: typeof raw.price === "number" ? raw.price : 0,
    currency: text(raw.currency),
    isFeatured: raw.isFeatured === true,
    inStock: raw.inStock === true,
    hoodie: image(raw.hoodie),
  };
}

function toProduct(raw: Raw): Product {
  const card = toCard(raw);
  return {
    ...card,
    description: text(raw.description),
    story: text(raw.story),
    artHeading: list<unknown>(raw.artHeading).filter((s): s is string => typeof s === "string"),
    closeHeading: list<unknown>(raw.closeHeading).filter((s): s is string => typeof s === "string"),
    pair: textOrNull(raw.pair) || null,
    sizes: list<string>(raw.sizes),
    variants: list(raw.variants),
    gallery: list<unknown>(raw.gallery).map(image).filter((i): i is Img => i !== null),
    figures: list<Figure>(raw.figures).filter((f) => typeof f?.src === "string" && f.src !== ""),
    collections: list(raw.collections),
    related: list<Raw>(raw.related).filter(isProductRow).map(toCard),
  };
}

const isProductRow = (v: unknown): v is Raw =>
  !!v && typeof v === "object" && typeof (v as Raw).slug === "string";

/**
 * Every published product, as cards, in the API's own order.
 *
 * Follows `links.next` to the end, so a catalogue past one page is still whole.
 */
export async function fetchProducts(): Promise<ProductCard[]> {
  const base = apiBase();
  if (!base) throw new ApiUnreachable("NEXT_PUBLIC_API_URL is not set");

  const cards: ProductCard[] = [];
  let url: string | null = `${base}/products?per_page=60`;
  for (let page = 0; url && page < MAX_PRODUCT_PAGES; page++) {
    const payload: Paginated<unknown> | null = await getJson<Paginated<unknown>>(url);
    if (!payload || !Array.isArray(payload.data)) {
      throw new ApiError(200, "GET /products answered in an unexpected shape", payload);
    }
    for (const row of payload.data.filter(isProductRow)) {
      reportMissing(text(row.slug), row, CARD_KEYS);
      cards.push(toCard(row));
    }
    url = typeof payload.links?.next === "string" ? payload.links.next : null;
  }
  return cards;
}

/** One product with its gallery, figures and related cards; null when there is no such slug. */
export async function fetchProduct(slug: string): Promise<Product | null> {
  const base = apiBase();
  if (!base) throw new ApiUnreachable("NEXT_PUBLIC_API_URL is not set");

  const payload = await getJson<Single<unknown>>(
    `${base}/products/${encodeURIComponent(slug)}`,
  );
  if (payload === null) return null;
  if (!isProductRow(payload?.data)) {
    throw new ApiError(200, `GET /products/${slug} answered in an unexpected shape`, payload);
  }
  reportMissing(slug, payload.data, [...CARD_KEYS, ...DETAIL_KEYS]);
  return toProduct(payload.data);
}

// ---------------------------------------------------------------- settings

const NOTE_KEYS = [
  "shipping", "returns", "fabric", "fit", "care", "sizeGuide", "delivery", "deliveryMethods", "embroidery",
] as const;
const CONTACT_KEYS = ["email", "instagram", "otherSocial", "hours", "responseTime"] as const;

/** Each key read by name, so a missing or mistyped one is null rather than undefined. */
function pickText<K extends string>(source: unknown, keys: readonly K[]): Record<K, string | null> {
  const o = source && typeof source === "object" ? (source as Raw) : {};
  return Object.fromEntries(keys.map((k) => [k, textOrNull(o[k])])) as Record<K, string | null>;
}

/**
 * The shop-wide settings the admin's Settings screen holds: its standing
 * notes, contact details and commerce figures. Every value may be null — the
 * screen can be half-filled — and is read with the same revalidating cache as
 * the catalogue, so an edit reaches the shop within a minute.
 */
export async function fetchSettings(): Promise<Settings> {
  const base = apiBase();
  if (!base) throw new ApiUnreachable("NEXT_PUBLIC_API_URL is not set");

  const payload = await getJson<Single<unknown>>(`${base}/settings`);
  const data = payload?.data;
  if (!data || typeof data !== "object") {
    throw new ApiError(200, "GET /settings answered in an unexpected shape", payload);
  }
  const d = data as Raw;
  return {
    brandName: textOrNull(d.brandName),
    currency: textOrNull(d.currency),
    currencySymbol: textOrNull(d.currencySymbol),
    shippingFlat: typeof d.shippingFlat === "number" ? d.shippingFlat : null,
    taxRateBp: typeof d.taxRateBp === "number" ? d.taxRateBp : null,
    sizes: list<unknown>(d.sizes).filter((x): x is string => typeof x === "string"),
    notes: pickText(d.notes, NOTE_KEYS),
    contact: pickText(d.contact, CONTACT_KEYS),
  };
}

// ---------------------------------------------------------------- faqs

/**
 * The active FAQ entries, in the editor's order. Not paginated: the API sends
 * the whole list. An entry missing its question or answer is dropped rather
 * than shown half-empty.
 */
export async function fetchFaqs(): Promise<Faq[]> {
  const base = apiBase();
  if (!base) throw new ApiUnreachable("NEXT_PUBLIC_API_URL is not set");

  const payload = await getJson<Single<unknown>>(`${base}/faqs`);
  if (!Array.isArray(payload?.data)) {
    throw new ApiError(200, "GET /faqs answered in an unexpected shape", payload);
  }
  return payload.data
    .map((row) => {
      const o = row && typeof row === "object" ? (row as Raw) : {};
      return { question: text(o.question).trim(), answer: text(o.answer).trim() };
    })
    .filter((f) => f.question !== "" && f.answer !== "");
}

// ---------------------------------------------------------------- messages

/**
 * The field lengths `POST /contact` accepts, for the form's own `maxLength`
 * and `minLength`, so a value the server would refuse is never typed.
 */
export const CONTACT_LIMITS = {
  name: 120,
  email: 190,
  topic: 160,
  order: 40,
  messageMin: 10,
  messageMax: 5000,
} as const;

export type ContactMessage = {
  name: string;
  email: string;
  topic: string;
  order?: string;
  message: string;
  /** The honeypot. Sent as typed: a filled one is accepted and silently discarded. */
  website?: string;
};

/**
 * Sends a message to the admin's Messages screen, which also emails the staff.
 *
 * Called from the browser on purpose: the API limits messages per sender
 * (3 a minute, 10 an hour), and a call relayed through this app's server would
 * make every shopper the same sender. A 422 carries field errors — read them
 * with `fieldErrors` — and a 429 means that limit was reached.
 */
export async function sendContactMessage(body: ContactMessage, signal?: AbortSignal): Promise<void> {
  await postJson<unknown>("/contact", body, signal);
}

// ---------------------------------------------------------------- newsletter

/** `POST /newsletter`'s limits: the address, and the label for where the sign-up came from. */
export const NEWSLETTER_LIMITS = { email: 190, source: 40 } as const;

/**
 * Adds an address to the admin's newsletter list.
 *
 * The API answers `{ ok: true }` for an address already on the list too, so
 * there is one outcome to show and never a "you are already subscribed": that
 * would tell anyone whether an address is on the list. Called from the browser
 * for the same per-sender limit as `sendContactMessage`; a 422 is a malformed
 * address, a 429 that limit.
 */
export async function subscribeNewsletter(
  body: { email: string; source?: string; website?: string },
  signal?: AbortSignal,
): Promise<void> {
  await postJson<unknown>("/newsletter", body, signal);
}
