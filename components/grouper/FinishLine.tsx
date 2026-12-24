"use client";

import { DitherBlock } from "@/components/brand/DitherBlock";
import type { Slot } from "@/lib/grouper/types";
import { useReadMarks } from "./readMarks";

// The end of the list, and the loudest thing on the page.
export function FinishLine({ urls, slot }: { urls: string[]; slot: Slot }) {
  const marks = useReadMarks();
  const done = urls.filter((u) => marks.includes(u)).length;
  const finished = done === urls.length;
  const next = slot === "morning" ? "about 6:30 pm" : "about 6:30 am";
  return (
    <section
      aria-label="End of the list"
      className="relative overflow-hidden border-[1.5px] border-ink-900 bg-ink-900 text-paper shadow-lg"
    >
      <DitherBlock className="h-24 border-b-[1.5px] border-ink-900" />
      <div className="px-5 pb-6 pt-5">
        <p className="font-display text-[38px] font-bold uppercase leading-[0.95] tracking-[-0.045em]" aria-live="polite">
          {finished ? "You’re done for now" : `That’s your ${slot}`}
          <span className="text-orange-500">.</span>
        </p>
        <p className="mt-4 font-mono text-[11px] uppercase leading-relaxed tracking-[0.08em] text-orange-200 tabular-nums">
          {done} of {urls.length} read &middot; next list {next}
        </p>
      </div>
    </section>
  );
}
