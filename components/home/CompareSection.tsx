import Link from "next/link";
import { renderable } from "@/lib/products";
import { money, notes, priceOf } from "@/lib/config";
import Heading from "@/components/Heading";

// TODO: both this destructuring and `compareRows` below assume exactly two
// designs. See "The two-product assumptions break" in the admin panel spec —
// they must go before the admin makes adding a third product a one-minute job.
const [crane, bloom] = renderable;

const compareRows: [string, string, string][] = [
  ["Fleece", crane.fleece, bloom.fleece],
  ["Motif", "Two cranes and cherry blossom", "Lavender sprigs"],
  ["Thread", crane.threads, bloom.threads],
  ["Embroidery", "Both sleeves, shoulder to cuff", "Both sleeves, shoulder to cuff"],
  ["Fabric", notes.fabric, notes.fabric],
  ["Price", money(priceOf(crane.slug)), money(priceOf(bloom.slug))],
];

/** Side by side: the two designs compared feature by feature. */
export default function CompareSection() {
  return (
    <section className="gut pb-[clamp(72px,9vw,140px)]">
      <Heading className="rise pb-10" cap="Side by side" lead="Choose your" tail="sleeves." />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse border-t border-ink text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="w-[200px] py-[22px]"><span className="sr-only">Feature</span></th>
              {renderable.map((p) => (
                <th key={p.slug} scope="col" className="py-[22px] pr-8 font-display text-[30px] font-normal leading-[1.1]">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compareRows.map(([label, a, b]) => (
              <tr key={label} className="border-b border-line">
                <th scope="row" className="cap py-5 pr-8 align-top">{label}</th>
                <td className="copy py-5 pr-8 text-[15px]">{a}</td>
                <td className="copy py-5 pr-8 text-[15px]">{b}</td>
              </tr>
            ))}
            <tr>
              <td className="py-7" />
              {renderable.map((p) => (
                <td key={p.slug} className="py-7 pr-8">
                  <Link className="btn-ink" href={`/products/${p.slug}`}>View {p.nameLead.split(" ").pop()}</Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
