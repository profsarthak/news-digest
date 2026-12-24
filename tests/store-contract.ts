// The same checks for every storage backend.
import assert from "node:assert/strict";
import type { Store } from "../lib/grouper/storage";
import type { Article, ReadingList, Slot } from "../lib/grouper/types";

const article = (n: number, over: Partial<Article> = {}): Article => ({
  url: `https://www.thehindu.com/news/national/s${n}/article${n}.ece`,
  title: `Story ${n} ₹5 ‘quoted’`,
  blurb: "",
  paper: "The Hindu",
  kind: "news",
  publishedAt: "2026-12-24T10:00:00.000Z",
  ...over,
});
const list = (date: string, slot: Slot, minutes = 1): ReadingList => ({
  date, slot, minutes, builtAt: `${date}T12:00:00.000Z`, sections: [], rest: [], missingPapers: [],
});

export async function checkStore(store: Store): Promise<void> {
  const now = new Date("2026-12-24T12:00:00Z");
  assert.deepEqual(await store.readArticles(), []);
  assert.deepEqual(await store.latestLists(5), []);

  await store.addArticles([article(1), article(2, { kind: "textcontext" })], now);
  await store.addArticles([article(1, { title: "Story 1, updated" }), article(2), article(3)], now);
  const got = (await store.readArticles()).sort((a, b) => a.url.localeCompare(b.url));
  assert.deepEqual(got.map((a) => a.title), ["Story 1, updated", article(2).title, article(3).title]);
  assert.equal(got[1].kind, "textcontext", "a Text & Context piece stays one");

  await store.addArticles([article(4, { publishedAt: "2026-12-29T10:00:00.000Z" })], new Date("2026-12-29T12:00:00Z"));
  assert.equal((await store.readArticles()).length, 1, "old articles are forgotten");

  await store.writeList(list("2026-12-24", "morning"));
  await store.writeList(list("2026-12-24", "evening"));
  await store.writeList(list("2026-12-23", "evening"));
  await store.writeList(list("2026-12-24", "evening", 34));
  assert.deepEqual(
    (await store.latestLists(2)).map((l) => [l.date, l.slot, l.minutes]),
    [["2026-12-24", "evening", 34], ["2026-12-24", "morning", 1]],
    "newest first, evening after morning, rebuilt list replaces the old one",
  );
}
