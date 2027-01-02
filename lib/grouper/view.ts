import type { ReadingList, SectionKey, Slot, Story } from "./types";

export const SECTION_TITLE: Record<SectionKey, string> = {
  news: "Main news",
  world: "World",
  opinion: "Opinion",
  explained: "Explained",
  money: "Money & tech",
  updates: "Story updates",
};

/** One link per other paper that has the story, plus any Explained piece. */
export function alsoLinks({ lead, also }: Story): { label: string; url: string }[] {
  const seen = new Set<string>([lead.paper]);
  return also.flatMap((a) => {
    const label = a.kind === "explained" ? "Explained" : a.paper;
    if (seen.has(label)) return [];
    seen.add(label);
    return [{ label, url: a.url }];
  });
}

/** "2026-12-24" as "Thu 24 Dec". */
export function shortDate(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  }).formatToParts(new Date(`${iso}T00:00:00Z`));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

/** The newest list of each kind. `lists` must be newest first. */
export function listsBySlot(lists: ReadingList[]): Record<Slot, ReadingList | undefined> {
  return {
    morning: lists.find((l) => l.slot === "morning"),
    evening: lists.find((l) => l.slot === "evening"),
  };
}

/** Why the list on screen is from an earlier day than the newest one, if it is. */
export function earlierNote(list: ReadingList, latest: ReadingList): string | null {
  if (list.date >= latest.date) return null;
  const day = shortDate(latest.date);
  const why =
    list.slot === "evening"
      ? `The evening list for ${day} isn’t ready yet. It’s due by about 6:30 pm.`
      : `There was no morning list on ${day}.`;
  return `${why} This is the one from ${shortDate(list.date)}.`;
}
