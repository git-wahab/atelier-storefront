"use client";

import Link from "next/link";
import { useState } from "react";
import { ORDER_LIMITS, apiBase, conflictLines, createOrder, fieldErrors } from "@/lib/api";
import type { CartConflict, CreateOrderRequest, Order } from "@/lib/api-types";
import { useCart } from "@/lib/cart";
import { nameFromSlug, rowsFrom, type Row } from "@/lib/cart-rows";
import { moneyMinor } from "@/lib/config";
import { useShopCopy } from "@/lib/shop-copy-context";
import { FORM_FIELDS, buildOrder, describeFailure, validate } from "@/lib/order-form";
import { useReconcile } from "@/lib/use-reconcile";
import OrderConfirmation from "@/components/OrderConfirmation";
import CheckoutSteps from "./CheckoutSteps";
import FloatingField from "./FloatingField";
import OrderSummary from "./OrderSummary";

/** Where checkout has got to. */
type Checkout =
  | { kind: "editing" }
  | { kind: "sending" }
  /** Something in the form is wrong — ours to fix, or the API's 422. */
  | { kind: "invalid"; errors: Record<string, string[]> }
  /** A 409: nothing typed is wrong, the stock moved underneath us. */
  | { kind: "conflict"; lines: CartConflict["errors"] }
  | { kind: "failed"; message: string }
  | { kind: "placed"; order: Order; sent: CreateOrderRequest }
  /** No API configured: the demo checkout, which charges nothing and writes nothing. */
  | { kind: "demo" };

/**
 * The checkout: contact, delivery, how payment happens, and what it comes to.
 *
 * The shape and the values are Shopify's — two columns, the summary tinted and
 * bled to the page edge, labels inside the fields. What it *does* is the
 * shop's own and unchanged: the cart is read through `useCart`, priced through
 * `useReconcile`, and placed through `createOrder`, with the 409, 422 and
 * unreachable arms the shop already had.
 */
export default function CheckoutView() {
  const { notes } = useShopCopy();
  const { items, ready, clear } = useCart();
  const [checkout, setCheckout] = useState<Checkout>({ kind: "editing" });
  // The code the shopper typed, which the reconcile call then judges. It is
  // sent to the server rather than applied here: a discount is the shop's to
  // allow, and `/cart/reconcile` already answers whether it holds.
  const [tried, setTried] = useState<string | undefined>(undefined);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const reconcile = useReconcile(items, { discountCode: tried });

  // The last good answer, which survives a refresh and a dropped connection.
  const live = reconcile.data;
  const totals = live?.totals ?? null;
  const rows: Row[] = rowsFrom(items, live ? live.lines : null);

  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = totals ? totals.subtotal : rows.reduce((n, r) => n + r.lineTotal, 0);
  const shipping = totals ? totals.shipping : null;
  const pending = reconcile.kind === "loading";
  // The order endpoint would answer 409, so the button waits for the shopper.
  const blocked = !!live && !live.payable;
  const discountCode = live?.discount?.valid ? live.discount.code : null;
  // The currency the figures are in. Undefined until the server has priced
  // the cart, which falls `money` back to the shop's own.
  const code = totals?.currency;

  const formErrors = checkout.kind === "invalid" ? checkout.errors : {};
  // A 422 keys by field path, and `items.0.size` matches no field on the form.
  const lineErrors = Object.entries(formErrors).filter(([key]) => !FORM_FIELDS.has(key));
  const sending = checkout.kind === "sending";

  async function placeOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Read the form before anything awaits: `currentTarget` is gone by then.
    const request = buildOrder(new FormData(e.currentTarget), items, discountCode);

    // With no API configured this is the demo checkout: nothing is written.
    if (!apiBase()) {
      clear();
      setCheckout({ kind: "demo" });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const problems = validate(request);
    if (problems) {
      setCheckout({ kind: "invalid", errors: problems });
      return;
    }

    setCheckout({ kind: "sending" });
    try {
      const order = await createOrder(request);
      // Only now: the cart is the shopper's only copy until the order exists.
      clear();
      setCheckout({ kind: "placed", order, sent: request });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const lines = conflictLines(error);
      if (lines) {
        setCheckout({ kind: "conflict", lines });
        return;
      }
      const fields = fieldErrors(error);
      if (fields) {
        setCheckout({ kind: "invalid", errors: fields });
        return;
      }
      setCheckout({ kind: "failed", message: describeFailure(error) });
    }
  }

  if (checkout.kind === "placed") {
    return (
      // `OrderConfirmation` is the shop's own component. Inside the skin it
      // would inherit the system stack and #333; `font-sans` and `text-ink`
      // put its typeface and colour back.
      <div className="mx-auto w-full max-w-[1120px] px-5 py-12 font-sans text-ink md:px-10">
        <OrderConfirmation order={checkout.order} sent={checkout.sent} />
      </div>
    );
  }

  if (checkout.kind === "demo") {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-5 py-16">
        <span className="text-[13px] text-[--sc-muted]">Order received</span>
        <h2 className="text-[22px] font-medium text-[--sc-text]">Thank you.</h2>
        <p className="text-[--sc-muted]">
          This is a demo checkout, so nothing was charged. In the live shop a confirmation would
          go to your email. [ORDER CONFIRMATION COPY]
        </p>
        <div>
          <Link href="/#collection">Keep browsing</Link>
        </div>
      </div>
    );
  }

  if (!ready) {
    return <div className="min-h-[320px]" aria-busy="true" />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-5 py-16">
        <h2 className="text-[22px] font-medium text-[--sc-text]">Your cart is empty.</h2>
        <p className="text-[--sc-muted]">
          There is nothing to check out. Choose a design and a size first.
        </p>
        <div>
          <Link href="/#collection">Back to the collection</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sc-split">
      <div className="sc-grid">
        {/*
          First in the markup so it sits above the form on a phone, the way
          Shopify's collapsed bar does. On a wide screen the stylesheet places
          it in the second column instead of it being written twice.
        */}
        <section
          aria-label="Order summary"
          className="sc-aside border-b border-[--sc-line] bg-[--sc-panel] px-5 py-5 lg:border-b-0 lg:bg-transparent lg:px-10 lg:py-12"
        >
          <button
            type="button"
            className="flex w-full items-center justify-between gap-4 bg-transparent p-0 text-left lg:hidden"
            aria-expanded={summaryOpen}
            onClick={() => setSummaryOpen((open) => !open)}
          >
            <span className="sc-link flex items-center gap-2">
              {summaryOpen ? "Hide order summary" : "Show order summary"}
              <svg
                width="11"
                height="7"
                viewBox="0 0 11 7"
                aria-hidden="true"
                focusable="false"
                style={{ transform: summaryOpen ? "rotate(180deg)" : undefined }}
              >
                <path d="M1 1l4.5 4.5L10 1" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </span>
            <span className="text-[17px] font-medium text-[--sc-text]">
              {totals ? moneyMinor(totals.total, code) : moneyMinor(subtotal, code)}
            </span>
          </button>

          {/* Sticky from lg up, so the summary stays beside a long form. */}
          <div
            className={
              summaryOpen
                ? "pt-5 lg:sticky lg:top-12 lg:pt-0"
                : "hidden lg:sticky lg:top-12 lg:block"
            }
          >
            <OrderSummary
              rows={rows}
              count={count}
              subtotal={subtotal}
              shipping={shipping}
              totals={totals}
              discount={live?.discount ?? null}
              appliedCode={discountCode}
              onApplyDiscount={(code) => setTried(code)}
              pending={pending}
            />
          </div>
        </section>

        <div className="sc-main px-5 py-8 lg:px-10 lg:py-12 lg:pr-12">
          <div className="pb-7">
            <CheckoutSteps />
          </div>

          {reconcile.kind === "error" && reconcile.message && (
            <p role="status" className="sc-notice mb-6 text-[13px]">
              {reconcile.message} Stock and prices are confirmed when you place the order.
            </p>
          )}

          <form onSubmit={placeOrder} noValidate className="flex flex-col gap-9">
            <section className="flex flex-col gap-4" aria-labelledby="sc-contact">
              <h2 id="sc-contact" className="text-[17px] font-medium text-[--sc-text]">Contact</h2>
              <FloatingField
                label="Email"
                name="email"
                type="email"
                required
                autoComplete="email"
                maxLength={ORDER_LIMITS.email}
                errors={formErrors.email}
              />
              <FloatingField
                label="Phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={ORDER_LIMITS.phone}
                errors={formErrors.phone}
              />
              <p className="text-[13px] text-[--sc-muted]">
                A phone number is optional, and only used if there is a problem with your delivery.
              </p>
            </section>

            <section className="flex flex-col gap-4" aria-labelledby="sc-delivery">
              <h2 id="sc-delivery" className="text-[17px] font-medium text-[--sc-text]">Delivery</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <FloatingField
                  label="First name"
                  name="firstName"
                  required
                  autoComplete="given-name"
                  maxLength={ORDER_LIMITS.firstName}
                  errors={formErrors.firstName}
                />
                <FloatingField
                  label="Last name"
                  name="lastName"
                  required
                  autoComplete="family-name"
                  maxLength={ORDER_LIMITS.lastName}
                  errors={formErrors.lastName}
                />
              </div>
              <FloatingField
                label="Address"
                name="address1"
                required
                autoComplete="address-line1"
                maxLength={ORDER_LIMITS.address1}
                errors={formErrors.address1}
              />
              <FloatingField
                label="Address line 2"
                name="address2"
                autoComplete="address-line2"
                maxLength={ORDER_LIMITS.address2}
                errors={formErrors.address2}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <FloatingField
                  label="City"
                  name="city"
                  required
                  autoComplete="address-level2"
                  maxLength={ORDER_LIMITS.city}
                  errors={formErrors.city}
                />
                <FloatingField
                  label="Postcode"
                  name="postcode"
                  required
                  autoComplete="postal-code"
                  maxLength={ORDER_LIMITS.postcode}
                  errors={formErrors.postcode}
                />
                <FloatingField
                  label="Country"
                  name="country"
                  required
                  autoComplete="country-name"
                  maxLength={ORDER_LIMITS.country}
                  errors={formErrors.country}
                />
              </div>
              <FloatingField
                label="Order notes"
                name="customerNote"
                area
                maxLength={ORDER_LIMITS.customerNote}
                errors={formErrors.customerNote}
              />
            </section>

            <section className="flex flex-col gap-4" aria-labelledby="sc-shipping">
              <h2 id="sc-shipping" className="text-[17px] font-medium text-[--sc-text]">Shipping method</h2>
              {/*
                One method, so it is shown as the chosen one rather than as a
                choice. The figure is the server's; the description is the
                shop's own note.
              */}
              <div className="flex items-center justify-between gap-4 rounded-[--sc-radius] border border-[--sc-accent] bg-[--sc-accent-soft] p-4">
                <span className="text-[--sc-text]">{notes.deliveryMethods || "Delivery"}</span>
                <span className="font-medium text-[--sc-text]">
                  {shipping === null ? "—" : shipping ? moneyMinor(shipping, code) : "Free"}
                </span>
              </div>
            </section>

            <section className="flex flex-col gap-4" aria-labelledby="sc-payment">
              <h2 id="sc-payment" className="text-[17px] font-medium text-[--sc-text]">Payment</h2>
              <div className="rounded-[--sc-radius] border border-[--sc-border]">
                <div className="border-b border-[--sc-border] bg-[--sc-panel] p-4 font-medium text-[--sc-text]">
                  Bank transfer
                </div>
                <p className="p-4 text-[--sc-muted]">
                  Nothing is charged here. We email payment instructions with your order number,
                  and make your hoodie once the payment lands.
                </p>
              </div>
            </section>

            <div className="flex flex-col gap-3">
              {checkout.kind === "conflict" && (
                <div role="alert" className="sc-notice flex flex-col gap-2">
                  <span className="font-medium">Your order was not placed</span>
                  <p className="text-[13px]">
                    These lines sold out while you were checking out. Nothing was charged and
                    your cart is untouched — change them in your cart and come back.
                  </p>
                  <ul className="flex flex-col gap-1 p-0">
                    {checkout.lines.map((l) => (
                      <li key={l.slug + l.size} className="text-[13px]">
                        {rows.find((r) => r.slug === l.slug)?.name ?? nameFromSlug(l.slug)}, size{" "}
                        {l.size} —{" "}
                        {l.reason === "insufficient_stock"
                          ? `only ${l.available} left`
                          : "no longer available"}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {lineErrors.length > 0 && (
                <div role="alert" className="sc-notice flex flex-col gap-1">
                  <span className="font-medium">Some lines cannot be ordered</span>
                  {lineErrors.map(([key, messages]) => (
                    <span key={key} className="text-[13px]">{messages.join(" ")}</span>
                  ))}
                </div>
              )}

              {checkout.kind === "failed" && (
                <p role="alert" className="sc-notice text-[13px]">
                  {checkout.message}
                </p>
              )}

              {blocked && (
                <p role="status" className="text-[13px]">
                  Adjust the lines marked above before placing the order.
                </p>
              )}

              <button
                type="submit"
                className="sc-pay"
                disabled={pending || blocked || sending}
                aria-busy={sending || undefined}
              >
                {sending ? "Placing your order…" : "Place order"}
              </button>

              <div className="pt-1">
                <Link href="/cart" className="inline-flex items-center gap-2">
                  <span aria-hidden="true">‹</span> Return to cart
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
