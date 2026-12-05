import Link from "next/link";

/**
 * Where the shopper is: cart behind them, details now, payment after.
 *
 * Shopify's trail names four steps because its checkout really has four
 * pages. This one has three, because this checkout is one page and payment
 * happens on the instructions we email — a trail must not promise a step
 * that does not exist. For the same reason the current step is fixed rather
 * than passed in: there is only one page for it to be on.
 */
export default function CheckoutSteps() {
  return (
    <nav aria-label="Checkout">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 p-0 text-[13px]">
        <li>
          <Link href="/cart">Cart</Link>
        </li>
        <li className="flex items-center gap-2">
          <Separator />
          <span aria-current="step" className="text-[--sc-text]">
            Information
          </span>
        </li>
        <li className="flex items-center gap-2">
          <Separator />
          <span className="text-[--sc-muted]">Payment</span>
        </li>
      </ol>
    </nav>
  );
}

function Separator() {
  return (
    <span aria-hidden="true" className="text-[--sc-border]">
      ›
    </span>
  );
}
