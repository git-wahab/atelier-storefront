import type { Metadata } from "next";
import Link from "next/link";
import LogoMark from "@/components/LogoMark";
import PolicyLink from "@/components/PolicyDialog";

export const metadata: Metadata = { title: "Checkout · Embroidered Hoodies" };

/**
 * The checkout's own chrome: the mark, and the policies. No navigation.
 *
 * This route sits outside the `(shop)` group on purpose — a layout cannot
 * remove what its parent rendered, and a checkout with the shop's nav in it
 * invites the shopper back out of it.
 */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="checkout-skin flex min-h-screen flex-col">
      <header className="border-b border-[--sc-line]">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-6 lg:px-10">
          <Link href="/" aria-label="Home" className="inline-block">
            <LogoMark />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <h1 className="sr-only">Checkout</h1>
        {children}
      </main>

      <footer className="border-t border-[--sc-line]">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-6 lg:px-10">
          {/*
            Bracketed text is this project's mark for copy still to be written
            (see lib/config.ts). The refund policy has no page yet, so it stays
            a span; the other two open their dialog in place, so the shopper
            never leaves the checkout to read them.
          */}
          <ul className="flex flex-wrap gap-x-5 gap-y-2 p-0 text-[13px] text-[--sc-muted]">
            <li>[REFUND POLICY]</li>
            <li><PolicyLink policy="privacy" className="sc-link hover:underline">Privacy policy</PolicyLink></li>
            <li><PolicyLink policy="terms" className="sc-link hover:underline">Terms and conditions</PolicyLink></li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
