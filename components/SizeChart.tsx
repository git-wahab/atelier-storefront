import { sizeChart, sizes as shopSizes } from "@/lib/config";

/**
 * Flat garment measurements: a row per measurement, a column per size.
 *
 * Written the way the project's only other table is — `components/home/CompareSection.tsx`
 * — a scrolling wrapper, a hairline above and between rows, `cap` headers beside
 * `copy` cells. Columns come from `sizes` — the product's own, passed in by the
 * size picker — so the chart follows the picker rather than keeping its own
 * list of sizes. A size with no measurement in `lib/config.ts` shows an em dash.
 */
export default function SizeChart({ sizes = shopSizes }: { sizes?: string[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[280px] border-collapse border-t border-ink text-left">
        <caption className="cap pb-4 text-left">Measured flat, in {sizeChart.unit}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="py-5 pr-8">
              <span className="sr-only">Measurement</span>
            </th>
            {sizes.map((s) => (
              <th key={s} scope="col" className="cap py-5 pr-8 text-ink">{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizeChart.rows.map((row) => (
            <tr key={row.measurement} className="border-b border-line">
              <th scope="row" className="cap py-5 pr-8 align-top">{row.measurement}</th>
              {sizes.map((s) => {
                // Guarded with typeof rather than `?? "—"` for the reason priceOf
                // gives in lib/config.ts: a plain object literal also answers for
                // inherited keys, and "constructor" would reach the page as a
                // function.
                const figure = row.bySize[s];
                return (
                  <td key={s} className="copy py-5 pr-8 text-[15px]">
                    {typeof figure === "number" ? figure : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
