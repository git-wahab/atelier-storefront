import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, ApiUnreachable, CATALOGUE_REVALIDATE, fetchProduct, fetchProducts } from "@/lib/api";
import { findProduct, hasHoodie, listProducts, ratioOf } from "@/lib/catalogue";
import { products } from "@/lib/products";
import { CartProvider } from "@/lib/cart";
import Home from "@/app/(shop)/page";
import ProductPage from "@/app/(shop)/products/[slug]/page";
import SiteFooter from "@/components/SiteFooter";
import ProductBuy from "@/components/ProductBuy";
import type { Product } from "@/lib/api-types";

const BASE = "https://admin.example.test/api/v1";
const PHOTO = "https://admin.example.test/storage/products/crane.jpg";

/** Enough of a Response for the client: it reads `ok`, `status` and `json()`. */
function answer(payload: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => payload } as Response;
}

/** Answers each URL from the map; anything unlisted is a 404. */
function mockRoutes(routes: Record<string, unknown>) {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
    url in routes ? answer(routes[url]) : answer({ message: "Not Found" }, 404),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** A row the way the local admin sends it today: no fleece, dot, threads, motif or figures. */
const sparseRow = {
  slug: "whispering-crane-bird",
  name: "Whispering Crane Bird",
  nameLead: "Whispering Crane Bird",
  nameTail: null,
  number: "01",
  short: "Two cranes in flight.",
  price: 12000,
  currency: "USD",
  isFeatured: true,
  inStock: true,
  hoodie: { src: PHOTO, alt: "Hoodie", width: 3280, height: 4100 },
};
const noPhotoRow = { ...sparseRow, slug: "midnight-bloom", name: "Midnight Bloom", nameLead: "Midnight Bloom", hoodie: null };
const sparseDetail = {
  ...sparseRow,
  description: "Embroidered the full length of both sleeves.",
  pair: null,
  sizes: ["S", "M"],
  variants: [],
  gallery: [],
  collections: [],
  related: [noPhotoRow],
};

const LIST = `${BASE}/products?per_page=60`;
const page = (data: unknown[], next: string | null = null) => ({
  data,
  meta: { page: 1, perPage: 60, total: data.length, lastPage: 1 },
  links: { next },
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", BASE);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("fetchProducts", () => {
  it("reads the product list with a revalidating cache, so new uploads reach the shop", async () => {
    const fetchMock = mockRoutes({ [LIST]: page([sparseRow]) });
    const cards = await fetchProducts();
    expect(cards.map((c) => c.slug)).toEqual(["whispering-crane-bird"]);
    expect(cards[0].hoodie?.src).toBe(PHOTO);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ next: { revalidate: CATALOGUE_REVALIDATE } });
  });

  it("follows links.next until the last page", async () => {
    const second = `${BASE}/products?per_page=60&page=2`;
    mockRoutes({ [LIST]: page([sparseRow], second), [second]: page([noPhotoRow]) });
    expect((await fetchProducts()).map((c) => c.slug)).toEqual(["whispering-crane-bird", "midnight-bloom"]);
  });

  it("fills fields the admin left out instead of passing undefined to a page", async () => {
    // Its own slug: each gap is reported once per process, and earlier tests used the others.
    mockRoutes({ [LIST]: page([{ ...sparseRow, slug: "reported-once" }]) });
    const [card] = await fetchProducts();
    expect(card).toMatchObject({ fleece: "", dot: "", threads: "", motif: "", motifNote: "" });
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("fleece"));
    vi.mocked(console.warn).mockClear();
    await fetchProducts();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("rejects a body that is not a list", async () => {
    mockRoutes({ [LIST]: { data: "nope" } });
    await expect(fetchProducts()).rejects.toBeInstanceOf(ApiError);
  });

  it("reports a network failure as unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    await expect(fetchProducts()).rejects.toBeInstanceOf(ApiUnreachable);
  });
});

describe("fetchProduct", () => {
  it("returns null for a slug the API does not know", async () => {
    mockRoutes({});
    expect(await fetchProduct("nope")).toBeNull();
  });

  it("fills a sparse product with empty lists, and keeps its related cards", async () => {
    mockRoutes({ [`${BASE}/products/whispering-crane-bird`]: { data: sparseDetail } });
    const p = await fetchProduct("whispering-crane-bird");
    expect(p).toMatchObject({ figures: [], artHeading: [], closeHeading: [], gallery: [], story: "" });
    expect(p?.related.map((r) => r.slug)).toEqual(["midnight-bloom"]);
  });
});

describe("catalogue source", () => {
  it("reads the fixture when no API is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    const fetchMock = mockRoutes({});
    expect(await listProducts()).toBe(products);
    expect(await findProduct(products[0].slug)).toBe(products[0]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads the API when one is configured", async () => {
    mockRoutes({ [LIST]: page([sparseRow]) });
    expect((await listProducts())[0].hoodie?.src).toBe(PHOTO);
  });

  it("knows which products have a photograph, and their shape", () => {
    expect(hasHoodie(sparseRow)).toBe(true);
    expect(hasHoodie(noPhotoRow)).toBe(false);
    expect(ratioOf(sparseRow.hoodie, "4/5")).toBe("3280/4100");
    expect(ratioOf({ ...sparseRow.hoodie, width: null }, "4/5")).toBe("4/5");
  });
});

describe("pages against the API", () => {
  it("shows the API's photograph on the homepage and leaves out a product without one", async () => {
    mockRoutes({ [LIST]: page([sparseRow, noPhotoRow]) });
    const { container } = render(<CartProvider>{await Home()}</CartProvider>);
    const srcs = [...container.querySelectorAll("img")].map((i) => decodeURIComponent(i.getAttribute("src") ?? ""));
    expect(srcs.some((s) => s.includes(PHOTO))).toBe(true);
    expect(screen.queryByRole("link", { name: "Midnight Bloom" })).toBeNull();
  });

  it("renders a sparse product with its main photograph standing in for the gallery", async () => {
    mockRoutes({ [`${BASE}/products/whispering-crane-bird`]: { data: sparseDetail } });
    const { container } = render(
      <CartProvider>{await ProductPage({ params: Promise.resolve({ slug: "whispering-crane-bird" }) })}</CartProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Whispering Crane Bird");
    const srcs = [...container.querySelectorAll("img")].map((i) => decodeURIComponent(i.getAttribute("src") ?? ""));
    expect(srcs.some((s) => s.includes(PHOTO))).toBe(true);
    expect(container.textContent).not.toMatch(/undefined|null/);
    // The related product has no photograph, so there is no "other design" to offer.
    expect(screen.queryByText("The other design")).toBeNull();
  });
});

describe("prices, sizes and the footer from the API", () => {
  const apiProduct: Product = {
    ...products[0],
    price: 12000,
    currency: "USD",
    sizes: ["XS", "S", "XL"],
    variants: [
      { size: "XS", inStock: true, price: 12000 },
      { size: "S", inStock: false, price: 12000 },
      { size: "XL", inStock: true, price: 13500 },
    ],
  };

  it("prices a collection card from the API's minor units and currency", async () => {
    mockRoutes({ [LIST]: page([sparseRow]) });
    render(<CartProvider>{await Home()}</CartProvider>);
    expect(screen.getAllByText("$120.00").length).toBeGreaterThan(0);
  });

  it("offers the product's own sizes, greys out a sold-out one, and prices the chosen size", async () => {
    render(<CartProvider><ProductBuy product={apiProduct} /></CartProvider>);
    expect(screen.getByText("$120.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "XS" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "S · sold out" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "M" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "XL" }));
    expect(screen.getByText("$135.00")).toBeInTheDocument();
  });

  it("falls back to the shop's sizes for a payload that arrived without any", () => {
    render(<CartProvider><ProductBuy product={{ ...apiProduct, sizes: [], variants: [] }} /></CartProvider>);
    for (const s of ["S", "M", "L"]) expect(screen.getByRole("button", { name: s })).toBeEnabled();
  });

  it("lists the API's products in the footer", async () => {
    mockRoutes({ [LIST]: page([{ ...sparseRow, slug: "new-design", name: "New Design" }]) });
    render(await SiteFooter());
    expect(screen.getByRole("link", { name: "New Design" })).toHaveAttribute("href", "/products/new-design");
  });

  it("keeps the footer up when the API is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    render(await SiteFooter());
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});

describe("settings copy from the API", () => {
  const SETTINGS = `${BASE}/settings`;
  const settings = {
    brandName: "TIG ATELIER",
    currency: "PKR",
    currencySymbol: "PKR",
    shippingFlat: 0,
    taxRateBp: 0,
    sizes: ["S", "M", "L"],
    notes: {
      shipping: "Ships in 3 days",
      returns: null,
      fabric: "Heavy cotton fleece",
      fit: "",
      care: null,
      sizeGuide: "All measurements are in inches",
      delivery: null,
      deliveryMethods: "Cash on delivery",
      embroidery: "Both sleeves, shoulder to cuff",
    },
    contact: { email: null, instagram: "@tig-atelier.pk", otherSocial: null, hours: null, responseTime: "1 - 3 Days" },
  };

  it("reads the admin's notes and contact details, blanking what it left empty", async () => {
    const { fetchSettings } = await import("@/lib/api");
    const { getShopCopy } = await import("@/lib/catalogue");
    mockRoutes({ [SETTINGS]: { data: settings } });
    const s = await fetchSettings();
    expect(s.notes.deliveryMethods).toBe("Cash on delivery");
    expect(s.contact.email).toBeNull();
    const copy = await getShopCopy();
    expect(copy.notes).toMatchObject({ shipping: "Ships in 3 days", returns: "", fit: "", embroidery: "Both sleeves, shoulder to cuff" });
    expect(copy.contact).toMatchObject({ instagram: "@tig-atelier.pk", email: "", hours: "" });
  });

  it("uses the sample copy without an API, and empty copy when the API fails", async () => {
    const { getShopCopy } = await import("@/lib/catalogue");
    const { fallbackCopy } = await import("@/lib/shop-copy");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(await getShopCopy()).toBe(fallbackCopy);

    vi.stubEnv("NEXT_PUBLIC_API_URL", BASE);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    const copy = await getShopCopy();
    expect(Object.values(copy.notes).every((v) => v === "")).toBe(true);
  });

  it("shows the admin's contact details on the help page and leaves out the empty ones", async () => {
    const { default: HelpPage } = await import("@/app/(shop)/help/page");
    mockRoutes({ [SETTINGS]: { data: settings } });
    render(await HelpPage());
    expect(screen.getByText("@tig-atelier.pk")).toBeInTheDocument();
    expect(screen.getByText(/1 - 3 Days/)).toBeInTheDocument();
    // The contact form has its own "Email" field, so look only at the details list.
    const details = [...document.querySelectorAll("#contact .select-all")].map((e) => e.textContent);
    expect(details).toEqual(["@tig-atelier.pk"]);
    expect(screen.queryByText("Hours")).toBeNull();
  });

  it("puts the embroidery and fabric notes on the product page and drops empty spec rows", async () => {
    mockRoutes({ [SETTINGS]: { data: settings }, [`${BASE}/products/whispering-crane-bird`]: { data: sparseDetail } });
    render(<CartProvider>{await ProductPage({ params: Promise.resolve({ slug: "whispering-crane-bird" }) })}</CartProvider>);
    expect(screen.getByText("Both sleeves, shoulder to cuff")).toBeInTheDocument();
    expect(screen.getAllByText("Heavy cotton fleece").length).toBeGreaterThan(0);
    expect(screen.queryByText("Care")).toBeNull();
  });

  it("gives client components the provided copy, with no stray separators", async () => {
    const { ShopCopyProvider } = await import("@/lib/shop-copy-context");
    const { copyFromSettings } = await import("@/lib/shop-copy");
    const { default: SiteHeader } = await import("@/components/SiteHeader");
    render(
      <ShopCopyProvider copy={copyFromSettings(settings)}>
        <CartProvider>
          <SiteHeader />
          <ProductBuy product={products[0]} />
        </CartProvider>
      </ShopCopyProvider>,
    );
    expect(screen.getByText("Embroidery on both sleeves · Two designs · Ships in 3 days")).toBeInTheDocument();
    // Returns is empty, so the shipping line is shipping alone.
    expect(screen.getAllByText("Ships in 3 days").length).toBeGreaterThan(0);
    // Delivery is empty, so its panel is not offered.
    expect(screen.queryByRole("button", { name: /Delivery and returns/ })).toBeNull();
  });

  it("lists the admin's social handles in the footer and drops the empty email", async () => {
    mockRoutes({ [SETTINGS]: { data: settings }, [LIST]: page([sparseRow]) });
    const { container } = render(await SiteFooter());
    expect(screen.getByText("@tig-atelier.pk")).toBeInTheDocument();
    expect(container.textContent).not.toContain("[EMAIL ADDRESS]");
  });
});

describe("FAQ from the API", () => {
  const FAQS = `${BASE}/faqs`;
  const adminFaqs = [
    { question: "Do you ship abroad?", answer: "Within Pakistan only." },
    { question: "Is it cash on delivery?", answer: "Yes." },
    { question: "  ", answer: "An entry with no question is dropped." },
  ];

  it("reads the admin's questions in its order and drops half-empty ones", async () => {
    const { fetchFaqs } = await import("@/lib/api");
    mockRoutes({ [FAQS]: { data: adminFaqs } });
    expect(await fetchFaqs()).toEqual([
      { question: "Do you ship abroad?", answer: "Within Pakistan only." },
      { question: "Is it cash on delivery?", answer: "Yes." },
    ]);
  });

  it("uses the sample FAQ without an API, and none when the API fails", async () => {
    const { listFaqs } = await import("@/lib/catalogue");
    const { faqs } = await import("@/lib/faq");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(await listFaqs()).toBe(faqs);

    vi.stubEnv("NEXT_PUBLIC_API_URL", BASE);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    expect(await listFaqs()).toEqual([]);
  });

  it("shows the admin's questions on the help and home pages", async () => {
    const { default: HelpPage } = await import("@/app/(shop)/help/page");
    mockRoutes({ [FAQS]: { data: adminFaqs }, [LIST]: page([sparseRow]) });
    render(await HelpPage());
    expect(screen.getByRole("button", { name: /Do you ship abroad\?/ })).toBeInTheDocument();
    expect(screen.queryByText("Where is the embroidery on the hoodie?")).toBeNull();
    cleanup();

    render(<CartProvider>{await Home()}</CartProvider>);
    expect(screen.getByRole("button", { name: /Is it cash on delivery\?/ })).toBeInTheDocument();
  });

  it("leaves the help page's questions out, but keeps the contact section, when there are none", async () => {
    const { default: HelpPage } = await import("@/app/(shop)/help/page");
    mockRoutes({ [FAQS]: { data: [] } });
    render(await HelpPage());
    expect(document.getElementById("questions")).toBeNull();
    expect(document.getElementById("contact")).not.toBeNull();
  });
});
