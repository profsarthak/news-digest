type Props = { tabs: { id: string; label: string }[] };

// File-folder tabs sitting on a heavy ink rail. Each jumps to its section.
export function FolderTabs({ tabs }: Props) {
  return (
    <nav aria-label="Sections" className="flex items-end gap-1 border-b-[6px] border-ink-900">
      {tabs.map((t, i) => (
        <a
          key={t.id}
          href={`#${t.id}`}
          className="-mb-px flex min-h-11 flex-auto items-center justify-center gap-1.5 bg-ink-900 px-2.5 font-mono text-[11px] uppercase leading-none tracking-[0.04em] min-[360px]:px-4 min-[360px]:tracking-[0.06em] text-paper transition-transform duration-[170ms] hover:-translate-y-1 active:translate-y-0 motion-reduce:transition-none"
          style={{ clipPath: "polygon(7% 0, 93% 0, 100% 100%, 0 100%)" }}
        >
          <span className="text-orange-200">/{String(i + 1).padStart(2, "0")}</span>
          {t.label}
        </a>
      ))}
    </nav>
  );
}
