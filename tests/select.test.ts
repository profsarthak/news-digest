import { test } from "node:test";
import assert from "node:assert/strict";
import { buildList } from "../lib/grouper/select";
import type { Article, Kind, Paper, ReadingList } from "../lib/grouper/types";

const NOW = new Date("2026-12-24T17:00:00+05:30");
const IE = "The Indian Express", TH = "The Hindu", MT = "Mint", NYT = "The New York Times";
const BASE: Record<Paper, string> = {
  [IE]: "https://indianexpress.com/article/",
  [TH]: "https://www.thehindu.com/",
  [MT]: "https://www.livemint.com/",
  [NYT]: "https://www.nytimes.com/2026/12/24/world/",
} as Record<Paper, string>;

let n = 0;
function art(paper: Paper, kind: Kind, over: Partial<Article> & { path?: string; hoursAgo?: number } = {}): Article {
  const { path = "x/", hoursAgo = 2, ...rest } = over;
  n++;
  return {
    url: `${BASE[paper]}${path}story-${n}/`,
    title: `Story ${n}`,
    blurb: "",
    paper,
    kind,
    publishedAt: new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString(),
    ...rest,
  };
}
const many = <T>(k: number, f: () => T) => Array.from({ length: k }, f);

/** A full day: enough of everything for either slot. */
function fullDay() {
  return {
    groups: [
      ...many(8, () => [art(IE, "news", { path: "india/" })]),
      ...many(3, () => [art(IE, "news", { path: "india/" }), art(TH, "news"), art(MT, "news")]),
      ...many(4, () => [art(IE, "explained", { path: "explained/explained-global/" })]),
      ...["economy/", "market/", "technology/", "companies/", "companies/", "economy/"].map((path) => [art(MT, "money", { path })]),
    ],
    opinion: [
      ...many(3, () => art(TH, "editorial")),
      ...many(3, () => art(TH, "oped", { path: "opinion/op-ed/" })),
      ...many(2, () => art(TH, "textcontext")),
      ...many(3, () => art(IE, "opinion")),
    ],
  };
}
const build = (over: Partial<Parameters<typeof buildList>[0]> = {}) =>
  buildList({ ...fullDay(), previous: [], date: "2026-12-24", slot: "evening", now: NOW, ...over });
const shape = (l: ReadingList) => l.sections.map((s) => [s.key, s.stories.length]);
const urls = (l: ReadingList, part: "sections" | "rest") =>
  l[part].flatMap((s) => s.stories.flatMap((x) => [x.lead, ...x.also].map((a) => a.url)));
const section = (l: ReadingList, key: string) => l.sections.find((s) => s.key === key)!.stories;

test("evening is news, explained and money, in about 35 minutes", () => {
  const l = build();
  assert.deepEqual(shape(l), [["news", 4], ["explained", 2], ["money", 4]]);
  assert.equal(l.minutes, 34);
});

test("morning is news and The Hindu's opinion, in about 25 minutes", () => {
  const l = build({ slot: "morning" });
  assert.deepEqual(shape(l), [["news", 3], ["opinion", 3]]);
  assert.equal(l.minutes, 23);
  assert.deepEqual(section(l, "opinion").map((s) => s.lead.kind), ["editorial", "oped", "textcontext"]);
  assert.ok(section(l, "opinion").every((s) => s.lead.paper === TH));
});

test("every article appears exactly once, picked or not", () => {
  const day = fullDay();
  for (const slot of ["morning", "evening"] as const) {
    const l = build({ ...day, slot });
    const all = [...urls(l, "sections"), ...urls(l, "rest")];
    assert.equal(new Set(all).size, all.length, "no repeats");
    assert.equal(all.length, [...day.groups.flat(), ...day.opinion].length, "nothing lost");
  }
});

test("stories that more papers carried come first", () => {
  const big = [art(TH, "news"), art(IE, "news", { path: "india/" }), art(MT, "news")];
  const l = build({ groups: [...many(9, () => [art(IE, "news", { path: "india/" })]), big] });
  assert.equal(section(l, "news")[0].lead.url, big[1].url, "and the Express version is the one to open");
  assert.equal(section(l, "news")[0].also.length, 2);
});

test("money stories open in Mint and are not all from one corner", () => {
  const groups = [
    ...many(6, () => [art(MT, "money", { path: "companies/" })]),
    [art(IE, "money", { path: "business/" }), art(MT, "money", { path: "economy/" })],
    [art(MT, "money", { path: "market/" })],
    [art(MT, "money", { path: "technology/" })],
  ];
  const money = section(build({ groups }), "money");
  assert.ok(money.every((s) => s.lead.paper === MT));
  const corners = money.map((s) => new URL(s.lead.url).pathname.split("/")[1]);
  assert.deepEqual([...corners].sort(), ["companies", "economy", "market", "technology"]);
});

test("the evening never repeats a morning story, even through another paper", () => {
  const morningCopy = art(IE, "news", { path: "india/", hoursAgo: 12 });
  const first = build({ slot: "morning", groups: [[morningCopy]], now: new Date(NOW.getTime() - 10 * 3_600_000) });
  assert.equal(section(first, "news").length, 1);
  const later = art(TH, "news", { hoursAgo: 1 });
  const second = build({ groups: [[morningCopy, later], ...fullDay().groups], previous: [first] });
  assert.ok(!urls(second, "sections").includes(later.url));
  const updates = second.rest.find((s) => s.key === "updates")!.stories;
  assert.deepEqual([updates[0].lead.url, updates[0].update], [later.url, true]);
});

/** A story the reader got ten hours ago, and what the papers have run on it. */
function running(reports: Article[]) {
  const given = art(IE, "news", { path: "india/", hoursAgo: 12 });
  const first = build({ slot: "morning", groups: [[given]], now: new Date(NOW.getTime() - 10 * 3_600_000) });
  return { given, groups: [[given, ...reports], ...fullDay().groups], previous: [first] };
}
const inUpdates = (l: ReadingList) => (l.rest.find((s) => s.key === "updates")?.stories ?? []).map((s) => s.lead.url);

test("a story comes back to main news when all three papers have new reports on it", () => {
  const news = [art(IE, "news", { path: "world/", title: "US strikes Cuba" }), art(TH, "news"), art(MT, "news")];
  const { given, ...input } = running(news);
  const l = build(input);
  const back = section(l, "news").find((s) => s.lead.url === news[0].url);
  assert.ok(back, "picked again");
  assert.equal(back.update, true, "and marked, so the page can say so");
  assert.equal(back.also.length, 2);
  assert.ok(![...urls(l, "sections"), ...urls(l, "rest")].includes(given.url), "what was already given stays out");
  assert.deepEqual(inUpdates(l), [], "and it is not listed twice");
});

test("a smaller update stays under Story updates", () => {
  const cases: [string, Article[]][] = [
    ["two papers", [art(IE, "news", { path: "world/" }), art(TH, "news")]],
    ["the third paper wrote before the last list", [art(IE, "news", { path: "world/" }), art(TH, "news"), art(MT, "news", { hoursAgo: 11 })]],
    ["the third paper only explains it", [art(TH, "news"), art(MT, "news"), art(IE, "explained", { path: "explained/explained-global/" })]],
  ];
  for (const [why, reports] of cases) {
    const l = build(running(reports));
    assert.ok(!section(l, "news").some((s) => reports.includes(s.lead)), why);
    assert.equal(inUpdates(l).length, 1, why);
  }
});

test("a big update that misses the cut is still found under Story updates", () => {
  const crash = (paper: Paper) => art(paper, "news", { title: "Three killed in road accident" });
  const news = [IE, TH, MT].map((p) => crash(p as Paper));
  const input = running(news);
  const bills = many(4, () => [IE, TH, MT].map((p) => art(p as Paper, "news", { title: "Lok Sabha passes Bill" })));
  const l = build({ ...input, groups: [...bills, ...input.groups] });
  assert.deepEqual(inUpdates(l), [news[0].url]);
  assert.ok(!l.rest.find((s) => s.key === "news")!.stories.some((s) => s.lead.url === news[0].url));
});

test("a story split into two groups comes back only once", () => {
  const given = [art(IE, "news", { path: "world/", hoursAgo: 12 }), art(TH, "news", { hoursAgo: 12 })];
  const first = build({ slot: "morning", groups: [given], now: new Date(NOW.getTime() - 10 * 3_600_000) });
  const half = (old: Article) => [old, ...[IE, TH, MT].map((p) => art(p as Paper, "news", { path: "world/", title: "Ex-PM turned back at border" }))];
  const l = build({ groups: [half(given[0]), half(given[1]), ...fullDay().groups], previous: [first] });
  assert.equal(section(l, "news").filter((s) => s.update).length, 1);
  assert.equal(inUpdates(l).length, 1, "the other half is still there to find");
});

/** A story given three days ago, whose first report is now too old to be grouped. */
function longRunning() {
  const at = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * 3_600_000);
  const given = art(IE, "news", { path: "world/", hoursAgo: 62 });
  const followUp = art(TH, "news", { hoursAgo: 40 });
  const first = build({ groups: [[given]], opinion: [], now: at(60) });
  const second = build({ groups: [[given, followUp]], opinion: [], previous: [first], now: at(36) });
  assert.deepEqual(inUpdates(second), [followUp.url]);
  return { followUp, previous: [second, first] };
}

test("a story last given days ago is marked too, and picked as before", () => {
  const { followUp, previous } = longRunning();
  const report = art(IE, "news", { path: "world/", title: "Cabinet clears Bill" });
  const l = build({ groups: [[followUp, report], ...fullDay().groups], previous });
  const back = section(l, "news").find((s) => s.lead.url === report.url);
  assert.ok(back, "one paper is still enough after two days");
  assert.equal(back.update, true);
});

test("the mark lasts for as long as the story runs, picked or not", () => {
  const { followUp, previous } = longRunning();
  const next = art(MT, "news", { hoursAgo: 20 });
  const bills = many(4, () => [IE, TH, MT].map((p) => art(p as Paper, "news", { hoursAgo: 20 })));
  const third = build({ groups: [[followUp, next], ...bills], opinion: [], previous, now: new Date(NOW.getTime() - 18 * 3_600_000) });
  assert.deepEqual(inUpdates(third), [next.url], "missed the cut");
  const report = art(IE, "news", { path: "world/", title: "Cabinet clears Bill" });
  const l = build({ groups: [[next, report], ...fullDay().groups], previous: [third] });
  assert.equal(section(l, "news").find((s) => s.lead.url === report.url)?.update, true);
});

test("a story that was only under everything else is not marked", () => {
  const seen = art(TH, "news", { hoursAgo: 12 });
  const groups = [...many(6, () => [art(IE, "news", { path: "india/", hoursAgo: 12 })]), [seen]];
  const first = build({ slot: "morning", groups, opinion: [], now: new Date(NOW.getTime() - 10 * 3_600_000) });
  assert.ok(urls(first, "rest").includes(seen.url));
  const report = art(IE, "news", { path: "india/", title: "Cabinet clears Bill" });
  const l = build({ groups: [[seen, report], ...fullDay().groups], previous: [first] });
  const story = section(l, "news").find((s) => s.lead.url === report.url);
  assert.ok(story);
  assert.equal(story.update, undefined);
});

test("a story already given with nothing new is left out entirely", () => {
  const a = art(IE, "news", { path: "india/", hoursAgo: 12 });
  const first = build({ slot: "morning", groups: [[a]], now: new Date(NOW.getTime() - 10 * 3_600_000) });
  const second = build({ groups: [[a]], opinion: [], previous: [first] });
  assert.deepEqual([...urls(second, "sections"), ...urls(second, "rest")], []);
});

test("an Explained piece on a main story is linked there, not listed twice", () => {
  const why = art(IE, "explained", { path: "explained/explained-law/" });
  const big = [art(IE, "news", { path: "india/" }), art(TH, "news"), art(MT, "news"), why];
  const l = build({ groups: [big, ...many(3, () => [art(IE, "explained", { path: "explained/explained-global/" })])] });
  assert.ok(section(l, "news")[0].also.some((a) => a.url === why.url));
  assert.ok(section(l, "explained").every((s) => s.lead.url !== why.url));
});

test("old news is not picked", () => {
  const stale = art(IE, "news", { path: "india/", hoursAgo: 40 });
  const l = build({ groups: [[stale]], opinion: [] });
  assert.deepEqual(urls(l, "sections"), []);
});

test("one paper missing: named, and the list still fills from the others", () => {
  const groups = [
    ...many(6, () => [art(TH, "news")]),
    ...many(5, () => [art(MT, "money", { path: "economy/" })]),
  ];
  const l = build({ groups, opinion: [art(TH, "editorial")] });
  assert.deepEqual(l.missingPapers, [IE]);
  assert.deepEqual(shape(l), [["news", 4], ["money", 4]]);
  assert.ok(section(l, "news").every((s) => s.lead.paper === TH));
});

test("a missing Text & Context piece is replaced by another Hindu opinion", () => {
  const l = build({ slot: "morning", opinion: [art(TH, "editorial"), art(TH, "oped"), art(TH, "editorial"), art(IE, "opinion")] });
  assert.deepEqual(section(l, "opinion").map((s) => s.lead.kind).sort(), ["editorial", "editorial", "oped"]);
});

test("variety never bumps a story that all three papers carried", () => {
  const bank = [art(MT, "money", { path: "companies/" }), art(IE, "money", { path: "business/" }), art(TH, "money", { path: "business/" })];
  const startups = [art(MT, "money", { path: "companies/" }), art(IE, "money", { path: "business/" }), art(TH, "money", { path: "business/" })];
  const others = ["economy/", "market/", "technology/"].map((path) => [art(MT, "money", { path }), art(IE, "money", { path: "business/" })]);
  const money = section(build({ groups: [bank, startups, ...others] }), "money").map((s) => s.lead.url);
  assert.ok(money.includes(bank[0].url) && money.includes(startups[0].url));
});

test("opens a fresh version, not yesterday's, and drops stale copies", () => {
  const stale = art(IE, "news", { path: "india/", hoursAgo: 30 });
  const newer = art(TH, "news", { hoursAgo: 2 });
  const [story] = section(build({ groups: [[stale, newer]] }), "news");
  assert.equal(story.lead.url, newer.url);
  assert.deepEqual(story.also, []);
});

test("a policy story beats a teasing headline", () => {
  const groups = [
    [art(MT, "money", { path: "market/", title: "Beating all odds! Nifty Pharma rallies 38%: Will the gains hold in 2027?", hoursAgo: 1 })],
    [art(MT, "money", { path: "economy/", title: "Govt weighs negative list for creditors to expedite group insolvency", hoursAgo: 9 })],
  ];
  assert.match(section(build({ groups }), "money")[0].lead.title, /insolvency/);
});

const crime = (paper: Paper) => art(paper, "news", { path: "india/", title: "Man held for wife’s murder", hoursAgo: 1 });

test("a single crime case gives way to other news, even when two papers carried it", () => {
  const groups = [[crime(IE), crime(TH)], ...many(4, () => [art(IE, "news", { path: "india/", hoursAgo: 12 })])];
  const l = build({ groups });
  assert.ok(section(l, "news").every((s) => !/murder/.test(s.lead.title)));
  assert.ok(l.rest.some((s) => s.key === "news" && /murder/.test(s.stories[0].lead.title)), "still under everything else");
});

test("a single crime case still fills the list on a thin day", () => {
  const groups = [[crime(IE), crime(TH)], [art(IE, "news", { path: "india/" })]];
  const news = section(build({ groups }), "news");
  assert.equal(news.length, 2);
  assert.match(news[1].lead.title, /murder/);
});

test("a crime case that all three papers carried beats a one-paper story", () => {
  const groups = [[crime(IE), crime(TH), crime(MT)], ...many(4, () => [art(IE, "news", { path: "india/" })])];
  assert.match(section(build({ groups }), "news")[0].lead.title, /murder/);
});

// One headline per topic, in the order the user chose.
const BY_TOPIC = [
  "Lok Sabha passes data protection Bill",
  "Inflation eases to 4% as food prices fall",
  "Russia and Ukraine agree to a truce",
  "Congress and AAP fail to agree on seat sharing",
  "Bus falls into gorge in road accident",
  "Man held for wife’s murder",
];
const express = (title: string, hoursAgo = 2) => art(IE, "news", { path: "india/", title, hoursAgo });

test("one-paper news follows the topic order", () => {
  const l = build({ groups: [...BY_TOPIC].reverse().map((t) => [express(t)]) });
  const order = [...section(l, "news"), ...l.rest.find((s) => s.key === "news")!.stories].map((s) => s.lead.title);
  assert.deepEqual(order, BY_TOPIC);
});

test("an older policy story beats a brand-new accident", () => {
  const groups = [[express(BY_TOPIC[4], 0.1)], [art(TH, "news", { path: "news/national/", title: BY_TOPIC[0], hoursAgo: 14 })]];
  assert.equal(section(build({ groups }), "news")[0].lead.title, BY_TOPIC[0]);
});

/** The same story in the first `papers` papers. */
const carried = (title: string, papers: number, hoursAgo = 1) =>
  [IE, TH, MT].slice(0, papers).map((p) => art(p as Paper, "news", { path: p === IE ? "india/" : "news/national/", title, hoursAgo }));
const first = (groups: Article[][]) => section(build({ groups }), "news")[0].lead.title;

test("a one-paper policy story beats an accident that two papers carried", () => {
  assert.equal(first([[express(BY_TOPIC[0], 14)], carried(BY_TOPIC[4], 2)]), BY_TOPIC[0]);
});

test("a one-paper policy story beats an odd story that two papers carried", () => {
  const odd = "23 juveniles escape Korba observation home, Shawshank Redemption style";
  assert.equal(first([[express(BY_TOPIC[0], 14)], carried(odd, 2)]), BY_TOPIC[0]);
});

test("a disaster that all three papers carried still beats a one-paper policy story", () => {
  assert.equal(first([[express(BY_TOPIC[0], 0.1)], carried(BY_TOPIC[4], 3, 12)]), BY_TOPIC[4]);
});

test("within one topic, more papers still come first", () => {
  assert.equal(first([[express("Lok Sabha passes ports Bill", 0.1)], carried(BY_TOPIC[0], 2, 12)]), BY_TOPIC[0]);
});

test("a single crime case in two papers stays below everything else", () => {
  const groups = [carried(BY_TOPIC[5], 2), [express(BY_TOPIC[4], 14)], [express("Story one", 14)], [express("Story two", 14)], [express("Story three", 14)]];
  const l = build({ groups });
  assert.equal(l.rest.find((s) => s.key === "news")!.stories.at(-1)!.lead.title, BY_TOPIC[5]);
});

// Made-up headlines: the NYT's own must not be kept in a public repo.
const REGIONS = ["europe", "asia", "africa", "americas"];
const world = (over: Partial<Article> & { hoursAgo?: number; region?: string } = {}) => {
  const { region = REGIONS[n % REGIONS.length], ...rest } = over;
  return art(NYT, "world", { path: `${region}/`, ...rest });
};
const MORNING = { slot: "morning" as const };

test("the morning has two NYT world stories, for about six more minutes", () => {
  const l = build({ ...MORNING, world: many(5, world) });
  assert.deepEqual(shape(l), [["news", 3], ["world", 2], ["opinion", 3]]);
  assert.equal(l.minutes, build(MORNING).minutes + 6);
});

test("the evening list has no world section, only world stories under everything else", () => {
  const l = build({ world: many(3, world) });
  assert.deepEqual(shape(l), [["news", 4], ["explained", 2], ["money", 4]]);
  assert.equal(l.rest.find((s) => s.key === "world")!.stories.length, 3);
});

test("world stories follow the NYT's own order, not the clock", () => {
  const third = world({ rank: 102, hoursAgo: 1, region: "asia" }), first = world({ rank: 2, hoursAgo: 9, region: "europe" }), second = world({ rank: 100, hoursAgo: 5, region: "africa" });
  const l = build({ ...MORNING, world: [third, first, second] });
  assert.deepEqual(section(l, "world").map((s) => s.lead.url), [first.url, second.url]);
  assert.deepEqual(l.rest.find((s) => s.key === "world")!.stories.map((s) => s.lead.url), [third.url]);
});

test("the two world stories come from different regions when they can", () => {
  const a = world({ rank: 1, region: "middleeast" }), b = world({ rank: 2, region: "middleeast" }), c = world({ rank: 3, region: "asia" });
  const picks = (w: Article[]) => section(build({ ...MORNING, world: w }), "world").map((s) => s.lead.url);
  assert.deepEqual(picks([a, b, c]), [a.url, c.url]);
  assert.deepEqual(picks([a, b]), [a.url, b.url]);
});

test("a world story that main news already has moves under everything else", () => {
  const indian = art(IE, "news", { path: "world/", title: "Norway ferry sinks off Bergen, 40 rescued" });
  const same = world({ rank: 1, title: "Ferry Sinks Near Bergen, Norway, and 40 Are Rescued" });
  const other = world({ rank: 2, title: "Chile Votes on a New Constitution" });
  const l = build({ ...MORNING, groups: [[indian]], world: [same, other] });
  assert.deepEqual(section(l, "world").map((s) => s.lead.url), [other.url]);
  assert.ok(urls(l, "rest").includes(same.url));
});

test("a world story that an earlier list had is not given again", () => {
  const indian = art(IE, "news", { path: "world/", title: "Norway ferry sinks off Bergen, 40 rescued", hoursAgo: 14 });
  const before = build({ groups: [[indian]], opinion: [] });
  const same = world({ rank: 1, title: "Ferry Sinks Near Bergen, Norway, and 40 Are Rescued" });
  const read = world({ rank: 2, title: "Chile Votes on a New Constitution" });
  const fresh = world({ rank: 3, title: "Kenya Opens Its Longest Railway" });
  const yesterday = build({ ...MORNING, groups: [], opinion: [], world: [read] });
  const l = build({ ...MORNING, world: [same, read, fresh], previous: [before, yesterday] });
  assert.deepEqual(section(l, "world").map((s) => s.lead.url), [fresh.url]);
  assert.ok(!urls(l, "rest").includes(read.url));
});

test("world stories more than a day old are left out", () => {
  const l = build({ ...MORNING, world: [world({ hoursAgo: 25 })] });
  assert.ok(![...l.sections, ...l.rest].some((s) => s.key === "world"));
});

test("the NYT does not change what counts as a big update: the three Indian papers", () => {
  const title = "Dam talks: minister meets farmers";
  const first = art(IE, "news", { path: "india/", hoursAgo: 14, title });
  const before = build({ groups: [[first]], opinion: [], now: new Date(NOW.getTime() - 12 * 3_600_000) });
  const again = [IE, TH, MT].map((p) => art(p as Paper, "news", { path: p === IE ? "india/" : "x/", hoursAgo: 1 }));
  const l = build({ groups: [[first, ...again]], opinion: [], world: [world()], previous: [before] });
  assert.equal(section(l, "news")[0].update, true);
});

test("says the NYT is missing only on the list that should have it", () => {
  assert.deepEqual(build({ ...MORNING, world: [] }).missingPapers, [NYT]);
  assert.deepEqual(build({ ...MORNING, world: [world()] }).missingPapers, []);
  assert.deepEqual(build({ world: [] }).missingPapers, []);
});

test("world stories about India stay under everything else: the Indian papers cover those", () => {
  const home = ["Delhi Chokes Again", "An Indian Village Rebuilds", "Kashmir Reopens Its Passes"].map((title, i) => world({ rank: i, title }));
  const near = world({ rank: 8, title: "Bangladesh Sets a Date for Elections", blurb: "The vote follows talks with India." });
  const l = build({ ...MORNING, world: [...home, near] });
  assert.deepEqual(section(l, "world").map((s) => s.lead.url), [near.url]);
  assert.equal(l.rest.find((s) => s.key === "world")!.stories.length, 3);
});
