import Parser from "rss-parser";
import type { Article, Kind, Paper } from "./types";
import { classify, FEEDS, isJunk, type Feed } from "./sources";

export const KEEP_HOURS = 96;
const BLURB_CHARS = 240;

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? whole;
    const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : whole;
  });
}

/** Plain text: no tags, no (double-)escaped entities, single spaces, "₹43". */
export function cleanText(s: string): string {
  return decodeEntities(decodeEntities(s.replace(/<[^>]*>/g, "")))
    .replace(/\s+/g, " ")
    .replace(/₹ /g, "₹")
    .trim();
}

export function canonicalUrl(raw: string): string {
  const u = new URL(raw);
  return u.origin + u.pathname;
}

type RawItem = { title: string; url: string; publishedAt: string; blurb: string; source: string };

/** The usable items of any RSS feed: a headline, a link and a date. */
async function readItems(xml: string): Promise<RawItem[]> {
  const parser = new Parser<object, { source?: string | { _?: string } }>({ customFields: { item: ["source"] } });
  const { items } = await parser.parseString(xml);
  return items.flatMap((it) => {
    const title = cleanText(it.title ?? "");
    const published = new Date(it.isoDate ?? it.pubDate ?? "");
    if (!title || !it.link || isNaN(published.getTime())) return [];
    let url: string;
    try {
      url = canonicalUrl(it.link.trim());
    } catch {
      return [];
    }
    const blurb = cleanText(it.contentSnippet ?? it.content ?? "").slice(0, BLURB_CHARS);
    const source = typeof it.source === "string" ? it.source : (it.source?._ ?? "");
    return [{ url, title, blurb, source, publishedAt: published.toISOString() }];
  });
}

export async function parseFeed(xml: string, feed: Feed): Promise<Article[]> {
  const articles = (await readItems(xml)).flatMap(({ url, title, blurb, publishedAt }): Article[] => {
    if (isJunk(title)) return [];
    const byUrl = classify(url);
    const labelled = byUrl === "news" && /\|\s*explained$/i.test(title) ? "explained" : byUrl;
    const kind = feed.kind ?? labelled;
    return kind ? [{ url, title, blurb, paper: feed.paper, kind, publishedAt }] : [];
  });
  const { rankFrom } = feed;
  return rankFrom === undefined ? articles : articles.map((a, i) => ({ ...a, rank: rankFrom + i }));
}

/** Google News adds " - Publisher" to headlines, and its blurbs only repeat them. */
async function parseBackup(xml: string, paper: Paper, kind: Kind): Promise<Article[]> {
  const suffix = ` - ${paper}`;
  return (await readItems(xml)).flatMap(({ url, title: raw, source, publishedAt }) => {
    if (source !== paper || !raw.endsWith(suffix)) return [];
    const title = raw.slice(0, -suffix.length).trim();
    return title && !isJunk(title) ? [{ url, title, blurb: "", paper, kind, publishedAt }] : [];
  });
}

function googleNewsUrl(query: string): string {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
}

/** Newer copy wins, one per link, dropping anything past the keep window. */
export function mergeArticles(old: Article[], fresh: Article[], now: Date): Article[] {
  const cutoff = now.getTime() - KEEP_HOURS * 3_600_000;
  const byUrl = new Map<string, Article>();
  for (const a of [...old, ...fresh]) {
    if (Date.parse(a.publishedAt) < cutoff) continue;
    const kind = byUrl.get(a.url)?.kind === "textcontext" ? "textcontext" : a.kind;
    byUrl.set(a.url, { ...a, kind });
  }
  return [...byUrl.values()];
}

export type Collected = {
  articles: Article[];
  /** Read through Google News because the paper refused. */
  viaBackup: string[];
  /** Nothing worked. */
  failedFeeds: string[];
};

/** Reads every feed. A broken feed is reported, never fatal. */
export async function collect(
  fetchText: (url: string) => Promise<string>,
  feeds: Feed[] = FEEDS,
  now: Date = new Date(),
): Promise<Collected> {
  const attempt = async (id: string, read: () => Promise<Article[]>) => {
    try {
      return await read();
    } catch (err) {
      console.warn(`[grouper] ${id} failed: ${err instanceof Error ? err.message : err}`);
      return null;
    }
  };
  const results = await Promise.all(
    feeds.map(async ({ backup, ...feed }) => {
      const own = await attempt(feed.id, async () => parseFeed(await fetchText(feed.url), feed));
      if (own || !backup) return { id: feed.id, articles: own, viaBackup: false };
      const articles = await attempt(`${feed.id} backup`, async () =>
        parseBackup(await fetchText(googleNewsUrl(backup.query)), feed.paper, backup.kind),
      );
      return { id: feed.id, articles, viaBackup: articles !== null };
    }),
  );
  return {
    articles: mergeArticles([], results.flatMap((r) => r.articles ?? []), now),
    viaBackup: results.filter((r) => r.viaBackup).map((r) => r.id),
    failedFeeds: results.filter((r) => !r.articles).map((r) => r.id),
  };
}

export async function fetchFeedText(url: string): Promise<string> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(20_000),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; personal RSS reader)",
      Accept: "application/rss+xml, application/xml, text/xml, */*",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}
