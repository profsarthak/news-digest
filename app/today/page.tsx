import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/brand/ButtonLink";
import { CropFrame } from "@/components/brand/CropFrame";
import { FolderTabs } from "@/components/brand/FolderTabs";
import { StatStrip } from "@/components/brand/StatStrip";
import { StatusBar } from "@/components/brand/StatusBar";
import { FinishLine } from "@/components/grouper/FinishLine";
import { ReadCount } from "@/components/grouper/ReadCount";
import { SlotSwitch } from "@/components/grouper/SlotSwitch";
import { StoryRow } from "@/components/grouper/StoryRow";
import { earlierNote, SECTION_TITLE, shortDate } from "@/lib/grouper/view";
import { loadLists, type SlotParam } from "./load";

export const metadata: Metadata = {
  title: "Today’s list",
  description: "One finite news list each morning and evening.",
};
export const dynamic = "force-dynamic";

const TAB_LABEL = { news: "News", world: "World", opinion: "Opinion", explained: "Explained", money: "Money", updates: "Updates" };

export default async function TodayPage(props: SlotParam) {
  const { lists, list, latest } = await loadLists(props);
  if (!list || !latest) return <NoListYet />;

  const stories = list.sections.flatMap((s) => s.stories);
  const urls = stories.map((s) => s.lead.url);
  const papers = new Set(stories.map((s) => s.lead.paper)).size;
  const earlier = earlierNote(list, latest);
  const left = list.rest.reduce((n, s) => n + s.stories.length, 0);

  return (
    <>
      <StatusBar />
      <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-7">
        <header>
          <p className="font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-orange-700">
            &#9670; Your {list.slot} list
          </p>
          <h1 className="mt-3 font-display text-[52px] font-bold uppercase leading-[0.92] tracking-[-0.045em] text-ink-900">
            {shortDate(list.date)}
            <span className="text-orange-500">.</span>
          </h1>
          <div className="mt-6 space-y-4">
            <SlotSwitch lists={lists} active={list.slot} />
            {earlier && (
              <div className="border-[1.5px] border-ink-900 bg-muted-bg px-3 pt-3 font-body text-sm leading-normal text-ink-700">
                <p>{earlier}</p>
                <Link
                  href={`/today?slot=${latest.slot}`}
                  className="inline-block py-3 font-mono text-[12px] uppercase leading-none tracking-[0.06em] text-orange-700 underline underline-offset-4"
                >
                  &larr; Back to {shortDate(latest.date)}, {latest.slot}
                </Link>
              </div>
            )}
            <StatStrip
              stats={[
                { value: String(list.minutes), label: "minutes or so", signal: true },
                { value: String(stories.length), label: "stories" },
                { value: String(papers).padStart(2, "0"), label: papers === 1 ? "paper" : "papers" },
              ]}
            />
          </div>
          {list.missingPapers.length > 0 && (
            <p className="mt-4 border-[1.5px] border-ink-900 bg-muted-bg p-3 font-body text-sm leading-normal text-ink-700">
              Nothing new from {list.missingPapers.join(" or ")} in the last two days. Its feed may be down.
            </p>
          )}
        </header>

        <div className="mt-8">
          <FolderTabs tabs={list.sections.map((s) => ({ id: s.key, label: TAB_LABEL[s.key] }))} />
        </div>

        <div className="mt-6 space-y-8">
          {list.sections.map((s, i) => (
            <section key={s.key} id={s.key} aria-labelledby={`${s.key}-title`} className="scroll-mt-16">
              <CropFrame surface={s.key === "opinion" ? "sage" : "paper"}>
                <div className="flex items-end justify-between gap-3 px-4 pb-4 pt-6">
                  <h2 id={`${s.key}-title`}>
                    <span className="block font-mono text-[11px] uppercase leading-none tracking-[0.1em] text-orange-700">
                      /{String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="mt-2 block font-display text-[26px] font-bold uppercase leading-none tracking-[-0.03em] text-ink-900">
                      {SECTION_TITLE[s.key]}
                    </span>
                  </h2>
                  <span className="font-mono text-[13px] leading-none text-ink-600">
                    <ReadCount urls={s.stories.map((x) => x.lead.url)} />
                  </span>
                </div>
                <ul>
                  {s.stories.map((story) => (
                    <StoryRow key={story.lead.url} story={story} tickable />
                  ))}
                </ul>
              </CropFrame>
            </section>
          ))}
          <FinishLine urls={urls} slot={list.slot} />
          {left > 0 && (
            <ButtonLink href={`/today/all?slot=${list.slot}`}>See everything else ({left}) &rarr;</ButtonLink>
          )}
        </div>
        <ArchiveLink />
      </main>
    </>
  );
}

function ArchiveLink() {
  return (
    <p className="mt-10 font-mono text-[11px] uppercase leading-relaxed tracking-[0.06em] text-ink-600">
      <Link href="/" className="inline-block py-2 underline underline-offset-4 hover:text-orange-700">
        Old NewsDigest archive, June to July 2026
      </Link>
    </p>
  );
}

function NoListYet() {
  return (
    <>
      <StatusBar />
      <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-7">
        <h1 className="font-display text-[44px] font-bold uppercase leading-[0.92] tracking-[-0.045em] text-ink-900">
          No list yet<span className="text-orange-500">.</span>
        </h1>
        <p className="mt-5 font-body text-[17px] leading-relaxed text-ink-700">
          The first one appears after the grouper job runs. On a PC, that is{" "}
          <code className="font-mono text-[15px]">npm run grouper</code>.
        </p>
        <ArchiveLink />
      </main>
    </>
  );
}
