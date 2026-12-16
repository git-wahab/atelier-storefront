import type { Metadata } from "next";
import Script from "next/script";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/hanken-grotesk/300.css";
import "@fontsource/hanken-grotesk/400.css";
import "@fontsource/hanken-grotesk/500.css";
import "@fontsource/hanken-grotesk/600.css";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import ShopCopyRoot from "@/components/ShopCopyRoot";

const META_PIXEL_ID = "1167023446306838";

export const metadata: Metadata = {
  title: "Embroidered Hoodies",
  description:
    "Two hoodies where the design is the point. Embroidery runs from shoulder to cuff on both sleeves.",
};

/**
 * The document and shared resources for every storefront route.
 *
 * The shop's header and footer belong to `(shop)`, not here: checkout is
 * deliberately without them, the way a checkout is, and a layout cannot
 * remove what its parent rendered.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          {/* Use Meta's tracking URL directly for the JavaScript-disabled fallback. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            height={1}
            width={1}
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          />
        </noscript>
        <CartProvider>
          <ShopCopyRoot>{children}</ShopCopyRoot>
        </CartProvider>
      </body>
    </html>
  );
}
