import Link from "next/link";
import { findProduct, hasHoodie, listFaqs, listProducts } from "@/lib/catalogue";
import Photo from "@/components/Photo";
import CollectionLink from "@/components/CollectionLink";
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
// The `#artwork` id left with the first of them; nothing links to it any more.

const craft = [
  { title: "Sleeve to sleeve", body: "The scene runs the full length of both arms, not a single patch." },
  { title: "Raised relief", body: "Dense stitching lifts each petal, feather and bud off the fleece." },
  { title: "A mirrored pair", body: "Left and right sleeves reflect each other across the body." },
  { title: "One plain body", body: "The hoodie stays quiet so the sleeves carry the design." },
];

const details = [
  { src: "/images/crane-sleeve-blossom.jpg", alt: "Peach blossom and branch embroidery running down the crane hoodie sleeve to the cuff", cap: "Blossom branch · Crane", ratio: "4/5", pos: "50% 50%" },
  { src: "/images/bloom-sleeve-lavender.jpg", alt: "Lavender sprigs embroidered on the shoulder and sleeve of the black Midnight Bloom hoodie", cap: "Lavender sleeve · Bloom", ratio: "4/5", pos: "50% 50%" },
  { src: "/images/crane-sleeve-flight.jpg", alt: "Blue crane with wings raised among peach blossoms, embroidered on the crane hoodie sleeve", cap: "Crane in flight · Crane", ratio: "4/5", pos: "50% 50%" },
  { src: "/images/bloom-sleeve-buds.jpg", alt: "Lavender sprigs embroidered down the sleeve of the black Midnight Bloom hoodie to the cuff", cap: "Buds · Bloom", ratio: "4/5", pos: "50% 50%" },
];

export default async function Home() {
  // Only a product with its main photograph uploaded can be shown.
  const [cards, faqs] = await Promise.all([
    listProducts().then((all) => all.filter(hasHoodie)),
    listFaqs(),
  ]);
  // The list API's cards carry no pair artwork, which the collection shows on
  // hover; it is read from each product's detail. A failed read only means
  // that card keeps its photograph on hover.
  const pairs = await Promise.all(
    cards.map((c) => findProduct(c.slug).then((p) => p?.pair ?? null, () => null)),
  );
  return (
    <>
      {/* HERO */}
      <section className="mb-[clamp(56px,7vw,110px)]">
        {/* The hero has no visible headline, but the page still needs its one
            <h1> for screen readers and search engines. */}
        <h1 className="sr-only">Embroidered Hoodies</h1>
        <div className="relative">
          <Photo
            className="plate-in"
            src="/images/hero-collection.jpg"
            alt="Four models in black and ivory hoodies with embroidered crane and lavender sleeves, seated and standing on concrete steps"
            ratio="16/9"
            position="50% 50%"
            priority
            sizes="100vw"
          />
          <CollectionLink className="btn-bone absolute bottom-[clamp(20px,4vw,56px)] left-1/2 -translate-x-1/2">
            Shop the collection
          </CollectionLink>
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
      <CollectionSection products={cards.map((c, i) => ({ ...c, pair: pairs[i] }))} />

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
              Hear about the <em>next design.</em>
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
