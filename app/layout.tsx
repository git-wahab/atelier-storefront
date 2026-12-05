import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/hanken-grotesk/300.css";
import "@fontsource/hanken-grotesk/400.css";
import "@fontsource/hanken-grotesk/500.css";
import "@fontsource/hanken-grotesk/600.css";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import ShopCopyRoot from "@/components/ShopCopyRoot";

export const metadata: Metadata = {
  title: "Embroidered Hoodies",
  description:
    "Two hoodies where the design is the point. Embroidery runs from shoulder to cuff on both sleeves.",
};

/**
 * The document, the fonts, the cart and the shop's settings copy — and
 * nothing else.
 *
 * The shop's header and footer belong to `(shop)`, not here: checkout is
 * deliberately without them, the way a checkout is, and a layout cannot
 * remove what its parent rendered.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <ShopCopyRoot>{children}</ShopCopyRoot>
        </CartProvider>
      </body>
    </html>
  );
}
