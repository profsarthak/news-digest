import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/brand/ButtonLink";
import { StatusBar } from "@/components/brand/StatusBar";
import { StoryRow } from "@/components/grouper/StoryRow";
import { SECTION_TITLE, shortDate } from "@/lib/grouper/view";
import { loadLists, type SlotParam } from "../load";

export const metadata: Metadata = { title: "Everything else" };
export const dynamic = "force-dynamic";

// Every group that did not make the finite list. Sections start closed, so
// this stays a place to look something up rather than a feed to scroll.
export default async function EverythingElsePage(props: SlotParam) {
  const { list } = await loadLists(props);
  const rest = list?.rest ?? [];
  const back = list ? `/today?slot=${list.slot}` : "/today";
  const total = rest.reduce((n, s) => n + s.stories.length, 0);

  return (
    <>
      <StatusBar />
      <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-5">
        <Link
          href={back}
          className="inline-block py-2 font-mono text-[12px] uppercase leading-none tracking-[0.06em] text-ink-600 hover:text-orange-700"
        >
          &larr; Back to your list
        </Link>
        <h1 className="mt-3 font-display text-[44px] font-bold uppercase leading-[0.92] tracking-[-0.045em] text-ink-900">
          Everything else<span className="text-orange-500">.</span>
        </h1>
        <p className="mt-4 font-body text-[15px] leading-relaxed text-ink-700">
          {total} more {total === 1 ? "story" : "stories"}
          {list ? ` from the ${list.slot} of ${shortDate(list.date)}` : ""}. Nothing here needs reading.
        </p>

        <div className="mt-7 space-y-5">
          {rest.map((s, i) => (
            <details key={s.key} className="border-[1.5px] border-ink-900 bg-paper shadow-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
                <span className="font-mono text-[13px] font-bold text-orange-700">
                  /{String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="flex-1 font-display text-lg font-bold uppercase leading-tight tracking-[-0.02em] text-ink-900">
                  {SECTION_TITLE[s.key]}
                </h2>
                <span className="font-mono text-[13px] tabular-nums text-ink-600">{s.stories.length}</span>
              </summary>
              <ul>
                {s.stories.map((story) => (
                  <StoryRow key={story.lead.url} story={story} />
                ))}
              </ul>
            </details>
          ))}
        </div>

        <p className="mb-6 mt-9 font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-ink-600">
          End of the {list?.slot ?? ""} list
        </p>
        <ButtonLink href={back}>&larr; Back to your list</ButtonLink>
      </main>
    </>
  );
}
