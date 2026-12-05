import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findProduct, getShopCopy, hasHoodie, listProducts } from "@/lib/catalogue";
import Photo from "@/components/Photo";
import Heading from "@/components/Heading";
import FactsStrip from "@/components/FactsStrip";
import ProductGallery from "@/components/ProductGallery";
import ProductBuy from "@/components/ProductBuy";

/**
 * Pre-renders the products known at build time. Only an optimisation: a slug
 * missing here is still rendered on its first visit, so an API that is down
 * during the build yields no pre-rendered pages rather than a failed build.
 */
export async function generateStaticParams() {
  try {
    return (await listProducts()).map((p) => ({ slug: p.slug }));
  } catch (error) {
    console.warn("[products] could not list products for pre-rendering", error);
    return [];
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await findProduct(params.slug);
  return p ? { title: `${p.name} · Embroidered Hoodies`, description: p.short } : {};
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await findProduct(params.slug);
  if (!p) notFound();
  const { notes } = await getShopCopy();
  // `related` arrives as cards already resolved by the API; only one with a
  // photograph can fill the "other design" block.
  const other = p.related.find(hasHoodie);
  // An admin that has uploaded the main photograph but no gallery yet still
  // gets that photograph on the page.
  const gallery = p.gallery.length > 0 ? p.gallery : p.hoodie ? [p.hoodie] : [];

  // A row whose value the admin has not filled in is left out, not shown blank.
  const specs = ([
    ["Fleece", p.fleece],
    ["Embroidery", notes.embroidery],
    ["Thread", p.threads],
    ["Fabric", notes.fabric],
    ["Fit", notes.fit],
    ["Care", notes.care],
  ] as [string, string][]).filter(([, v]) => v);

  return (
    <>
      <nav aria-label="Breadcrumb" className="gut flex flex-wrap items-center gap-2.5 pt-7">
        <Link className="nav text-muted" href="/">Home</Link>
        <span className="cap" aria-hidden>/</span>
        <Link className="nav text-muted" href="/#collection">Collection</Link>
        <span className="cap" aria-hidden>/</span>
        <span className="cap text-ink" aria-current="page">{p.name}</span>
      </nav>

      {/* PRODUCT */}
      <section className="gut flex flex-wrap items-start gap-x-[72px] gap-y-12 pb-[clamp(64px,8vw,120px)] pt-8">
        <div className="min-w-0 flex-[1.4_1_480px]">
          <ProductGallery images={gallery} />
        </div>
        <div className="min-w-0 max-w-[520px] flex-[1_1_380px] md:sticky md:top-6">
          <ProductBuy product={p} />
        </div>
      </section>

      {/* FACTS */}
      <section className="gut pb-[clamp(72px,9vw,140px)]">
        <FactsStrip
          facts={[
            { label: "Placement", value: "Both sleeves", note: "Shoulder to cuff, on each arm." },
            { label: "Motif", value: p.motif, note: p.motifNote },
            { label: "Surface", value: "Raised stitch", note: "Dense thread that lifts off the fleece." },
            { label: "Fleece", value: p.fleece, note: notes.fabric },
          ].filter((f) => f.value)}
        />
      </section>

      {/* ARTWORK — left out until the admin has its heading, story or artwork */}
      {(p.artHeading[0] || p.story || p.pair) && (
      <section className="border-y border-line bg-paper">
        <div className="gut flex flex-wrap items-center gap-x-20 gap-y-14 py-[clamp(72px,9vw,140px)]">
          <div className="rise flex max-w-[480px] flex-[1_1_340px] flex-col gap-[22px]">
            {p.artHeading[0] ? (
              <Heading cap="The artwork" lead={p.artHeading[0]} tail={p.artHeading[1]} />
            ) : (
              <span className="cap">The artwork</span>
            )}
            {p.story && <p className="copy">{p.story}</p>}
            <p className="copy">The two sleeves mirror each other, so the scene meets across your chest when your arms come together.</p>
          </div>
          {p.pair && (
            <div className="flex min-w-0 flex-[1.2_1_420px] justify-center">
              <Image className="drift h-auto w-[min(520px,100%)]" src={p.pair} alt={`${p.name} artwork, left and right sleeve`} width={1023} height={1400} sizes="520px" />
            </div>
          )}
        </div>
      </section>
      )}

      {/* CLOSE TO THE THREAD — left out until the admin has figures for it */}
      {p.figures.length > 0 && (
      <section className="gut py-[clamp(72px,9vw,140px)]">
        <Heading className="rise pb-12" cap="Close to the thread" lead={p.closeHeading[0] ?? "Close to the"} tail={p.closeHeading[0] ? p.closeHeading[1] : "thread."} />
        <div className="grid items-start gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
          {p.figures.map((f) => (
            <figure key={f.src} className="hoverable m-0 flex flex-col gap-3.5">
              <Photo src={f.src} alt={f.alt} ratio={f.ratio ?? undefined} position={f.position ?? "50% 30%"} plain={f.plain} sizes="(max-width: 860px) 100vw, 33vw" />
              <figcaption className="flex flex-col gap-1.5"><span className="cap">{f.caption}</span><span className="copy text-[15px]">{f.note}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>
      )}

      {/* SPECIFICATION */}
      <section className="gut pb-[clamp(72px,9vw,140px)]">
        <div className="flex flex-wrap gap-x-16 gap-y-10 border-t border-line pt-10">
          <Heading className="rise max-w-[380px] flex-[1_1_280px]" cap="Specification" lead="The" tail="details." size="side" />
          <dl className="m-0 min-w-0 flex-[2_1_520px] border-t border-ink">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(110px,180px)_1fr] gap-x-8 border-b border-line py-5">
                <dt className="cap">{k}</dt>
                <dd className="copy m-0 text-[15px]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* THE OTHER DESIGN */}
      {other && (
      <section className="gut pb-[clamp(80px,10vw,160px)]">
        <div className="flex flex-wrap items-center gap-x-16 gap-y-10 border-t border-line pt-10">
          <Link href={`/products/${other.slug}`} className="hoverable max-w-[460px] flex-[1_1_320px]" aria-label={other.name}>
            <Photo src={other.hoodie.src} alt={other.hoodie.alt} ratio="4/5" />
          </Link>
          <div className="flex max-w-[520px] flex-[1_1_320px] flex-col gap-5">
            <Heading cap="The other design" lead={other.nameLead} tail={other.nameTail} />
            <p className="copy">{other.short}</p>
            <div><Link className="btn-ink" href={`/products/${other.slug}`}>View {other.name}</Link></div>
          </div>
        </div>
      </section>
      )}
    </>
  );
}
