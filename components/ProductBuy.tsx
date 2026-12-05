"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAX_CART_LINES, MAX_LINE_QTY } from "@/lib/api";
import { useCart, type AddResult } from "@/lib/cart";
import { moneyMinor, sizes as fallbackSizes } from "@/lib/config";
import { useShopCopy } from "@/lib/shop-copy-context";
import { joinCopy } from "@/lib/shop-copy";
import type { Product } from "@/lib/products";
import SizeChart from "@/components/SizeChart";

/** Name, price, size choice, add to cart and the details accordion. */
export default function ProductBuy({ product }: { product: Product }) {
  const { add, count } = useCart();
  const { notes } = useShopCopy();
  const [size, setSize] = useState<string | null>(null);
  const [needSize, setNeedSize] = useState(false);
  const [added, setAdded] = useState(false);
  /** Set when the cart refused the line, so the shopper hears why. */
  const [refused, setRefused] = useState<Exclude<AddResult, "added"> | null>(null);
  const [open, setOpen] = useState<number | null>(0);

  // The picker is this product's own sizes, in the order the admin set. The
  // shop-wide list is only a fallback for a payload that arrived without them.
  const sizes = product.sizes.length > 0 ? product.sizes : fallbackSizes;
  const variant = (s: string | null) => product.variants.find((v) => v.size === s);
  // A size with no variant row is left on sale: the cart reconcile and the
  // order endpoint judge stock for real, so the page only greys out what the
  // API has said is gone.
  const soldOut = (s: string) => variant(s)?.inStock === false;
  // A size can be priced on its own; until one is chosen, the product's price.
  const price = variant(size)?.price ?? product.price;
  const priceCurrency = product.currency || undefined;

  const sections: { title: string; body: string; chart?: boolean }[] = [
    // The admin's full description; a product without one keeps the generated sentence.
    { title: "Details", body: product.description || `${product.name}${product.fleece ? ` in ${product.fleece.toLowerCase()} fleece` : ""}, with the embroidery running from shoulder to cuff on both sleeves.${notes.fabric ? ` ${notes.fabric}` : ""}` },
    { title: "Size and fit", body: notes.sizeGuide, chart: true },
    { title: "Delivery and returns", body: notes.delivery },
    // A panel with nothing to open onto is left out; the size chart always has something.
  ].filter((s) => s.body || s.chart);
  const shippingLine = joinCopy(notes.shipping, notes.returns);

  /** The panel the size-guide control opens, found by its chart rather than by index. */
  const sizeAndFit = sections.findIndex((s) => s.chart);
  const headingId = (i: number) => `product-section-${i}`;

  /**
   * That panel sits below the price, the button and the notes, so it is usually
   * out of view: opening it alone makes the control look like it did nothing.
   * Focus moves into the panel so a keyboard or screen-reader user arrives
   * there too, and the scroll is left to the stylesheet, which already turns
   * smooth scrolling off for prefers-reduced-motion.
   */
  const chartPanel = useRef<HTMLDivElement>(null);
  const [goToChart, setGoToChart] = useState(false);
  useEffect(() => {
    if (!goToChart) return;
    setGoToChart(false);
    chartPanel.current?.focus({ preventScroll: true });
    // Optional call: jsdom has no scrollIntoView, and the tests run there.
    chartPanel.current?.scrollIntoView?.({ block: "start" });
  }, [goToChart]);

  function onAdd() {
    if (!size) {
      setNeedSize(true);
      setAdded(false);
      setRefused(null);
      return;
    }
    const result = add(product.slug, size);
    setNeedSize(false);
    setAdded(result === "added");
    setRefused(result === "added" ? null : result);
  }

  return (
    <div className="flex min-w-0 flex-col gap-7">
      <div className="flex flex-col gap-4">
        <span className="cap">Design {product.number}{product.fleece && ` · ${product.fleece} fleece`}</span>
        <h1 className="display text-[clamp(40px,4.3vw,64px)] leading-[0.96]">
          {product.nameLead} <em>{product.nameTail}</em>
        </h1>
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-[22px]">{moneyMinor(price, priceCurrency)}</span>
          {product.threads && (
            <span className="inline-flex items-center gap-2.5">
              {product.dot && <i className="inline-block h-3 w-3 rounded-full" style={{ background: product.dot }} />}
              <span className="cap">{product.threads}</span>
            </span>
          )}
        </div>
      </div>

      {product.short && <p className="copy">{product.short}</p>}

      <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0">
        <div className="flex items-baseline justify-between">
          <legend className="cap float-left text-ink">Size</legend>
          <button
            type="button"
            onClick={() => {
              setOpen(sizeAndFit);
              setGoToChart(true);
            }}
            className="tlink border-x-0 border-t-0 bg-transparent px-0 font-sans"
          >
            Size guide
          </button>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {sizes.map((s) => {
            const gone = soldOut(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={s === size}
                disabled={gone}
                onClick={() => {
                  setSize(s);
                  setNeedSize(false);
                }}
                className={`min-h-[48px] min-w-[56px] border px-3.5 font-sans text-[13px] tracking-[0.1em] transition-colors ${
                  gone
                    ? "cursor-not-allowed border-ink/15 bg-transparent text-ink/40 line-through"
                    : s === size
                      ? "cursor-pointer border-ink bg-ink text-bone"
                      : "cursor-pointer border-ink/30 bg-transparent text-ink hover:border-ink"
                }`}
              >
                {s}
                {/* The space sits outside the span: a leading space inside it is
                    dropped when the accessible name is computed ("S· sold out"). */}
                {gone && <>{" "}<span className="sr-only">· sold out</span></>}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        <button type="button" className="btn-ink w-full" onClick={onAdd}>Add to cart</button>
        <div aria-live="polite" className="flex flex-col gap-2">
          {needSize && <span className="cap text-bronze">Choose a size first</span>}
          {refused === "full" && (
            <span className="cap text-bronze">
              Your cart is full · {MAX_CART_LINES} lines is the most one order can hold
            </span>
          )}
          {refused === "max" && (
            <span className="cap text-bronze">
              {MAX_LINE_QTY} is the most of one size in a single order
            </span>
          )}
          {added && (
            <span className="cap text-ink">
              Added · {count} in cart · <Link href="/cart" className="underline underline-offset-4">View cart</Link>
            </span>
          )}
        </div>
        {shippingLine && <span className="cap">{shippingLine}</span>}
      </div>

      <div>
        {sections.map((s, i) => {
          const isOpen = open === i;
          const id = headingId(i);
          return (
            <div key={s.title} className="border-t border-line">
              <button
                type="button"
                id={id}
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full cursor-pointer items-center justify-between gap-6 border-0 bg-transparent py-5 text-left font-sans text-xs font-medium uppercase tracking-btn text-ink transition-colors hover:text-bronze"
              >
                <span>{s.title}</span>
                <span className="text-lg tracking-normal">{isOpen ? "–" : "+"}</span>
              </button>
              {isOpen && (
                <div
                  ref={s.chart ? chartPanel : undefined}
                  role="region"
                  aria-labelledby={id}
                  tabIndex={-1}
                  className="mb-[22px] flex flex-col gap-5"
                >
                  {s.body && <p className="copy text-[15px]">{s.body}</p>}
                  {s.chart && <SizeChart sizes={sizes} />}
                </div>
              )}
            </div>
          );
        })}
        <div className="border-t border-line" />
      </div>
    </div>
  );
}
