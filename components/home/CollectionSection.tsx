import Image from "next/image";
import Link from "next/link";
import type { Img, ProductCard } from "@/lib/api-types";
import { moneyMinor } from "@/lib/config";
import Photo from "@/components/Photo";
import Heading from "@/components/Heading";

/**
 * The collection: every design as a card with its fleece colour and price.
 *
 * Takes only products whose main photograph is uploaded; the page filters.
 * A product with its sleeve artwork (`pair`) turns to it on hover, shown
 * filling the card's frame.
 */
export default function CollectionSection({
  products,
}: {
  products: (ProductCard & { hoodie: Img; pair?: string | null })[];
}) {
  return (
    <section id="collection" className="gut scroll-mt-6 pb-[clamp(80px,10vw,160px)]">
      <div className="rise flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-10">
        <Heading cap="The collection" lead="Two designs," tail="one silhouette." />
        <p className="copy max-w-[340px]">Same fit, same fleece. The difference is the story stitched into the arms.</p>
      </div>
      <div className="grid gap-x-8 gap-y-12 [grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr))]">
        {products.map((p) => (
          <article key={p.slug} className="hoverable flex flex-col gap-[22px]">
            <Link href={`/products/${p.slug}`} aria-label={p.name} className="group relative block">
              <Photo src={p.hoodie.src} alt={p.hoodie.alt} ratio="4/5" position="50% 22%" />
              {p.pair && (
                // Mounted with the card, so the artwork has loaded before the
                // first hover and the swap never shows an empty frame.
                <span className="absolute inset-0 overflow-hidden bg-paper opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
                  <Image src={p.pair} alt="" aria-hidden fill sizes="(max-width: 960px) 100vw, 50vw" className="object-cover" style={{ objectPosition: "50% 50%" }} />
                </span>
              )}
            </Link>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h3 className="display text-[clamp(32px,3.4vw,46px)] leading-none">{p.name}</h3>
              <span className="text-base">{moneyMinor(p.price, p.currency || undefined)}</span>
            </div>
            <p className="copy max-w-[460px]">{p.short}</p>
            <div className="flex flex-wrap items-center justify-between gap-4">
              {p.fleece ? (
                <span className="inline-flex items-center gap-2.5">
                  {p.dot && <i className="inline-block h-3 w-3 rounded-full" style={{ background: p.dot }} />}
                  <span className="cap">{p.fleece} fleece</span>
                </span>
              ) : (
                <span />
              )}
              <Link className="tlink" href={`/products/${p.slug}`}>View the design</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
