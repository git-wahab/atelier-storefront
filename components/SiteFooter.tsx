import Link from "next/link";
import { brandName } from "@/lib/config";
import { getShopCopy, listProducts } from "@/lib/catalogue";
import LogoMark from "./LogoMark";
import PolicyLink from "./PolicyDialog";

/**
 * Lists every published product, from the same source as the pages.
 *
 * The footer sits in the shop layout, so a failing API must not take every page
 * down with it: the Shop column is left empty instead, and the page itself
 * reports the failure if it needs the API too.
 */
export default async function SiteFooter() {
  const products = await listProducts().catch((error) => {
    console.warn("[footer] could not list products", error);
    return [];
  });
  const { contact } = await getShopCopy();
  const follow = [contact.instagram, contact.otherSocial].filter(Boolean);
  return (
    <footer className="dark-band bg-ink text-bone">
      <div className="gut flex flex-wrap justify-between gap-x-16 gap-y-12 pb-10 pt-16">
        <div className="flex max-w-[300px] flex-[1_1_220px] flex-col gap-[18px]">
          <LogoMark tone="dark" />
          <p className="m-0 text-sm leading-[1.7] text-dark-dim">
            Embroidered hoodies where the design is the point.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-[72px] gap-y-10">
          <div className="flex flex-col gap-3.5">
            <span className="cap text-dark-dim">Shop</span>
            {products.map((p) => (
              <Link key={p.slug} className="flink" href={`/products/${p.slug}`}>{p.name}</Link>
            ))}
          </div>
          <div className="flex flex-col gap-3.5">
            <span className="cap text-dark-dim">Help</span>
            <Link className="flink" href="/help">FAQ</Link>
            <Link className="flink" href="/help#contact">Contact</Link>
            {contact.email && <span className="text-sm text-dark-soft">{contact.email}</span>}
          </div>
          {/* A column with nothing to follow is left out rather than shown as a bare heading. */}
          {follow.length > 0 && (
            <div className="flex flex-col gap-3.5">
              <span className="cap text-dark-dim">Follow</span>
              {follow.map((handle) => (
                <span key={handle} className="text-sm text-dark-soft">{handle}</span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="gut flex flex-wrap justify-between gap-3 border-t border-bone/15 pb-8 pt-6 text-xs text-dark-dim">
        <span>© {new Date().getFullYear()} {brandName}. All rights reserved.</span>
        <span className="flex gap-2">
          <PolicyLink policy="privacy" className="transition-colors hover:text-bone">Privacy</PolicyLink>
          <span aria-hidden>·</span>
          <PolicyLink policy="terms" className="transition-colors hover:text-bone">Terms</PolicyLink>
        </span>
      </div>
    </footer>
  );
}
