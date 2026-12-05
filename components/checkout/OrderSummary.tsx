"use client";

import { useId, useState } from "react";
import { ORDER_LIMITS } from "@/lib/api";
import type { CartTotals, DiscountCheck, Minor } from "@/lib/api-types";
import type { Row } from "@/lib/cart-rows";
import { moneyMinor } from "@/lib/config";
import Photo from "@/components/Photo";
import SummaryRow from "@/components/SummaryRow";

/** Shown where a figure is the server's to give and it has not given it yet. */
const PENDING = "Confirmed when you order";

/**
 * What is being bought and what it comes to.
 *
 * Every figure is the server's. Nothing here is recomputed from a local price:
 * `moneyMinor` formats the minor units the API deals in, and a row the server
 * has not answered for says so rather than showing a figure the final charge
 * would then disagree with — delivery included, which is why `shipping` is
 * null rather than zero until a reconcile has come back.
 */
export default function OrderSummary({
  rows,
  count,
  subtotal,
  shipping,
  totals,
  discount,
  appliedCode,
  onApplyDiscount,
  pending,
}: {
  rows: Row[];
  count: number;
  subtotal: Minor;
  shipping: Minor | null;
  totals: CartTotals | null;
  discount: DiscountCheck | null;
  appliedCode: string | null;
  onApplyDiscount: (code: string) => void;
  pending: boolean;
}) {
  const [draft, setDraft] = useState("");
  const codeId = useId();
  const rejectionId = `${codeId}-rejection`;
  const rejected = discount && !discount.valid ? discount : null;
  // The currency the figures are in. Undefined until the server has priced
  // the cart, which falls `money` back to the shop's own.
  const code = totals?.currency;

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-4 p-0">
        {rows.map((r) => (
          <li key={r.slug + r.size} className="flex items-center gap-4">
            <div className="relative w-16 flex-none">
              {/*
                One shape for the slot whether or not there is a photograph:
                `Photo` carries the shop's own dark plate and square corners,
                so the rounding and the hairline are on the box around it.
              */}
              <div
                className="overflow-hidden rounded-[--sc-radius] border border-[--sc-border] bg-[--sc-page]"
                style={{ aspectRatio: "4/5" }}
              >
                {r.image && <Photo src={r.image.src} alt="" ratio="4/5" sizes="64px" />}
              </div>
              <span className="sc-qty">
                <span className="sr-only">Quantity </span>
                {r.qty}
              </span>
            </div>

            <div className="flex min-w-0 flex-col">
              <span className="font-medium text-[--sc-text]">{r.name}</span>
              <span className="text-[13px] text-[--sc-muted]">{r.detail}</span>
              {r.status === "insufficient_stock" && (
                <span className="text-[13px] text-[--sc-error]">Only {r.available} left</span>
              )}
              {r.status === "unavailable" && (
                <span className="text-[13px] text-[--sc-error]">This size has sold out</span>
              )}
              {r.status === "gone" && (
                <span className="text-[13px] text-[--sc-error]">No longer sold</span>
              )}
            </div>

            <span className="ml-auto flex-none font-medium">
              {r.lineTotal > 0 ? moneyMinor(r.lineTotal, code) : "—"}
            </span>
          </li>
        ))}
      </ul>

      <div className="border-t border-[--sc-line] pt-5">
        <div className="flex items-start gap-3">
          <div className="sc-field flex-1">
            <input
              id={codeId}
              className="sc-input"
              placeholder=" "
              value={draft}
              maxLength={ORDER_LIMITS.discountCode}
              onChange={(e) => setDraft(e.target.value)}
              aria-invalid={!!rejected || undefined}
              aria-describedby={rejected ? rejectionId : undefined}
            />
            <label htmlFor={codeId} className="sc-label">
              Discount code
            </label>
          </div>
          <button
            type="button"
            className="sc-apply"
            disabled={!draft.trim() || pending}
            onClick={() => onApplyDiscount(draft.trim())}
          >
            Apply
          </button>
        </div>
        {rejected && (
          <p id={rejectionId} className="sc-error">
            {rejected.message}
          </p>
        )}
        {discount?.valid && (
          <p role="status" className="mt-[5px] text-[13px] text-[--sc-ok]">
            {discount.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-[--sc-line] pt-5">
        <SummaryRow
          className="sc-sum"
          label={`Subtotal · ${count} ${count === 1 ? "item" : "items"}`}
          value={moneyMinor(subtotal, code)}
        />
        {totals !== null && totals.discount > 0 && (
          <SummaryRow
            className="sc-sum"
            label={appliedCode ? `Discount · ${appliedCode}` : "Discount"}
            value={`−${moneyMinor(totals.discount, code)}`}
          />
        )}
        {/*
          Delivery, tax and the total are the server's to state. The API
          applies `taxRateBp` and treats its own answer as authoritative, so
          until a reconcile has come back these say so. "Free" is a figure too:
          it is not claimed before the server has given it.
        */}
        <SummaryRow
          className="sc-sum"
          label="Delivery"
          value={shipping === null ? PENDING : shipping ? moneyMinor(shipping, code) : "Free"}
        />
        <SummaryRow
          className="sc-sum"
          label="Tax"
          value={totals ? moneyMinor(totals.tax, code) : PENDING}
        />
      </div>

      <div className="flex items-baseline justify-between gap-4 border-t border-[--sc-line] pt-5">
        <span className="text-[16px] font-medium text-[--sc-text]">Total</span>
        {/* The sentence that stands in for a figure is set at reading size: at
            the figure's size it reads as a headline, not as a caveat. */}
        {totals ? (
          <span className="text-[22px] font-medium text-[--sc-text]">
            {moneyMinor(totals.total, code)}
          </span>
        ) : (
          <span className="text-right text-[--sc-muted]">{PENDING}</span>
        )}
      </div>
    </div>
  );
}
