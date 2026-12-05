/**
 * One label-and-figure line of an order summary.
 *
 * The cart, the checkout and the confirmation all total an order the same way,
 * so they share this row rather than each keeping a copy of it. `className`
 * carries the type and colour of wherever it is being rendered: the checkout
 * passes `sc-sum`, which is the skin's own pair of colours.
 */
export default function SummaryRow({
  label,
  value,
  className = "text-[15px]",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`flex justify-between gap-4 ${className}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
