import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalUrl, cleanText, collect, mergeArticles, parseFeed } from "../lib/grouper/collect";
import type { Article } from "../lib/grouper/types";
import { FEEDS, type Feed } from "../lib/grouper/sources";

const rss = (items: string) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>x</title>${items}</channel></rss>`;
const item = (title: string, link: string, extra = "") =>
  `<item><title>${title}</title><link>${link}</link><pubDate>Thu, 24 Dec 2026 10:00:00 +0000</pubDate>${extra}</item>`;
const hindu: Feed = { id: "th-national", paper: "The Hindu", url: "https://h/national" };
const tc: Feed = { id: "th-text-context", paper: "The Hindu", url: "https://h/tc", kind: "textcontext" };

const art = (over: Partial<Article> = {}): Article => ({
  url: "https://www.thehindu.com/news/national/a/article1.ece",
  title: "A",
  blurb: "",
  paper: "The Hindu",
  kind: "news",
  publishedAt: "2026-12-24T10:00:00.000Z",
  ...over,
});

test("cleans double-escaped entities and stray spaces from titles", () => {
  assert.equal(cleanText("auto R&amp;amp;D  may get  ₹43 crore"), "auto R&D may get ₹43 crore");
  assert.equal(cleanText("raises  ₹ 460 crore"), "raises ₹460 crore");
  assert.equal(cleanText("<p>It&#8217;s <b>here</b></p>"), "It’s here");
});

test("strips tracking from links so one article has one address", () => {
  assert.equal(
    canonicalUrl("https://www.livemint.com/economy/a-1.html?utm_source=rss#top"),
    "https://www.livemint.com/economy/a-1.html",
  );
});

test("parses a feed into articles and drops unwanted ones", async () => {
  const xml = rss(
    item("Real story", "https://www.thehindu.com/news/national/a/article1.ece", "<description>Blurb here</description>") +
      item("Match report", "https://www.thehindu.com/sport/cricket/b/article2.ece") +
      item("Budget Live Updates", "https://www.thehindu.com/news/national/c/article3.ece"),
  );
  const got = await parseFeed(xml, hindu);
  assert.deepEqual(got, [art({ title: "Real story", blurb: "Blurb here" })]);
});

test("a dedicated feed's kind wins over the URL section", async () => {
  const got = await parseFeed(
    rss(item("Tackling the drug trade", "https://www.thehindu.com/news/national/a/article1.ece")),
    tc,
  );
  assert.equal(got[0].kind, "textcontext");
});

test("Hindu pieces labelled Explained count as explained", async () => {
  const got = await parseFeed(
    rss(item("What’s the row over the CLAT 2027? | Explained", "https://www.thehindu.com/news/national/a/article1.ece")),
    hindu,
  );
  assert.equal(got[0].kind, "explained");
});

test("skips items without a usable link, title or date", async () => {
  const got = await parseFeed(
    rss(
      `<item><title>No link</title></item>` +
        `<item><title>No date</title><link>https://www.thehindu.com/news/national/a/article1.ece</link></item>`,
    ),
    hindu,
  );
  assert.deepEqual(got, []);
});

test("merging keeps one copy per link and forgets old articles", () => {
  const now = new Date("2026-12-24T12:00:00Z");
  const old = art({ url: "https://x/old", publishedAt: "2026-12-19T10:00:00.000Z" });
  const merged = mergeArticles([art(), old], [art({ title: "A, updated" })], now);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].title, "A, updated");
});

test("merging never downgrades a Text & Context piece to plain news", () => {
  const now = new Date("2026-12-24T12:00:00Z");
  assert.equal(mergeArticles([art({ kind: "textcontext" })], [art()], now)[0].kind, "textcontext");
  assert.equal(mergeArticles([art()], [art({ kind: "textcontext" })], now)[0].kind, "textcontext");
});

test("broken feeds are named and do not stop the others", async () => {
  const feeds: Feed[] = [hindu, tc, { id: "mint-news", paper: "Mint", url: "https://m/news" }];
  const got = await collect(async (url) => {
    if (url !== hindu.url) throw new Error("503");
    return rss(item("Real story", "https://www.thehindu.com/news/national/a/article1.ece"));
  }, feeds, new Date("2026-12-24T12:00:00Z"));
  assert.equal(got.articles.length, 1);
  assert.deepEqual(got.failedFeeds, ["th-text-context", "mint-news"]);
});

const googleItem = (title: string, source = "The Indian Express") =>
  item(`${title} - ${source}`, `https://news.google.com/rss/articles/${encodeURIComponent(title)}?oc=5`,
    `<source url="https://x">${source}</source><description>&lt;a href="x"&gt;${title}&lt;/a&gt;</description>`);
const express: Feed = {
  id: "ie-explained", paper: "The Indian Express", url: "https://ie/explained",
  backup: { query: "site:indianexpress.com/article/explained when:2d", kind: "explained" },
};
const refused = (backupXml: string) => async (url: string) => {
  if (url === express.url) throw new Error("HTTP 403");
  assert.match(url, /^https:\/\/news\.google\.com\/rss\/search\?q=site%3Aindianexpress\.com/);
  return backupXml;
};
const NOON = new Date("2026-12-24T12:00:00Z");

test("a refused feed falls back to Google News, with a clean headline and kind", async () => {
  const got = await collect(refused(rss(googleItem("Why Nagaland wants a register"))), [express], NOON);
  assert.deepEqual(got.articles, [{
    url: "https://news.google.com/rss/articles/Why%20Nagaland%20wants%20a%20register",
    title: "Why Nagaland wants a register", blurb: "", paper: "The Indian Express", kind: "explained",
    publishedAt: "2026-12-24T10:00:00.000Z",
  }]);
  assert.deepEqual([got.viaBackup, got.failedFeeds], [["ie-explained"], []]);
});

test("the backup drops blank headlines, junk and other publishers", async () => {
  const xml = rss(googleItem("") + googleItem("Budget Live Updates") + googleItem("Copied story", "Some Other Site"));
  assert.deepEqual((await collect(refused(xml), [express], NOON)).articles, []);
});

test("the backup is not used while the paper's own feed works", async () => {
  const seen: string[] = [];
  const got = await collect(async (url) => {
    seen.push(url);
    return rss(item("Why X", "https://indianexpress.com/article/explained/explained-law/why-x-1/"));
  }, [express], NOON);
  assert.deepEqual([seen, got.viaBackup], [[express.url], []]);
});

test("a feed is only reported as failed when its backup fails too", async () => {
  const got = await collect(async () => { throw new Error("HTTP 403"); }, [express], NOON);
  assert.deepEqual([got.failedFeeds, got.viaBackup], [["ie-explained"], []]);
});

test("every Indian Express feed has a backup", () => {
  assert.ok(FEEDS.filter((f) => f.paper === "The Indian Express").every((f) => f.backup));
});

test("only reads the papers' own public feeds", () => {
  const hosts = new Set(FEEDS.map((f) => new URL(f.url).hostname));
  assert.deepEqual([...hosts].sort(), ["indianexpress.com", "rss.nytimes.com", "www.livemint.com", "www.thehindu.com"]);
});

test("backup searches avoid the forms Google News silently ignores", () => {
  // Checked by hand on 25 Dec 2026: brackets dropped half of an OR search, and
  // -inurl: excluded nothing. Plain OR and -site: do work.
  for (const f of FEEDS) assert.doesNotMatch(f.backup?.query ?? "", /[()]|inurl:/, f.id);
});

test("keeps the order a ranked feed gives its stories", async () => {
  const nyt: Feed = { id: "nyt-world", paper: "The New York Times", url: "https://n/world", rankFrom: 100 };
  const got = await parseFeed(
    rss(
      item("Harbour reopens", "https://www.nytimes.com/2027/01/01/world/europe/a.html") +
        item("A live post", "https://www.nytimes.com/live/2027/01/01/world/b") +
        item("Talks resume", "https://www.nytimes.com/2027/01/01/world/asia/c.html"),
    ),
    nyt,
  );
  assert.deepEqual(got.map((a) => [a.title, a.kind, a.rank]), [["Harbour reopens", "world", 100], ["Talks resume", "world", 101]]);
});

test("a story on the NYT's home page keeps that place, not its lower one on the World page", async () => {
  const same = "https://www.nytimes.com/2027/01/01/world/asia/c.html";
  const { articles } = await collect(
    async (url) => rss(url.includes("HomePage") ? item("Talks resume", same) : url.includes("World") ? item("Harbour reopens", "https://www.nytimes.com/2027/01/01/world/europe/a.html") + item("Talks resume", same) : ""),
    FEEDS.filter((f) => f.paper === "The New York Times"),
    new Date("2026-12-24T12:00:00Z"),
  );
  const rank = Object.fromEntries(articles.map((a) => [a.title, a.rank!]));
  assert.equal(articles.length, 2);
  assert.ok(rank["Talks resume"] < rank["Harbour reopens"]);
});
