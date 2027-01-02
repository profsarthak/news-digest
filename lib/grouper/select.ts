import { articleKey } from "./identity";
import { repeatsByWords } from "./similarity";
import { isRegional } from "./sources";
import { newsTopic, TOPIC_POINTS } from "./topics";
import {
  PAPERS,
  type Article,
  type Kind,
  type Paper,
  type ReadingList,
  type Section,
  type SectionKey,
  type Slot,
  type Story,
} from "./types";

/** What each slot is for. Change the numbers here to change the reading time. */
const PLAN: Record<Slot, Partial<Record<SectionKey, number>>> = {
  morning: { news: 3, world: 2, opinion: 3 },
  evening: { news: 4, explained: 2, money: 4 },
};

// The feeds do not say how long a piece is, so these are rough guesses.
const MINUTES: Record<Kind, number> = {
  news: 3, world: 3, money: 3, editorial: 3, explained: 5, oped: 5, opinion: 5, textcontext: 6,
};

const HOUR = 3_600_000;
/** Lists are ~12 hours apart; the extra covers late runs. */
const NEWS_HOURS = 15;
/** Slower pieces stay worth reading for longer. */
const EXPLAINED_HOURS = 36;
const OPINION_HOURS = 48;
/** The World section comes once a day. */
const WORLD_HOURS = 24;
/** Text & Context publishes only a piece or so a day. */
const TEXT_CONTEXT_HOURS = 96;

const LEAD_ORDER: Record<"news" | "money", Paper[]> = {
  news: ["The Indian Express", "The Hindu", "Mint"],
  money: ["Mint", "The Indian Express", "The Hindu"],
};

const time = (a: Article) => Date.parse(a.publishedAt);
const newestFirst = (a: Article, b: Article) => time(b) - time(a);
const path = (a: Article) => new URL(a.url).pathname;

type Group = {
  articles: Article[];
  topic: "news" | "money" | "explained";
  score: number;
  story: Story;
  /** The stories in earlier lists that this one carries on from. */
  earlier: Story[];
};

/** News or money, by majority. Explained pieces on their own are neither. */
function topicOf(articles: Article[]): Group["topic"] {
  const news = articles.filter((a) => a.kind === "news").length;
  const money = articles.filter((a) => a.kind === "money").length;
  if (news + money === 0) return "explained";
  return money > news ? "money" : "news";
}

function toStory(articles: Article[], topic: Group["topic"]): Story {
  const sorted = [...articles].sort(newestFirst);
  let lead = sorted[0];
  if (topic !== "explained") {
    const reports = sorted.filter((a) => a.kind !== "explained");
    for (const paper of LEAD_ORDER[topic]) {
      const match = reports.find((a) => a.paper === paper);
      if (match) {
        lead = match;
        break;
      }
    }
  }
  return { lead, also: sorted.filter((a) => a !== lead) };
}

const SOFT_NEWS = /consumer|refund|ordered to pay|wins rs|viral|salary|meet the|who is /i;
const BIG_PICTURE =
  /sensex|nifty|rupee|crude|\b(rbi|sebi|gst|gdp|fdi|msmes?|govt|centre|cabinet|parliament|budget|tariffs?|exports?|imports?|insolvency)\b|inflation|trade (deal|pact|truce)/i;
/** Mint's teasers: "Beating all odds! ... Should you worry?" */
const TEASER = /[?!]|here's|what (we|to) know|explained$/i;
const GADGETS = /phone|laptop|soundbar|earbuds|leak|unveil|battery life|color ?os/i;

/** Importance without a paid model: who covered it, how much, and how fresh. */
function scoreOf(articles: Article[], topic: Group["topic"], now: number): number {
  const papers = new Set(articles.map((a) => a.paper)).size;
  const newest = Math.max(...articles.map(time));
  let s = 2 * (papers - 1) + 0.5 * Math.log2(articles.length);
  s += 0.5 * Math.max(0, 1 - (now - newest) / (NEWS_HOURS * HOUR));
  if (articles.every((a) => SOFT_NEWS.test(a.title))) s -= 1;
  if (topic === "news") {
    if (articles.some((a) => a.paper === "The Indian Express")) s += 1;
    if (articles.some((a) => a.paper === "The Hindu" && !isRegional(a.url))) s += 0.5;
    if (articles.every((a) => isRegional(a.url) || path(a).includes("/legal-news/"))) s -= 1;
    s += TOPIC_POINTS[newsTopic(articles)];
  }
  if (topic === "money") {
    if (articles.some((a) => BIG_PICTURE.test(a.title))) s += 0.75;
    if (articles.every((a) => TEASER.test(a.title))) s -= 1;
    if (articles.every((a) => GADGETS.test(a.title))) s -= 1.5;
  }
  if (topic === "explained" && articles.every((a) => /explained-(culture|sports)/.test(path(a)))) s -= 1;
  return s;
}

/**
 * An update big enough for main news again: all three papers have reported on
 * the story since the reader last got it. Explained pieces are not reports.
 */
function isBigUpdate(unseen: Article[], lastGiven: number): boolean {
  const reports = unseen.filter((a) => a.kind !== "explained" && time(a) > lastGiven);
  return new Set(reports.map((a) => a.paper)).size === PAPERS.length;
}

/** Mint's corners, so four money stories are not four company results. */
function corner(a: Article): string {
  const top = path(a).split("/")[1];
  if (top === "industry" || top === "money") return "companies";
  return top === "news" || top === "politics" ? "economy" : top;
}

/** Best first, but each earlier pick from the same bucket costs a point. */
function pickVaried(groups: Group[], count: number, bucket: (g: Group) => string): Group[] {
  const left = [...groups];
  const picks: Group[] = [];
  while (picks.length < count && left.length) {
    const worth = (g: Group) => g.score - picks.filter((p) => bucket(p) === bucket(g)).length;
    const best = left.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    picks.push(best);
    left.splice(left.indexOf(best), 1);
  }
  return picks.sort((a, b) => b.score - a.score);
}

function pickOpinion(pieces: Article[], count: number): Article[] {
  const hindu = pieces.filter((a) => a.paper === "The Hindu");
  const picks: Article[] = [];
  for (const kind of ["editorial", "oped", "textcontext"] as const) {
    const ofKind = hindu.filter((a) => a.kind === kind);
    // The lead article is the op-ed the paper itself puts first.
    const best = ofKind.find((a) => path(a).startsWith("/opinion/lead/")) ?? ofKind[0];
    if (best && picks.length < count) picks.push(best);
  }
  for (const a of hindu) if (picks.length < count && !picks.includes(a)) picks.push(a);
  return picks;
}

/** The Indian papers cover these better, so they do not take a world slot. */
const ABOUT_INDIA = /\bIndian?s?\b|\bKashmir|\bModi\b|\bDelhi\b|\bMumbai\b/;

/** The paper's own order, but from two parts of the world when it can. */
function pickWorld(pieces: Article[], count: number): Article[] {
  const region = (a: Article) => path(a).split("/")[5];
  const left = [...pieces];
  const picks: Article[] = [];
  while (picks.length < count && left.length) {
    const next = left.find((a) => !picks.some((p) => region(p) === region(a))) ?? left[0];
    picks.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return picks;
}

export type BuildInput = {
  /** News, money and explained articles, already grouped by story. */
  groups: Article[][];
  /** Editorials, op-eds, Text & Context and other opinion. Never grouped. */
  opinion: Article[];
  /** The NYT's world reports. Never grouped, and never shown to the model. */
  world?: Article[];
  /** Earlier lists, so no article is given twice. */
  previous: ReadingList[];
  date: string;
  slot: Slot;
  now: Date;
};

export function buildList({ groups, opinion, world = [], previous, date, slot, now }: BuildInput): ReadingList {
  const t = now.getTime();
  const within = (a: Article, hours: number) => t - time(a) <= hours * HOUR;
  const isFresh = (a: Article) => within(a, a.kind === "explained" ? EXPLAINED_HOURS : NEWS_HOURS);
  /** The story each article was given in, and when, by link and by headline. */
  const given = new Map<string, { story: Story; at: number }>();
  for (const l of [...previous].sort((a, b) => Date.parse(a.builtAt) - Date.parse(b.builtAt)))
    for (const story of l.sections.flatMap((s) => s.stories))
      for (const a of [story.lead, ...story.also])
        for (const id of [a.url, articleKey(a)]) given.set(id, { story, at: Date.parse(l.builtAt) });
  const givenIn = (a: Article) => given.get(a.url) ?? given.get(articleKey(a));
  /**
   * Later reports on a given story, as earlier lists marked them. They lead back
   * to it once the report the reader had is too old to be in the groups.
   */
  const followUps = new Set(
    previous
      .flatMap((l) => [...l.sections, ...l.rest])
      .flatMap((s) => s.stories)
      .filter((s) => s.update)
      .flatMap((s) => [s.lead, ...s.also])
      .flatMap((a) => [a.url, articleKey(a)]),
  );
  const isFollowUp = (a: Article) => followUps.has(a.url) || followUps.has(articleKey(a));

  const candidates: Group[] = [];
  const updates: Story[] = [];
  for (const group of groups) {
    const articles = group.filter((a) => isFresh(a) && !givenIn(a));
    if (articles.length === 0) continue;
    const topic = topicOf(articles);
    const story = toStory(articles, topic);
    const before = group.flatMap((a) => givenIn(a) ?? []);
    if (before.length) {
      story.update = true;
      if (topic !== "news" || !isBigUpdate(articles, Math.max(...before.map((x) => x.at)))) {
        updates.push(story);
        continue;
      }
    } else if (group.some(isFollowUp)) {
      story.update = true; // Marked, but it competes like any other story.
    }
    candidates.push({ articles, topic, score: scoreOf(articles, topic, t), story, earlier: before.map((x) => x.story) });
  }
  candidates.sort((a, b) => b.score - a.score || newestFirst(a.story.lead, b.story.lead));

  // The grouping can split a running story in two. Only its best half comes back.
  const returned = new Set<Story>();
  const fresh = candidates.filter((g) => {
    if (g.earlier.some((s) => returned.has(s))) {
      updates.push(g.story);
      return false;
    }
    g.earlier.forEach((s) => returned.add(s));
    return true;
  });

  const pieces = opinion
    .filter((a) => !givenIn(a) && within(a, a.kind === "textcontext" ? TEXT_CONTEXT_HOURS : OPINION_HOURS))
    .sort(newestFirst);

  const abroad = world
    .filter((a) => !givenIn(a) && within(a, WORLD_HOURS))
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || newestFirst(a, b));

  const ofTopic = (topic: Group["topic"]) => fresh.filter((g) => g.topic === topic);
  const pickers: Partial<Record<SectionKey, (count: number) => Story[]>> = {
    news: (count) => ofTopic("news").slice(0, count).map((g) => g.story),
    explained: (count) =>
      pickVaried(
        ofTopic("explained").filter((g) => g.story.lead.paper === "The Indian Express"),
        count,
        (g) => path(g.story.lead).split("/")[3],
      ).map((g) => g.story),
    money: (count) =>
      pickVaried(
        ofTopic("money").filter((g) => g.story.lead.paper === "Mint"),
        count,
        (g) => corner(g.story.lead),
      ).map((g) => g.story),
    world: (count) => {
      const today = pickers.news!(PLAN[slot].news!);
      const earlier = previous.flatMap((l) => l.sections).filter((s) => s.key !== "opinion");
      const covered = [...today, ...earlier.flatMap((s) => s.stories)].flatMap((s) => [s.lead, ...s.also]);
      const repeats = repeatsByWords(abroad, covered, groups.flat());
      return pickWorld(abroad.filter((a) => !repeats.has(a) && !ABOUT_INDIA.test(a.title)), count).map((lead) => ({ lead, also: [] }));
    },
    opinion: (count) => pickOpinion(pieces, count).map((lead) => ({ lead, also: [] })),
  };

  const sections: Section[] = Object.entries(PLAN[slot])
    .map(([key, count]) => ({ key: key as SectionKey, stories: pickers[key as SectionKey]!(count) }))
    .filter((s) => s.stories.length > 0);

  const picked = new Set(sections.flatMap((s) => s.stories.map((x) => x.lead.url)));
  const left = (stories: Story[]) => stories.filter((s) => !picked.has(s.lead.url));
  const leftNews = left(ofTopic("news").map((g) => g.story));
  const rest: Section[] = [
    { key: "updates" as const, stories: [...leftNews.filter((s) => s.update), ...updates] },
    { key: "news" as const, stories: leftNews.filter((s) => !s.update) },
    { key: "world" as const, stories: left(abroad.map((lead) => ({ lead, also: [] }))) },
    { key: "explained" as const, stories: left(ofTopic("explained").map((g) => g.story)) },
    { key: "money" as const, stories: left(ofTopic("money").map((g) => g.story)) },
    { key: "opinion" as const, stories: left(pieces.map((lead) => ({ lead, also: [] }))) },
  ].filter((s) => s.stories.length > 0);

  const expected: Paper[] = PLAN[slot].world ? [...PAPERS, "The New York Times"] : PAPERS;
  const recent = [...groups.flat(), ...opinion, ...world].filter((a) => within(a, OPINION_HOURS));
  return {
    date,
    slot,
    builtAt: now.toISOString(),
    minutes: sections.flatMap((s) => s.stories).reduce((sum, s) => sum + MINUTES[s.lead.kind], 0),
    sections,
    rest,
    missingPapers: expected.filter((p) => !recent.some((a) => a.paper === p)),
  };
}
