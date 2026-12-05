import Image from "next/image";
import { renderable } from "@/lib/products";
import Heading from "@/components/Heading";

/** The artwork: each design's sleeve pair drawn flat, on a paper band. */
export default function ArtworkSection() {
  return (
    <section id="artwork" className="scroll-mt-6 border-y border-line bg-paper">
      <div className="gut py-[clamp(72px,9vw,140px)]">
        <div className="rise flex max-w-[760px] flex-col gap-[18px] pb-14">
          <Heading cap="The artwork" lead="Drawn once, stitched" tail="twice." />
          <p className="copy max-w-[520px]">Each design is a pair. This is the artwork before it meets the fleece, one half for each sleeve.</p>
        </div>
        <div className="grid border-t border-line [grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr))]">
          {renderable.map((p, i) => (
            <div key={p.slug} className={`flex flex-col items-center gap-7 py-12 text-center ${i === 0 ? "md:pr-8" : "md:border-l md:border-line md:pl-8"}`}>
              {p.pair && (
                <Image className="drift h-auto w-[min(420px,100%)]" src={p.pair} alt={`${p.name} artwork, left and right sleeve`} width={1023} height={1400} sizes="420px" />
              )}
              <div className="flex flex-col gap-2">
                <span className="cap">Design {p.number}</span>
                <span className="display text-[34px] leading-[1.05]">{p.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
