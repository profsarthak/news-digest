import type { Kind, Paper } from "./types";

export type Feed = {
  id: string;
  paper: Paper;
  url: string;
  /** Set when the whole feed is one kind, whatever its article URLs say. */
  kind?: Kind;
  /**
   * A Google News search to use when the paper refuses this feed. Its links
   * hide the article's address, so the kind has to be given.
   */
  backup?: { query: string; kind: Kind };
  /** Set to keep the feed's own order: its first story gets this rank. */
  rankFrom?: number;
};

const IE = "https://indianexpress.com";
const TH = "https://www.thehindu.com";
const MINT = "https://www.livemint.com/rss";
const NYT = "https://rss.nytimes.com/services/xml/rss/nyt";

// Public RSS feeds only: headline, blurb and link. Checked on 24 Dec 2026.
// The Hindu's national feed holds only ~2.5 hours of stories, which is why the
// job collects through the day, not just when a list is due.
//
// The Indian Express answers 403 to GitHub's servers, so its feeds carry a
// Google News backup: a public feed too, with headlines and links only.
export const FEEDS: Feed[] = [
  { id: "ie-all", paper: "The Indian Express", url: `${IE}/feed/`,
    backup: { query: "site:indianexpress.com/article/political-pulse when:1d", kind: "news" } },
  { id: "ie-india", paper: "The Indian Express", url: `${IE}/section/india/feed/`,
    backup: { query: "site:indianexpress.com/article/india when:1d", kind: "news" } },
  { id: "ie-world", paper: "The Indian Express", url: `${IE}/section/world/feed/`,
    backup: { query: "site:indianexpress.com/article/world when:1d", kind: "news" } },
  { id: "ie-business", paper: "The Indian Express", url: `${IE}/section/business/feed/`,
    backup: { query: "site:indianexpress.com/article/business OR site:indianexpress.com/article/technology when:1d", kind: "money" } },
  { id: "ie-explained", paper: "The Indian Express", url: `${IE}/section/explained/feed/`,
    backup: { query: "site:indianexpress.com/article/explained -site:indianexpress.com/article/explained/explained-culture -site:indianexpress.com/article/explained/explained-sports when:2d", kind: "explained" } },
  { id: "ie-opinion", paper: "The Indian Express", url: `${IE}/section/opinion/feed/`,
    backup: { query: "site:indianexpress.com/article/opinion when:2d", kind: "opinion" } },
  { id: "th-national", paper: "The Hindu", url: `${TH}/news/national/feeder/default.rss` },
  { id: "th-international", paper: "The Hindu", url: `${TH}/news/international/feeder/default.rss` },
  { id: "th-business", paper: "The Hindu", url: `${TH}/business/feeder/default.rss` },
  { id: "th-economy", paper: "The Hindu", url: `${TH}/business/Economy/feeder/default.rss` },
  { id: "th-editorial", paper: "The Hindu", url: `${TH}/opinion/editorial/feeder/default.rss` },
  { id: "th-lead", paper: "The Hindu", url: `${TH}/opinion/lead/feeder/default.rss` },
  { id: "th-op-ed", paper: "The Hindu", url: `${TH}/opinion/op-ed/feeder/default.rss` },
  { id: "th-text-context", paper: "The Hindu", url: `${TH}/topic/text-and-context/feeder/default.rss`, kind: "textcontext" },
  { id: "mint-news", paper: "Mint", url: `${MINT}/news` },
  { id: "mint-economy", paper: "Mint", url: `${MINT}/economy` },
  { id: "mint-markets", paper: "Mint", url: `${MINT}/markets` },
  { id: "mint-companies", paper: "Mint", url: `${MINT}/companies` },
  { id: "mint-industry", paper: "Mint", url: `${MINT}/industry` },
  { id: "mint-technology", paper: "Mint", url: `${MINT}/technology` },
  { id: "mint-politics", paper: "Mint", url: `${MINT}/politics` },
  { id: "mint-opinion", paper: "Mint", url: `${MINT}/opinion` },
  // World reports only, in the NYT's own order: its home page first, then its
  // World page. Home comes last here because the later copy of a story wins.
  { id: "nyt-world", paper: "The New York Times", url: `${NYT}/World.xml`, rankFrom: 100 },
  { id: "nyt-home", paper: "The New York Times", url: `${NYT}/HomePage.xml`, rankFrom: 0 },
];

// First match wins. A URL that matches nothing is dropped, so sport, lifestyle,
// city pages, videos and exam pages never get in.
const SECTIONS: Record<string, [RegExp, Kind][]> = {
  "indianexpress.com": [
    [/^\/article\/explained\//, "explained"],
    [/^\/article\/opinion\//, "opinion"],
    [/^\/article\/(business|technology)\//, "money"],
    [/^\/article\/(india|world|political-pulse|legal-news|research|express-exclusive|express-investigations?)\//, "news"],
  ],
  "www.thehindu.com": [
    [/^\/opinion\/editorial\//, "editorial"],
    [/^\/opinion\/(lead|op-ed)\//, "oped"],
    [/^\/opinion\/(columns|interview)\//, "opinion"],
    [/^\/(business|sci-tech\/technology)\//, "money"],
    [/^\/news\/(national|international)\//, "news"],
  ],
  "www.livemint.com": [
    [/^\/opinion\//, "opinion"],
    [/^\/(economy|market|companies|industry|technology|money)\//, "money"],
    [/^\/(news|politics)\//, "news"],
  ],
  // Live blogs and videos start with /live/ and /video/ instead of a date.
  "www.nytimes.com": [[/^\/\d{4}\/\d\d\/\d\d\/world\//, "world"]],
};

export function classify(url: string): Kind | null {
  const { hostname, pathname } = new URL(url);
  return SECTIONS[hostname]?.find(([re]) => re.test(pathname))?.[1] ?? null;
}

// Headlines that are never worth a slot: stock tips, payout notices, live
// blogs, exam admin and consumer listicles.
const JUNK = new RegExp(
  [
    "\\bdividend\\b", "multibagger", "penny stock", "stock split", "bonus issue",
    "(small|mid|large)cap stock", "share price", "target price", "price target",
    "\\btarget, (sl|stop)\\b", "stop[- ]?loss",
    "stocks? to (buy|watch)", "buy or sell", "should you buy", "do you own", "record date",
    "\\bstock under\\b", "shares? (surges?|zooms?|jumps?|crash(es)?|rall(y|ies)|up \\d)",
    "trade holiday", "stock market holiday", "live updates", "news updates", "live blog",
    "admit card", "answer key", "result (out|declared)", "horoscope", "lottery result",
    "check (location|price|route|routes|timings)", "gold (price|rate) today",
  ].join("|"),
  "i",
);

export function isJunk(title: string): boolean {
  return JUNK.test(title);
}

/** State and city coverage: real news, but rarely the day's main news. */
export function isRegional(url: string): boolean {
  return /thehindu\.com\/news\/national\/[a-z-]+\/[^/]+\//.test(url);
}
