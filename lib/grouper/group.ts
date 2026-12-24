import type { Article } from "./types";
import { fullText, similarityMatrix } from "./similarity";

export type Embed = (texts: string[]) => Promise<number[][]>;

/**
 * How alike two groups must be to join. Set on the cautious side: seeing a
 * story twice is better than hiding one inside the wrong group. Tuned on
 * tests/fixtures/2026-12-24.json; check changes with npm run test:quality.
 */
export const JOIN_AT = 0.43;

/**
 * Joins the two most alike groups until no pair is alike enough. Likeness is
 * halfway between the groups' average link and their best link: the average
 * stops A~B~C chains from swallowing the day, the best link lets a differently
 * angled piece still find its story.
 */
export function cluster(similarity: Float64Array[], joinAt: number): number[][] {
  const average = similarity.map((r) => Float64Array.from(r));
  const closest = similarity.map((r) => Float64Array.from(r));
  const groups = similarity.map((_, i) => [i]);
  let alive = [...groups.keys()];
  for (;;) {
    let best = joinAt;
    let a = -1;
    let b = -1;
    for (let p = 0; p < alive.length; p++)
      for (let q = p + 1; q < alive.length; q++) {
        const [i, j] = [alive[p], alive[q]];
        const alike = (average[i][j] + closest[i][j]) / 2;
        if (alike >= best) [best, a, b] = [alike, i, j];
      }
    if (a < 0) return alive.map((i) => groups[i]);
    const [na, nb] = [groups[a].length, groups[b].length];
    for (const k of alive)
      if (k !== a && k !== b) {
        average[a][k] = average[k][a] = (average[a][k] * na + average[b][k] * nb) / (na + nb);
        closest[a][k] = closest[k][a] = Math.max(closest[a][k], closest[b][k]);
      }
    groups[a].push(...groups[b]);
    alive = alive.filter((k) => k !== b);
  }
}

/** Puts articles about the same story together. Every article comes back once. */
export async function groupArticles(
  articles: Article[],
  embed: Embed,
  joinAt = JOIN_AT,
): Promise<Article[][]> {
  if (articles.length === 0) return [];
  const titles = await embed(articles.map((a) => a.title));
  const texts = await embed(articles.map(fullText));
  return cluster(similarityMatrix(articles, titles, texts), joinAt).map((g) =>
    g.map((i) => articles[i]),
  );
}
