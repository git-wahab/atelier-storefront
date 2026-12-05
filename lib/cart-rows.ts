import type { Img, LineStatus, Minor, ReconciledLine } from "./api-types";
import type { CartItem } from "./cart";
import { priceOf } from "./config";
import { getProduct, isRenderable } from "./products";

/**
 * One cart row, from whichever source priced it.
 *
 * `POST /cart/reconcile` is the real source: it returns the name, image,
 * remaining sizes and money for every line in one call. The fixture fills in
 * for it while no API is configured, which is how this shop renders during
 * design work and in the tests.
 *
 * Both the cart and the checkout render these, which is why they live here
 * rather than inside either page.
 */
export type Row = {
  slug: string;
  size: string;
  /** What the shopper asked for. */
  qty: number;
  name: string;
  image: Img | null;
  detail: string;
  /** Minor units, and it prices `buyableQty` rather than `qty`. */
  lineTotal: Minor;
  status: LineStatus;
  buyableQty: number;
  available: number | null;
  /** The sizes still made, for a sold-out line to offer instead. */
  sizes: string[];
  /** False once a design has stopped being sold: there is no page left to link to. */
  hasPage: boolean;
};

/** A readable name for a slug the shop can no longer tell us anything about. */
export function nameFromSlug(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

export function fixtureRow(i: CartItem): Row {
  const p = getProduct(i.slug);
  return {
    slug: i.slug,
    size: i.size,
    qty: i.qty,
    name: p?.name ?? nameFromSlug(i.slug),
    image: p && isRenderable(p) ? p.hoodie : null,
    detail: p ? `${p.fleece} fleece · Size ${i.size}` : `Size ${i.size}`,
    // `prices` is in whole units and the API is in minor units. Every figure
    // below this line is minor, so the conversion happens here, once.
    lineTotal: Math.round(i.qty * priceOf(i.slug) * 100),
    status: "ok",
    buyableQty: i.qty,
    available: null,
    sizes: [],
    hasPage: !!p,
  };
}

export function reconciledRow(l: ReconciledLine): Row {
  return {
    slug: l.slug,
    size: l.size,
    qty: l.qty,
    name: l.name ?? nameFromSlug(l.slug),
    image: l.image,
    detail: `Size ${l.size}`,
    lineTotal: l.lineTotal,
    status: l.status,
    buyableQty: l.buyableQty,
    available: l.available,
    sizes: l.sizes,
    hasPage: l.status !== "gone",
  };
}

/** The rows to render: the server's answer where there is one, the fixture otherwise. */
export function rowsFrom(items: CartItem[], lines: ReconciledLine[] | null): Row[] {
  return lines ? lines.map(reconciledRow) : items.map(fixtureRow);
}
