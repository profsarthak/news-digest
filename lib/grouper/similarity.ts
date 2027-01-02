import type { Article } from "./types";

// Words too common in Indian news headlines to say two stories are the same.
const FILLER = new Set(
  `a about after all amid an and are as at be been bill by can centre check chief could court crore
  day days explained explainer first for from government govt had has have he her here high his how
  in india indian into is it its know may mint minister more new no not of off on or out over rs row
  s said say says she state than that the their they this three to two u union up was what who why
  will with year years you your 2026 2027`.split(/\s+/),
);

const stem = (w: string) => w.replace(/ies$/, "y").replace(/(ing|ed|es|s|ly)$/, "");

/** The distinct telling words of a headline: names, numbers, topics. */
export function keywords(text: string): string[] {
  const words =
    text
      .normalize("NFKD")
      .replace(/[’']s\b/g, "")
      .toLowerCase()
      .replace(/(\d),(?=\d)/g, "$1")
      .match(/[a-z]+|\d+(?:\.\d+)?/g) ?? [];
  return [...new Set(words.filter((w) => w.length > 1 && !FILLER.has(w)).map(stem))].sort();
}

type WordIndex = { weights: Map<string, number>[]; count: Map<string, number> };

// Rarer words weigh more (TF-IDF), scaled so every headline has length 1.
function indexWords(texts: string[]): WordIndex {
  const docs = texts.map(keywords);
  const count = new Map<string, number>();
  for (const w of docs.flat()) count.set(w, (count.get(w) ?? 0) + 1);
  const weights = docs.map((words) => {
    // +1 keeps a word that appears in every headline from weighing nothing.
    const m = new Map(words.map((w) => [w, Math.log((docs.length + 1) / count.get(w)!)]));
    const len = Math.hypot(...m.values()) || 1;
    for (const [w, v] of m) m.set(w, v / len);
    return m;
  });
  return { weights, count };
}

function wordOverlap(a: Map<string, number>, b: Map<string, number>): number {
  let s = 0;
  for (const [w, v] of a) s += v * (b.get(w) ?? 0);
  return s;
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Headline plus blurb. The Indian Express feeds have no blurbs. */
export function fullText(a: Article): string {
  return a.blurb ? `${a.title}. ${a.blurb.slice(0, 200)}` : a.title;
}

const MEANING = 0.65;
const WORDS = 0.35;
/** Taken off when two stories share no telling word at all. */
const NO_SHARED_NAME = 0.15;
const MANY_SHARED_NAMES = 0.05;
/** A word is telling when it is in at most this share of the headlines. */
const RARE_SHARE = 0.027;

/**
 * How alike each pair of articles is, 0 to 1. `titles` and `texts` are unit
 * vectors for the headline alone and the headline with blurb; the better of
 * the two counts, because one paper sends no blurbs.
 */
export function similarityMatrix(
  articles: Article[],
  titles: number[][],
  texts: number[][],
): Float64Array[] {
  const n = articles.length;
  const byTitle = indexWords(articles.map((a) => a.title));
  const byText = indexWords(articles.map(fullText));
  const rareLimit = Math.max(8, n * RARE_SHARE);
  const sim = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    sim[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const meaning = Math.max(dot(titles[i], titles[j]), dot(texts[i], texts[j]));
      const words = Math.max(
        wordOverlap(byTitle.weights[i], byTitle.weights[j]),
        wordOverlap(byText.weights[i], byText.weights[j]),
      );
      let shared = 0;
      for (const w of byText.weights[i].keys())
        if (byText.weights[j].has(w) && byText.count.get(w)! <= rareLimit) shared++;
      let s = MEANING * meaning + WORDS * words;
      if (shared === 0) s -= NO_SHARED_NAME;
      else if (shared >= 3) s += MANY_SHARED_NAMES;
      sim[i][j] = sim[j][i] = s;
    }
  }
  return sim;
}

/**
 * From this score up, shared words alone say two articles tell the same story.
 * On 2 Jan 2027 every pair above it was right; the first wrong one scored 0.10.
 */
const SAME_WORDS_AT = 0.11;

/**
 * The pieces that tell a story already in `covered`, by shared words only. For
 * papers whose terms keep their articles out of AI models. `others` are not
 * compared: they only show which words are rare.
 */
export function repeatsByWords(pieces: Article[], covered: Article[], others: Article[]): Set<Article> {
  const counted = new Set(covered.map((a) => a.url));
  const all = [...pieces, ...covered, ...others.filter((a) => !counted.has(a.url))];
  const noMeaning = all.map(() => []);
  const sim = similarityMatrix(all, noMeaning, noMeaning);
  return new Set(
    pieces.filter((_, i) => covered.some((_, j) => sim[i][pieces.length + j] >= SAME_WORDS_AT)),
  );
}
