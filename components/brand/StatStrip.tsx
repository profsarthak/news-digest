type Props = { stats: { value: string; label: string; signal?: boolean }[] };

// StatCallouts in a bordered strip. Give `signal` to the one number that matters.
export function StatStrip({ stats }: Props) {
  return (
    <dl className="flex border-[1.5px] border-ink-900 bg-paper">
      {stats.map((s) => (
        <div
          key={s.label}
          className="flex flex-1 flex-col-reverse justify-end border-r-[1.5px] border-ink-900 px-3.5 py-3 last:border-r-0"
        >
          <dt className="mt-2 font-mono text-[11px] uppercase leading-tight tracking-[0.06em] text-ink-500">
            {s.label}
          </dt>
          <dd
            className={`font-display text-[38px] font-bold leading-[0.9] tracking-[-0.03em] tabular-nums ${s.signal ? "text-orange-500" : "text-ink-900"}`}
          >
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
