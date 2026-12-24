import type { Article } from "./types";

/**
 * The same article can arrive by two routes with two links: the paper's own
 * feed, or Google News. Paper plus headline tells they are one.
 */
export function articleKey(a: Article): string {
  return `${a.paper}|${a.title.trim().toLowerCase()}`;
}

const isViaGoogle = (a: Article) => a.url.startsWith("https://news.google.com/");

/** One copy of each article, preferring the paper's own link. */
export function dropDoubles(articles: Article[]): Article[] {
  const best = new Map<string, Article>();
  for (const a of articles) {
    const known = best.get(articleKey(a));
    if (!known || (isViaGoogle(known) && !isViaGoogle(a))) best.set(articleKey(a), a);
  }
  return [...best.values()];
}
