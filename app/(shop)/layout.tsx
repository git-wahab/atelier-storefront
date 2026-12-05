import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

/**
 * The shop's chrome, around every page a shopper browses.
 *
 * The group's parentheses keep it out of the URL, so these pages are still at
 * `/`, `/cart`, `/help` and `/products/…`. `/checkout` sits outside the group
 * and so renders without any of this.
 */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div id="top" className="mx-auto w-full max-w-page">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
