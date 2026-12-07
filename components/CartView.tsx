"use client";

import Link from "next/link";
import { MAX_LINE_QTY } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { nameFromSlug, rowsFrom, type Row } from "@/lib/cart-rows";
import { moneyMinor, shippingFlat } from "@/lib/config";
import { useShopCopy } from "@/lib/shop-copy-context";
import type { ProductCard } from "@/lib/api-types";
import { useReconcile } from "@/lib/use-reconcile";
import Photo from "./Photo";
import SummaryRow from "./SummaryRow";

/** Shown where a figure is the server's to give and it has not given it yet. */
const PENDING = "Calculated at checkout";

/**
 * The cart: what is in it, how many, and what it comes to.
 *
 * Checkout is its own page. Nothing here places an order — the shopper leaves
 * for `/checkout`, and this page's job is to send them there with a cart the
 * order endpoint will accept.
 */
export default function CartView({ products }: { products: ProductCard[] }) {
  const { notes } = useShopCopy();
  const { items, ready, setQty, remove } = useCart();
  const reconcile = useReconcile(items);

  // The last good answer, which survives a refresh and a dropped connection so
  // that changing a quantity never blanks the cart.
  const live = reconcile.data;
  const totals = live?.totals ?? null;
  const rows: Row[] = rowsFrom(items, live ? live.lines : null);

  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = totals ? totals.subtotal : rows.reduce((n, r) => n + r.lineTotal, 0);
  const delivery = totals ? totals.shipping : rows.length ? Math.round(shippingFlat * 100) : 0;
  const pending = reconcile.kind === "loading";
  // The order endpoint would answer 409, so checkout waits for the shopper.
  const blocked = !!live && !live.payable;
  const discountCode = live?.discount?.valid ? live.discount.code : null;
  // The currency the figures are in. Undefined until the server has priced
  // the cart, which falls `money` back to the shop's own.
  const code = totals?.currency;

  if (!ready) return <div className="min-h-[200px] border-t border-line" aria-busy="true" />;

  if (items.length === 0) {
    return (
      <div className="flex max-w-[560px] flex-col gap-5 border-t border-line pt-12">
        <h2 className="display text-[clamp(34px,3.6vw,52px)] leading-[1.05]">Your cart is empty.</h2>
        <p className="copy">Choose a design and a size, and it will appear here.</p>
        <div className="flex flex-wrap gap-3.5">
          {products.map((p, i) => (
            <Link key={p.slug} className={i === 0 ? "btn-ink" : "btn-out"} href={`/products/${p.slug}`}>{p.name}</Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-x-[72px] gap-y-14">
      <div className="flex min-w-0 flex-[1.5_1_460px] flex-col gap-14">
        <div aria-busy={pending || undefined}>
          <div className="border-t border-line pb-1 pt-5"><span className="cap text-ink">Items</span></div>

          {reconcile.kind === "error" && reconcile.message && (
            <p role="status" className="copy border-t border-line py-4 text-[13px] text-bronze">
              {reconcile.message} Stock and prices are confirmed when you place the order.
            </p>
          )}

          {rows.map((r) => (
            <div key={r.slug + r.size} className="flex flex-wrap items-center gap-x-6 gap-y-5 border-t border-line py-6">
              <div className="w-[112px] flex-none">
                {r.image ? (
                  r.hasPage ? (
                    <Link href={`/products/${r.slug}`} aria-label={r.name}>
                      <Photo src={r.image.src} alt="" ratio="4/5" sizes="112px" />
                    </Link>
                  ) : (
                    <Photo src={r.image.src} alt="" ratio="4/5" sizes="112px" />
                  )
                ) : (
                  // No photograph to show: a bordered space keeps the row's shape.
                  <div className="border border-line bg-paper" style={{ aspectRatio: "4/5" }} />
                )}
              </div>

              <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-2">
                <span className="display text-[28px] leading-[1.05]">{r.name}</span>
                <span className="cap">{r.detail}</span>

                {r.status === "insufficient_stock" && (
                  <span className="cap flex flex-wrap items-center gap-2 text-bronze">
                    Only {r.available} left in this size
                    {r.buyableQty > 0 && (
                      <button
                        type="button"
                        className="tlink border-x-0 border-t-0 bg-transparent px-0 font-sans"
                        onClick={() => setQty(r.slug, r.size, r.buyableQty)}
                      >
                        Reduce to {r.buyableQty}
                      </button>
                    )}
                  </span>
                )}
                {r.status === "unavailable" && (
                  <span className="cap text-bronze">
                    This size has sold out
                    {r.sizes.length > 0 && ` · still made in ${r.sizes.join(", ")}`}
                  </span>
                )}
                {r.status === "gone" && (
                  <span className="cap text-bronze">This design is no longer sold</span>
                )}

                <button type="button" className="tlink self-start border-x-0 border-t-0 bg-transparent px-0 font-sans" onClick={() => remove(r.slug, r.size)}>Remove</button>
              </div>

              {r.status === "gone" ? (
                <span className="cap flex-none">Removed from the shop</span>
              ) : (
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="One fewer" className="h-10 w-10 cursor-pointer border border-ink/30 bg-transparent text-lg hover:border-ink disabled:cursor-default disabled:opacity-40" disabled={r.qty <= 1} onClick={() => setQty(r.slug, r.size, r.qty - 1)}>–</button>
                  <span className="min-w-6 text-center text-[15px]" aria-label="Quantity">{r.qty}</span>
                  <button type="button" aria-label="One more" className="h-10 w-10 cursor-pointer border border-ink/30 bg-transparent text-lg hover:border-ink disabled:cursor-default disabled:opacity-40" disabled={r.qty >= MAX_LINE_QTY} onClick={() => setQty(r.slug, r.size, r.qty + 1)}>+</button>
                </div>
              )}

              <span className="min-w-[72px] flex-none text-right text-[15px]">
                {r.lineTotal > 0 ? moneyMinor(r.lineTotal, code) : "—"}
              </span>
            </div>
          ))}
          <div className="border-t border-line" />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <Link className="tlink" href="/#collection">Keep browsing</Link>
        </div>
      </div>

      <aside className="flex min-w-0 max-w-[440px] flex-[1_1_320px] flex-col gap-5 border border-line bg-paper p-8 md:sticky md:top-6">
        <span className="cap text-ink">Summary</span>
        <SummaryRow label={`${count} ${count === 1 ? "item" : "items"}`} value={moneyMinor(subtotal, code)} />
        {totals !== null && totals.discount > 0 && (
          <SummaryRow
            label={discountCode ? `Discount · ${discountCode}` : "Discount"}
            value={`−${moneyMinor(totals.discount, code)}`}
          />
        )}
        <SummaryRow label="Delivery" value={delivery ? moneyMinor(delivery, code) : "Free"} />
        {/*
          Tax and the total are the server's to state. The API applies
          `taxRateBp` and treats its own answer as authoritative, so until a
          reconcile has come back these say so rather than showing a figure the
          final charge would then disagree with.
        */}
        <SummaryRow label="Tax" value={totals ? moneyMinor(totals.tax, code) : PENDING} />
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-5">
          <span className="display text-[28px]">Total</span>
          <span className="text-lg">{totals ? moneyMinor(totals.total, code) : PENDING}</span>
        </div>

        {/*
          A link while the cart can be bought, a disabled button while it
          cannot: there is no such thing as a disabled link, and letting the
          shopper reach checkout with a short line only moves the 409 later.
        */}
        {blocked ? (
          <>
            <p role="status" className="copy text-[13px] text-bronze">
              Adjust the lines marked above before checking out.
            </p>
            <button type="button" className="btn-ink w-full cursor-default opacity-50" disabled>
              Checkout
            </button>
          </>
        ) : (
          <Link
            className={`btn-ink w-full ${pending ? "pointer-events-none opacity-50" : ""}`}
            href="/checkout"
            aria-disabled={pending || undefined}
          >
            Checkout
          </Link>
        )}

        <p className="copy text-[13px] leading-[1.6]">
          {totals
            ? "Stock and prices were checked just now, and confirmed again when you place the order. "
            : "Delivery and tax are confirmed when you place the order. "}
          {notes.returns}
        </p>
      </aside>
    </div>
  );
}
