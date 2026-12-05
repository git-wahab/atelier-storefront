import Link from "next/link";
import { hasHoodie, listFaqs, listProducts, ratioOf } from "@/lib/catalogue";
import Photo from "@/components/Photo";
import Heading from "@/components/Heading";
import FactsStrip from "@/components/FactsStrip";
import CollectionSection from "@/components/home/CollectionSection";
import FaqList from "@/components/FaqList";
import Newsletter from "@/components/Newsletter";

// Three sections of this page are still not rendered here, and nothing else
// imports them either — they are extracted but unused:
//   The artwork             components/home/ArtworkSection.tsx
//   From artwork to sleeve  components/home/ArtworkToSleeveSection.tsx
//   Side by side            components/home/CompareSection.tsx
// The `#artwork` id left with the first of them, so the hero's "See the
// artwork" button and the Artwork item in the site header still land on
// nothing on this page.

const craft = [
  { title: "Sleeve to sleeve", body: "The scene runs the full length of both arms, not a single patch." },
  { title: "Raised relief", body: "Dense stitching lifts each petal, feather and bud off the fleece." },
  { title: "A mirrored pair", body: "Left and right sleeves reflect each other across the body." },
  { title: "One plain body", body: "The hoodie stays quiet so the sleeves carry the design." },
];

const details = [
  { src: "/images/crane-detail.jpg", alt: "Blossom embroidery on the crane hoodie shoulder", cap: "Blossom · Crane", ratio: "1/1", pos: "50% 50%" },
  { src: "/images/bloom-sleeve-right.jpg", alt: "Lavender sleeve on the Midnight Bloom hoodie", cap: "Lavender sleeve · Bloom", ratio: "3/4", pos: "50% 20%" },
  { src: "/images/crane-sleeve-right.jpg", alt: "Crane on the right sleeve", cap: "Crane in flight · Crane", ratio: "3/4", pos: "50% 40%" },
  { src: "/images/bloom-detail.jpg", alt: "Lavender buds on the Midnight Bloom shoulder", cap: "Buds · Bloom", ratio: "1/1", pos: "50% 50%" },
];

export default async function Home() {
  // Only a product with its main photograph uploaded can be shown.
  const [cards, faqs] = await Promise.all([
    listProducts().then((all) => all.filter(hasHoodie)),
    listFaqs(),
  ]);
  // TODO: the hero is laid out for exactly two designs. See "The two-product
  // assumptions break" in the admin panel spec — it must go before the admin
  // makes adding a third product a one-minute job.
  const [first, second] = cards;

  return (
    <>
      {/* HERO */}
      <section className="gut flex flex-wrap items-end gap-x-16 gap-y-14 pb-[clamp(56px,7vw,110px)] pt-[clamp(48px,6vw,96px)]">
        <div className="flex max-w-[560px] flex-[1_1_380px] flex-col gap-8 pb-3">
          <span className="cap">Embroidered hoodies · Two designs</span>
          <h1 className="display text-[clamp(48px,6.9vw,108px)] leading-[0.92]">
            The design is the <em>garment.</em>
          </h1>
          <p className="copy max-w-[440px]">
            Most hoodies are plain. These carry a full embroidered scene from shoulder to cuff on both
            sleeves, so the artwork is what you notice first.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <Link className="btn-ink" href="#collection">Shop the collection</Link>
            <Link className="btn-out" href="#artwork">See the artwork</Link>
          </div>
        </div>
        <div className="flex min-w-0 flex-[1.5_1_520px] items-start gap-5">
          {first && (
            <Link href={`/products/${first.slug}`} className="hoverable flex min-w-0 flex-[1.5_1_0] flex-col gap-3.5 text-inherit no-underline">
              <Photo className="plate-in" src={first.hoodie.src} alt={first.hoodie.alt} ratio={ratioOf(first.hoodie, "843/1264")} position="50% 50%" priority sizes="(max-width: 860px) 60vw, 35vw" />
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span className="cap text-ink">{first.name}</span><span className="cap">{first.fleece}</span></div>
            </Link>
          )}
          {second && (
            <Link href={`/products/${second.slug}`} className="hoverable flex min-w-0 flex-[1_1_0] flex-col gap-3.5 text-inherit no-underline md:mt-[120px]">
              <Photo className="plate-in" src={second.hoodie.src} alt={second.hoodie.alt} ratio={ratioOf(second.hoodie, "912/1172")} position="50% 50%" priority sizes="(max-width: 860px) 40vw, 25vw" />
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span className="cap text-ink">{second.name}</span><span className="cap">{second.fleece}</span></div>
            </Link>
          )}
        </div>
      </section>

      {/* FACTS */}
      <section className="gut pb-[clamp(72px,9vw,140px)]">
        <FactsStrip
          facts={[
            { label: "Placement", value: "Both sleeves", note: "Shoulder to cuff, on each arm." },
            { label: "Designs", value: "Two, mirrored", note: "Left and right reflect each other." },
            { label: "Surface", value: "Raised stitch", note: "Dense thread that lifts off the fleece." },
            { label: "Colourways", value: "Ivory, charcoal", note: "One fleece colour per design." },
          ]}
        />
      </section>

      {/* COLLECTION */}
      <CollectionSection products={cards} />

      {/* ARTWORK — kept in components/home/ArtworkSection.tsx, not shown here */}

      {/* FROM ARTWORK TO SLEEVE — kept in components/home/ArtworkToSleeveSection.tsx, not shown here */}

      {/* DETAIL GALLERY */}
      <section className="gut pb-[clamp(72px,9vw,140px)]">
        <div className="border-t border-line pb-12 pt-10">
          <Heading className="rise" cap="Detail" lead="Close to the" tail="thread." />
        </div>
        <div className="grid items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]">
          {details.map((d) => (
            <figure key={d.cap} className="hoverable m-0 flex flex-col gap-3">
              <Photo src={d.src} alt={d.alt} ratio={d.ratio} position={d.pos} sizes="(max-width: 860px) 100vw, 25vw" />
              <figcaption className="cap">{d.cap}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CRAFT */}
      <section id="craft" className="gut scroll-mt-6 pb-[clamp(72px,9vw,140px)]">
        <div className="flex flex-wrap gap-x-16 gap-y-10 border-t border-line pt-10">
          <Heading className="rise max-w-[380px] flex-[1_1_280px]" cap="The craft" lead="Thread you can" tail="see rise." size="side" />
          <div className="grid min-w-0 flex-[2_1_520px] gap-x-8 gap-y-10 [grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))]">
            {craft.map((c) => (
              <div key={c.title} className="flex flex-col gap-3 border-t border-ink pt-5">
                <span className="display text-[28px] leading-[1.1]">{c.title}</span>
                <p className="copy text-[15px]">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPARE — kept in components/home/CompareSection.tsx, not shown here */}

      {/* FAQ */}
      <section id="questions" className="gut scroll-mt-6 pb-[clamp(80px,10vw,160px)]">
        <div className="flex flex-wrap items-start gap-x-16 gap-y-10 border-t border-line pt-10">
          <div className="flex max-w-[380px] flex-[1_1_280px] flex-col gap-[18px]">
            <Heading cap="Questions" lead="The short" tail="answers." size="side" />
            <Link className="tlink self-start" href="/help#contact">Write to us</Link>
          </div>
          <div className="min-w-0 flex-[2_1_520px]">
            {/* The section stays for its "Write to us" link even with no questions to list. */}
            {faqs.length > 0 && <FaqList items={faqs.slice(0, 4)} />}
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="dark-band bg-ink text-bone">
        <div className="gut flex flex-wrap items-end justify-between gap-x-[72px] gap-y-10 border-b border-bone/15 pb-[clamp(56px,7vw,96px)] pt-[clamp(64px,8vw,112px)]">
          <div className="flex max-w-[560px] flex-[1_1_360px] flex-col gap-[18px]">
            <span className="cap text-dark-dim">Letter</span>
            <h2 className="h-side text-bone">
              Hear about the <em className="!text-dark-accent">next design.</em>
            </h2>
            <p className="m-0 max-w-[440px] text-base leading-[1.7] text-dark-soft">One note when a new design is ready. [NEWSLETTER FREQUENCY]</p>
          </div>
          <div className="max-w-[520px] flex-[1_1_380px]">
            <Newsletter />
          </div>
        </div>
      </section>
    </>
  );
}
