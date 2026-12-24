// Scores grouping against headlines that were grouped by hand.
import { readFileSync } from "node:fs";
import type { Article } from "../../lib/grouper/types";
import { isJunk } from "../../lib/grouper/sources";

export type AnswerKey = {
  articles: Omit<Article, "kind">[];
  /** Must be one group. */
  same: number[][];
  /** Same running story: joining or not joining are both fine. */
  related: number[][];
};

export type Score = {
  /** Share of true matches found (0-1). */
  found: number;
  /** Share of joined pairs that belong together (0-1). */
  correct: number;
  crossPaperFound: number;
  wrong: [Article, Article][];
  missed: Article[][];
};

export function loadKey(file: string): { key: AnswerKey; articles: Article[] } {
  const key = JSON.parse(readFileSync(file, "utf8")) as AnswerKey;
  const articles = key.articles
    .map((a) => ({ ...a, kind: "news" as const }))
    .filter((a) => !isJunk(a.title));
  return { key, articles };
}

const pairs = <T>(g: T[]) => g.flatMap((a, i) => g.slice(i + 1).map((b) => [a, b] as [T, T]));

export function score(key: AnswerKey, articles: Article[], groups: Article[][]): Score {
  const kept = new Set(articles.map((a) => a.url));
  const urls = (g: number[]) => g.map((i) => key.articles[i].url).filter((u) => kept.has(u));
  const id = (a: string, b: string) => [a, b].sort().join(" ");
  const must = new Set(key.same.flatMap((g) => pairs(urls(g)).map(([a, b]) => id(a, b))));
  const fine = new Set([...must, ...key.related.flatMap((g) => pairs(urls(g)).map(([a, b]) => id(a, b)))]);
  const paper = new Map(articles.map((a) => [a.url, a.paper]));
  const crosses = (p: string) => new Set(p.split(" ").map((u) => paper.get(u))).size === 2;

  const made = groups.flatMap((g) => pairs(g));
  const madeIds = new Set(made.map(([a, b]) => id(a.url, b.url)));
  const wrong = made.filter(([a, b]) => !fine.has(id(a.url, b.url)));
  const cross = [...must].filter(crosses);
  const groupOf = new Map(groups.flatMap((g, i) => g.map((a) => [a.url, i] as const)));
  const byUrl = new Map(articles.map((a) => [a.url, a]));
  return {
    found: [...must].filter((p) => madeIds.has(p)).length / must.size,
    correct: made.length ? 1 - wrong.length / made.length : 1,
    crossPaperFound: cross.filter((p) => madeIds.has(p)).length / cross.length,
    wrong,
    missed: key.same
      .map(urls)
      .filter((g) => new Set(g.map((u) => groupOf.get(u))).size > 1)
      .map((g) => g.map((u) => byUrl.get(u)!)),
  };
}
