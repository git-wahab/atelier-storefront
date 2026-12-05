/**
 * Store settings. Edit these before launch.
 *
 * Prices are SAMPLE values so the cart can show totals.
 * Replace them with your real prices, or load them from your store backend.
 * Text in [BRACKETS] anywhere in the project is placeholder copy.
 */
export const brandName = "TIG Atelier";
/**
 * The currency the shop falls back to, as an ISO 4217 code — not a symbol.
 *
 * A code, because that is what the API sends (`totals.currency`,
 * `order.currency`) and what the formatter below needs to pick the right
 * symbol and grouping. This value is only reached for a figure no server has
 * priced: the sample `prices` below, and the cart before a reconcile has come
 * back. Every figure the API gives is formatted in the currency the API named
 * with it.
 *
 * Change this one constant if the shop does not sell in rupees.
 */
export const currency = "PKR";

/**
 * The locale the figures are formatted for.
 *
 * Pinned rather than left to the runtime, so an order reads the same in the
 * browser, on the server and in the tests.
 */
export const moneyLocale = "en-US";

export const prices: Record<string, number> = {
  "whispering-crane-bird": 120,
  "midnight-bloom": 120,
};

/** Flat delivery charge. Set to 0 for free delivery. */
export const shippingFlat = 0;

/**
 * Tax rate in basis points: 850 is 8.5%, matching the API's `taxRateBp`.
 *
 * The API computes tax on the DISCOUNTED subtotal and does not tax delivery:
 *
 *     taxable = subtotal - discount
 *     tax     = round(taxable * taxRateBp / 10000)
 *     total   = taxable + tax + shipping
 *
 * The storefront must not charge from this figure. `POST /orders` returns the
 * authoritative amounts and the order keeps them forever, so changing the rate
 * tomorrow cannot rewrite what somebody already paid. This constant exists for
 * copy and for tests, not for arithmetic the customer is billed on.
 */
export const taxRateBp = 850;

export const sizes = ["S", "M", "L"];

/**
 * Flat garment measurements, a row per measurement.
 *
 * `bySize` is keyed by the entries of `sizes` above, so a size added there needs
 * a figure here; the chart renders an em dash for a size that has none.
 *
 * Taken flat across the garment, not around the body: chest width is about half
 * what a tape passed around the chest would read.
 *
 * NOTE: unlike `sizes` and `notes`, this has nowhere to point once the API is
 * wired up: `GET /settings` carries no measurements field. See "Deliberately
 * absent" in `Storefont API.md`. It needs adding to the admin panel.
 */
export const sizeChart: {
  unit: string;
  rows: { measurement: string; bySize: Record<string, number> }[];
} = {
  unit: "inches",
  rows: [
    { measurement: "Sleeve length", bySize: { S: 22, M: 23, L: 24 } },
    { measurement: "Body length", bySize: { S: 27, M: 28, L: 29 } },
    { measurement: "Chest width", bySize: { S: 22, M: 23, L: 24 } },
    { measurement: "Shoulder width", bySize: { S: 24, M: 25, L: 26 } },
    { measurement: "Armhole", bySize: { S: 11, M: 11.5, L: 12 } },
  ],
};

/**
 * The standing copy and contact details, as the shop shows them while no API
 * is configured. With one, the admin's Settings screen supplies them instead:
 * see `lib/shop-copy.ts`.
 */
export const notes = {
  shipping: "[SHIPPING NOTE]",
  returns: "[RETURNS NOTE]",
  fabric: "[FABRIC DETAILS]",
  fit: "[FIT NOTES]",
  care: "[CARE INSTRUCTIONS]",
  sizeGuide: "[SIZE GUIDE AND FIT NOTES]",
  delivery: "[DELIVERY TIMES AND RETURNS POLICY]",
  deliveryMethods: "[DELIVERY METHODS AND TIMES]",
  /** Where the embroidery sits, for the product page's specification. */
  embroidery: "Both sleeves, shoulder to cuff, mirrored",
};

export const contact = {
  email: "[EMAIL ADDRESS]",
  instagram: "[INSTAGRAM HANDLE]",
  otherSocial: "[OTHER SOCIAL]",
  hours: "[SUPPORT HOURS]",
  responseTime: "[RESPONSE TIME]",
};

const formatters = new Map<string, Intl.NumberFormat>();

/**
 * One formatter per currency, kept because building one is not cheap and a
 * cart rebuilds every figure on every keystroke.
 *
 * Two decimal places are forced rather than taken from the currency's own
 * convention. The API deals in minor units that are always a hundredth of a
 * major unit, so a figure it sends can always carry two places — and CLDR
 * says PKR has none, which would quietly round 23,500.50 to 23,501. A
 * checkout must not round a real amount away.
 *
 * Null for a code `Intl` will not take at all (anything that is not three
 * letters); `money` then prints the code beside the figure rather than
 * throwing in the middle of a render.
 */
function formatter(code: string): Intl.NumberFormat | null {
  const cached = formatters.get(code);
  if (cached) return cached;
  try {
    const made = new Intl.NumberFormat(moneyLocale, {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(code, made);
    return made;
  } catch {
    return null;
  }
}

/**
 * Formats a whole-unit amount in `code`, or in the shop's own currency where
 * no code is given.
 */
export function money(amount: number, code: string = currency): string {
  const format = formatter(code);
  if (!format) return `${code} ${amount.toFixed(2)}`;
  // `Intl` separates the code from the figure with a non-breaking space, so
  // "PKR" cannot wrap away from its amount. The layout already holds a price
  // on one line wherever it is shown, and an invisible character in a string
  // the project compares costs more than it buys: a plain space is what the
  // output is read, typed and asserted as.
  return format.format(amount).replace(/[\u00a0\u202f]/g, " ");
}

/**
 * Formats the integer minor units the API deals in: 12000 becomes 120.00,
 * in whichever currency `code` names — the one the API sent beside the
 * figure, so a total is never stamped with a symbol the shop does not charge
 * in.
 *
 * Every figure that comes back from the API goes through this one, and the
 * whole-unit `prices` map above goes through `money`. Keeping the two apart is
 * what stops a minor-unit figure rendering a hundred times too large.
 */
export function moneyMinor(minor: number, code: string = currency): string {
  return money(minor / 100, code);
}

export function priceOf(slug: string): number {
  // Guard with typeof, not `?? 0`: a plain object literal also answers for
  // inherited keys ("constructor", "toString"), which would hand money() a
  // function and throw on .toFixed.
  const price = prices[slug];
  return typeof price === "number" ? price : 0;
}
