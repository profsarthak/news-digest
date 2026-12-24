import Link from "next/link";
import type { ReadingList, Slot } from "@/lib/grouper/types";
import { shortDate } from "@/lib/grouper/view";

type Props = { lists: Record<Slot, ReadingList | undefined>; active: Slot };

// The brand's one rounded shape: a capsule toggle.
export function SlotSwitch({ lists, active }: Props) {
  return (
    <nav
      aria-label="Morning or evening list"
      className="flex overflow-hidden border-[1.5px] border-ink-900 bg-paper"
      style={{ borderRadius: 40 }}
    >
      {(["morning", "evening"] as const).map((slot) => {
        const list = lists[slot];
        const look = "flex min-h-12 flex-1 flex-col items-center justify-center gap-1 font-mono text-[11px] uppercase leading-none tracking-[0.08em]";
        if (!list)
          return (
            <span key={slot} className={`${look} text-ink-500`}>
              {slot}
              <span className="text-[10px]">not yet</span>
            </span>
          );
        const on = slot === active;
        return (
          <Link
            key={slot}
            href={`/today?slot=${slot}`}
            aria-current={on ? "page" : undefined}
            className={`${look} ${on ? "bg-ink-900 text-paper" : "text-ink-700 hover:bg-bone-dk"}`}
          >
            {slot}
            <span className={`text-[10px] ${on ? "text-orange-200" : "text-ink-500"}`}>{shortDate(list.date)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
