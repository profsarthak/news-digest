import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDueList } from "../lib/grouper/build";
import { fileStore, type Store } from "../lib/grouper/storage";
import type { Article } from "../lib/grouper/types";

const embed = async (texts: string[]) => texts.map((t) => (t.includes("Rafale") ? [1, 0] : [0, 1]));
const story = (title: string, host: string, publishedAt: string): Article => ({
  url: `https://${host}/${encodeURIComponent(title)}/`,
  title, blurb: "", kind: "news", publishedAt,
  paper: host.includes("hindu") ? "The Hindu" : "The Indian Express",
});

async function withStore(run: (s: Store) => Promise<void>) {
  const dir = await mkdtemp(path.join(tmpdir(), "grouper-"));
  try {
    await run(fileStore(dir));
  } finally {
    await rm(dir, { recursive: true });
  }
}
const evening = new Date("2026-12-24T17:30:00+05:30");

test("groups the same story across papers and saves the list", () =>
  withStore(async (store) => {
    await store.addArticles(
      [
        story("Rafale line for Hyderabad", "indianexpress.com/article/india", "2026-12-24T08:00:00.000Z"),
        story("Hyderabad to get Rafale line", "www.thehindu.com/news/national", "2026-12-24T09:00:00.000Z"),
      ],
      evening,
    );
    const list = await buildDueList(store, embed, evening);
    assert.deepEqual([list!.date, list!.slot, list!.sections[0].stories.length], ["2026-12-24", "evening", 1]);
    assert.equal(list!.sections[0].stories[0].also[0].paper, "The Hindu");
    assert.deepEqual((await store.latestLists(1))[0], list);
  }));

test("the same article by two routes counts once, and keeps the paper's own link", () =>
  withStore(async (store) => {
    const direct = story("Rafale line for Hyderabad", "indianexpress.com/article/india", "2026-12-24T08:00:00.000Z");
    const viaGoogle = { ...direct, url: "https://news.google.com/rss/articles/abc", title: "Rafale line for Hyderabad " };
    await store.addArticles([viaGoogle, direct], evening);
    const list = await buildDueList(store, embed, evening);
    assert.deepEqual(list!.sections[0].stories, [{ lead: direct, also: [] }]);
  }));

test("a story read through Google News is not given again when the paper's own link appears", () =>
  withStore(async (store) => {
    const direct = story("Rafale line for Hyderabad", "indianexpress.com/article/india", "2026-12-23T22:00:00.000Z");
    const morning = new Date("2026-12-24T06:00:00+05:30");
    await store.addArticles([{ ...direct, url: "https://news.google.com/rss/articles/abc" }], morning);
    await buildDueList(store, embed, morning);
    await store.addArticles([direct, story("Ebola ends in Kenya", "indianexpress.com/article/world", "2026-12-24T09:00:00.000Z")], evening);
    const list = await buildDueList(store, embed, evening);
    const all = [...list!.sections, ...list!.rest].flatMap((s) => s.stories.map((x) => x.lead.title));
    assert.deepEqual(all, ["Ebola ends in Kenya"]);
  }));

test("a list is fixed once made, unless forced", () =>
  withStore(async (store) => {
    await store.addArticles([story("One", "indianexpress.com/article/india", "2026-12-24T08:00:00.000Z")], evening);
    assert.ok(await buildDueList(store, embed, evening));
    assert.equal(await buildDueList(store, embed, new Date("2026-12-24T20:00:00+05:30")), null);
    assert.ok(await buildDueList(store, embed, evening, { force: true }));
  }));

test("never saves an empty list, so the last good one stays up", () =>
  withStore(async (store) => {
    await assert.rejects(buildDueList(store, embed, evening), /nothing to list/i);
    assert.deepEqual(await store.latestLists(1), []);
  }));

test("NYT stories never reach the matching model, which the paper's terms rule out", () =>
  withStore(async (store) => {
    const morning = new Date("2026-12-24T06:00:00+05:30");
    const nyt: Article = {
      url: "https://www.nytimes.com/2026/12/23/world/europe/harbour.html", title: "Harbour reopens after strike", blurb: "Ships are back.",
      paper: "The New York Times", kind: "world", rank: 0, publishedAt: "2026-12-23T20:00:00.000Z",
    };
    await store.addArticles([nyt, story("Rafale line for Hyderabad", "indianexpress.com/article/india", "2026-12-23T22:00:00.000Z")], morning);
    const seen: string[] = [];
    const list = await buildDueList(store, async (texts) => (seen.push(...texts), embed(texts)), morning);
    assert.deepEqual(seen.filter((t) => /harbour|ships/i.test(t)), []);
    assert.deepEqual(list!.sections.map((s) => [s.key, s.stories[0].lead.title]), [
      ["news", "Rafale line for Hyderabad"],
      ["world", "Harbour reopens after strike"],
    ]);
  }));
