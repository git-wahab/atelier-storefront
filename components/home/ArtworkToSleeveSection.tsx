import Link from "next/link";
import { renderable } from "@/lib/products";
import Photo from "@/components/Photo";
import Heading from "@/components/Heading";

// TODO: this picks the first design to stand for the walkthrough. See "The
// two-product assumptions break" in the admin panel spec — it must go before
// the admin makes adding a third product a one-minute job.
const [crane] = renderable;

/** From artwork to sleeve: one design in three steps — flat, stitched, worn. */
export default function ArtworkToSleeveSection() {
  return (
    <section className="gut py-[clamp(72px,9vw,140px)]">
      <div className="rise flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-12">
        <Heading cap="From artwork to sleeve" lead="Flat on paper," tail="worn in motion." />
        <Link className="tlink" href={`/products/${crane.slug}`}>Shop the crane hoodie</Link>
      </div>
      <div className="grid gap-8 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        {[
          { src: "/images/crane-art-left.webp", alt: "Left sleeve artwork on its own", cap: "1 · The artwork", note: "One sleeve, drawn flat.", plain: true },
          { src: "/images/crane-sleeve-left.jpg", alt: "The same artwork stitched on the sleeve", cap: "2 · On the sleeve", note: "The same scene in thread, from shoulder down." },
          { src: crane.hoodie.src, alt: "The finished hoodie worn", cap: "3 · Worn", note: "Both sleeves together, crane facing crane." },
        ].map((f) => (
          <figure key={f.cap} className="m-0 flex flex-col gap-4">
            <Photo src={f.src} alt={f.alt} ratio="3/4" position="50% 30%" plain={f.plain} sizes="(max-width: 860px) 100vw, 33vw" />
            <figcaption className="flex flex-col gap-1.5"><span className="cap">{f.cap}</span><span className="copy text-[15px]">{f.note}</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
