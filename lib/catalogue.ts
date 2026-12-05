/**
 * Where the pages read products from.
 *
 * The admin API when `NEXT_PUBLIC_API_URL` is set, the local fixture in
 * `lib/products.ts` when it is not — which is how the shop renders during
 * design work and in the tests.
 *
 * An API that is configured but failing throws rather than falling back: a
 * page built from the fixture would show sample prices and photographs as if
 * they were the shop's own. A page Next has already cached keeps serving its
 * last good copy while a revalidation fails.
 */
import { apiBase, fetchFaqs, fetchProduct, fetchProducts, fetchSettings } from "./api";
import type { Faq, Img, Product, ProductCard } from "./api-types";
import { faqs as fixtureFaqs } from "./faq";
import { getProduct, products } from "./products";
import { copyFromSettings, emptyCopy, fallbackCopy, type ShopCopy } from "./shop-copy";

/** Narrows any product shape to one whose main photograph has been uploaded. */
export function hasHoodie<T extends { hoodie: Img | null }>(p: T): p is T & { hoodie: Img } {
  return p.hoodie !== null;
}

export async function listProducts(): Promise<ProductCard[]> {
  return apiBase() ? fetchProducts() : products;
}

export async function findProduct(slug: string): Promise<Product | null> {
  return apiBase() ? fetchProduct(slug) : (getProduct(slug) ?? null);
}

/**
 * The notes and contact details from the admin's Settings screen.
 *
 * Unlike a product, this is read by the root layout and so by every page,
 * checkout included: a failing read must not take the whole shop down. It
 * leaves the copy empty instead — not the sample copy in `lib/config.ts`,
 * whose placeholders would read as the shop's own words.
 */
export async function getShopCopy(): Promise<ShopCopy> {
  if (!apiBase()) return fallbackCopy;
  try {
    return copyFromSettings(await fetchSettings());
  } catch (error) {
    console.warn("[settings] could not read the shop settings", error);
    return emptyCopy;
  }
}

/**
 * The FAQ from the admin's FAQ screen.
 *
 * Copy rather than catalogue, so a failing read leaves the questions out
 * instead of failing the page — and never falls back to the sample answers
 * in `lib/faq.ts`, whose placeholders would read as the shop's own.
 */
export async function listFaqs(): Promise<Faq[]> {
  if (!apiBase()) return fixtureFaqs;
  try {
    return await fetchFaqs();
  } catch (error) {
    console.warn("[faqs] could not read the FAQ", error);
    return [];
  }
}

/** "843/1264" from an image's own dimensions, or the fallback where the API sent none. */
export function ratioOf(img: Img, fallback: string): string {
  return img.width && img.height ? `${img.width}/${img.height}` : fallback;
}
