/** A number whose box is already wide enough while it still shows "–", so its neighbours never move. */
export function FixedNumber({ value, chars }: { value: number | string | null; chars: number }) {
  return (
    <span className="inline-block text-center tabular-nums" style={{ minWidth: `${chars}ch` }}>
      {value ?? "–"}
    </span>
  );
}
