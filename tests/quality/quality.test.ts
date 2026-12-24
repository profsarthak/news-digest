// Runs the real local model on real headlines. Slower than the unit tests, and
// downloads the 23 MB model the first time: npm run test:quality
import { test } from "node:test";
import assert from "node:assert/strict";
import { embed } from "../../lib/grouper/embed";
import { groupArticles } from "../../lib/grouper/group";
import { loadKey, score } from "./score";

async function check(file: string, minFound: number, minCorrect: number) {
  const { key, articles } = loadKey(file);
  const s = score(key, articles, await groupArticles(articles, embed));
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  console.log(`${file}: found ${pct(s.found)}, across papers ${pct(s.crossPaperFound)}, correct ${pct(s.correct)}, wrong pairs ${s.wrong.length}`);
  for (const [a, b] of s.wrong) console.log(`  wrong: ${a.title}  <>  ${b.title}`);
  for (const g of s.missed) console.log(`  split: ${g.map((a) => a.title).join("  ||  ")}`);
  assert.ok(s.found >= minFound, `found only ${pct(s.found)}`);
  assert.ok(s.correct >= minCorrect, `only ${pct(s.correct)} of joins correct`);
}

test("24 Dec 2026, the day it was tuned on", () => check("tests/fixtures/2026-12-24.json", 0.8, 0.9));
test("23 Dec 2026, held out from tuning", () => check("tests/fixtures/2026-12-23-held-out.json", 0.8, 0.85));
