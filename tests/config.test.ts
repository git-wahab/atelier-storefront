import { describe, expect, it } from "vitest";
import {
  brandName,
  contact,
  currency,
  money,
  moneyMinor,
  notes,
  priceOf,
  prices,
  shippingFlat,
  sizeChart,
  sizes,
} from "@/lib/config";
import { products } from "@/lib/products";

describe("money", () => {
  it("prefixes the configured currency code", () => {
    expect(money(120)).toBe("PKR 120.00");
    expect(money(120).startsWith(currency)).toBe(true);
  });

  // The code and the figure are separated by a plain space. `Intl` puts a
  // non-breaking one there; `money` replaces it, so the string a developer
  // types is the string the page renders.
  it("separates the code from the figure with a plain space", () => {
    expect(money(120)).toContain(" ");
    expect(money(120)).not.toMatch(/[\u00a0\u202f]/);
  });

  it("always shows exactly two decimal places", () => {
    expect(money(0)).toBe("PKR 0.00");
    expect(money(5)).toBe("PKR 5.00");
    expect(money(5.5)).toBe("PKR 5.50");
    expect(money(5.55)).toBe("PKR 5.55");
  });

  it("rounds to the nearest cent", () => {
    expect(money(120.456)).toBe("PKR 120.46");
    expect(money(120.454)).toBe("PKR 120.45");
  });

  it("formats zero and negative amounts (refunds, discounts)", () => {
    expect(money(0)).toBe("PKR 0.00");
    // The sign leads the whole amount, which is how this locale writes it.
    expect(money(-5)).toBe("-PKR 5.00");
  });

  // `toFixed` used to round these down off binary float; `Intl` rounds the
  // decimal value half up instead, which is what a price should do.
  it("rounds exact-half cents up", () => {
    expect(money(1.005)).toBe("PKR 1.01");
    expect(money(2.675)).toBe("PKR 2.68");
    expect(money(0.005)).toBe("PKR 0.01");
  });

  // `toFixed` gave up at 1e21 and handed back exponential notation, which is
  // not a price. Grouped digits are at least readable as money.
  it("writes a very large amount out in full, grouped", () => {
    expect(money(1e21)).toBe("PKR 1,000,000,000,000,000,000,000.00");
  });

  it("names the currency rather than throwing on an amount that is not finite", () => {
    expect(money(Number.NaN)).toBe("PKRNaN");
    expect(money(Number.POSITIVE_INFINITY)).toBe("PKR\u221e");
  });

  // The server states the currency its figures are in, and the pages pass it
  // through, so a cart priced in dollars is shown in dollars.
  it("formats in a currency the caller names, in that currency's own style", () => {
    expect(money(120, "USD")).toBe("$120.00");
    expect(money(120, "EUR")).toBe("\u20ac120.00");
  });

  // An unknown code would make `Intl` throw, which must not take a page down.
  it("falls back to the code and the figure for a currency it cannot format", () => {
    expect(money(120, "NOT-A-CODE")).toBe("NOT-A-CODE 120.00");
  });
});

describe("priceOf", () => {
  it("returns the configured price for a known slug", () => {
    expect(priceOf("whispering-crane-bird")).toBe(120);
    expect(priceOf("midnight-bloom")).toBe(120);
  });

  it("returns 0 for an unknown slug instead of undefined", () => {
    expect(priceOf("no-such-product")).toBe(0);
  });

  it("returns 0 for an empty slug", () => {
    expect(priceOf("")).toBe(0);
  });

  it("does not resolve inherited Object properties as prices", () => {
    expect(priceOf("constructor")).toBe(0);
    expect(priceOf("toString")).toBe(0);
    expect(priceOf("__proto__")).toBe(0);
  });

  it("never returns a non-number, so money() is always safe", () => {
    for (const slug of ["whispering-crane-bird", "nope", ""]) {
      expect(typeof priceOf(slug)).toBe("number");
      expect(Number.isNaN(priceOf(slug))).toBe(false);
    }
  });
});

describe("price table", () => {
  it("has an entry for every product in the catalogue", () => {
    for (const product of products) {
      expect(prices).toHaveProperty(product.slug);
      expect(priceOf(product.slug)).toBeGreaterThan(0);
    }
  });

  it("has no stale entries for products that no longer exist", () => {
    const slugs = products.map((p) => p.slug);
    for (const slug of Object.keys(prices)) {
      expect(slugs).toContain(slug);
    }
  });
});

describe("store settings", () => {
  // An ISO 4217 code, not a symbol: it is what `Intl` formats with, and what
  // the API states its own figures in.
  it("exposes an ISO 4217 currency code", () => {
    expect(currency).toBe("PKR");
    expect(currency).toMatch(/^[A-Z]{3}$/);
  });

  it("offers the three sizes the size picker renders, in ascending order", () => {
    expect(sizes).toEqual(["S", "M", "L"]);
  });

  it("has no duplicate sizes, so React keys stay unique", () => {
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it("treats shipping as a usable number", () => {
    expect(typeof shippingFlat).toBe("number");
    expect(shippingFlat).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(shippingFlat)).toBe(true);
  });

  it("exposes a brand name for the header and footer", () => {
    expect(brandName.trim().length).toBeGreaterThan(0);
  });

  it("defines every note the product and help pages read", () => {
    for (const key of [
      "shipping",
      "returns",
      "fabric",
      "fit",
      "care",
      "sizeGuide",
      "delivery",
      "deliveryMethods",
    ] as const) {
      expect(notes[key].trim().length).toBeGreaterThan(0);
    }
  });

  it("measures every size the picker offers", () => {
    for (const row of sizeChart.rows) {
      for (const size of sizes) {
        expect(typeof row.bySize[size]).toBe("number");
      }
    }
  });

  it("names the unit its measurements are in, so the chart never shows a bare number", () => {
    expect(sizeChart.unit.trim().length).toBeGreaterThan(0);
  });

  it("labels every row of the chart", () => {
    for (const row of sizeChart.rows) {
      expect(row.measurement.trim().length).toBeGreaterThan(0);
    }
  });

  it("defines every contact field the footer and help page read", () => {
    for (const key of ["email", "instagram", "otherSocial", "hours", "responseTime"] as const) {
      expect(contact[key].trim().length).toBeGreaterThan(0);
    }
  });
});

// The API deals only in integer minor units, the local `prices` map in whole
// ones. Two formatters keep the boundary visible; one would silently render a
// minor-unit figure a hundred times too large.
describe("moneyMinor", () => {
  it("formats minor units as the shop's currency", () => {
    expect(moneyMinor(12000)).toBe(money(120));
  });

  it("keeps the fractional part", () => {
    expect(moneyMinor(35654)).toBe(money(356.54));
    expect(moneyMinor(500)).toBe(money(5));
  });

  it("formats zero rather than an empty string", () => {
    expect(moneyMinor(0)).toBe(money(0));
  });

  it("formats a single minor unit", () => {
    expect(moneyMinor(1)).toBe(money(0.01));
  });

  it("agrees with money for every whole-unit price in the shop", () => {
    for (const slug of Object.keys(prices)) {
      expect(moneyMinor(Math.round(priceOf(slug) * 100)), slug).toBe(money(priceOf(slug)));
    }
  });
});
