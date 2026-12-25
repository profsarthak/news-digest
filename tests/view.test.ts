import { test } from "node:test";
import assert from "node:assert/strict";
import { alsoLinks, earlierNote, listsBySlot, shortDate } from "../lib/grouper/view";
import type { Article, Kind, Paper, ReadingList, Slot } from "../lib/grouper/types";

const art = (paper: Paper, kind: Kind, n: number): Article => ({
  url: `https://x/${n}`, title: `T${n}`, blurb: "", paper, kind, publishedAt: "2026-12-24T10:00:00.000Z",
});
const list = (date: string, slot: Slot): ReadingList => ({
  date, slot, builtAt: "", minutes: 0, sections: [], rest: [], missingPapers: [],
});

test("offers one link per other paper, plus any Explained piece", () => {
  const story = {
    lead: art("The Indian Express", "news", 1),
    also: [
      art("The Hindu", "news", 2),
      art("The Hindu", "news", 3),
      art("The Indian Express", "news", 4),
      art("The Indian Express", "explained", 5),
      art("Mint", "money", 6),
    ],
  };
  assert.deepEqual(alsoLinks(story), [
    { label: "The Hindu", url: "https://x/2" },
    { label: "Explained", url: "https://x/5" },
    { label: "Mint", url: "https://x/6" },
  ]);
});

test("short dates do not drift with the server's timezone", () => {
  assert.equal(shortDate("2026-12-24"), "Thu 24 Dec");
  assert.equal(shortDate("2027-01-01"), "Fri 1 Jan");
});

test("finds the newest morning and evening list", () => {
  const lists = [list("2026-12-25", "morning"), list("2026-12-24", "evening"), list("2026-12-24", "morning")];
  assert.deepEqual(listsBySlot(lists), { morning: lists[0], evening: lists[1] });
  assert.deepEqual(listsBySlot([]), { morning: undefined, evening: undefined });
});

test("says why an earlier day's list is showing", () => {
  const thuEvening = list("2026-12-24", "evening");
  const thuMorning = list("2026-12-24", "morning");
  const friMorning = list("2026-12-25", "morning");
  const friEvening = list("2026-12-25", "evening");
  assert.equal(
    earlierNote(thuEvening, friMorning),
    "The evening list for Fri 25 Dec isn’t ready yet. It’s due by about 6:30 pm. This is the one from Thu 24 Dec.",
  );
  assert.equal(
    earlierNote(thuMorning, friEvening),
    "There was no morning list on Fri 25 Dec. This is the one from Thu 24 Dec.",
  );
  assert.equal(earlierNote(friMorning, friMorning), null);
  assert.equal(earlierNote(friMorning, friEvening), null);
});
