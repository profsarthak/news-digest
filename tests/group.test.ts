import { test } from "node:test";
import assert from "node:assert/strict";
import { cluster, groupArticles } from "../lib/grouper/group";
import { keywords, similarityMatrix } from "../lib/grouper/similarity";
import type { Article } from "../lib/grouper/types";

const art = (title: string, blurb = ""): Article => ({
  url: `https://x/${title}`,
  title,
  blurb,
  paper: "Mint",
  kind: "news",
  publishedAt: "2026-12-24T10:00:00.000Z",
});

test("keywords ignore filler, plurals, possessives and number commas", () => {
  assert.deepEqual(
    keywords("The Cabinet’s 11,220 crore projects"),
    keywords("Cabinet project 11220"),
  );
});

test("does not chain strangers together through a story in the middle", () => {
  // a~b and b~c are close, a~c is not: joining all three would be a chain.
  const sim = [
    [1, 0.9, 0.0],
    [0.9, 1, 0.5],
    [0.0, 0.5, 1],
  ].map((r) => Float64Array.from(r));
  assert.deepEqual(cluster(sim, 0.4).map((g) => g.sort()).sort(), [[0, 1], [2]]);
});

test("nothing is lost or duplicated by clustering", () => {
  const n = 12;
  const sim = Array.from({ length: n }, (_, i) =>
    Float64Array.from({ length: n }, (_, j) => (i === j ? 1 : ((i * 7 + j * 7) % 10) / 10)),
  );
  assert.deepEqual(cluster(sim, 0.5).flat().sort((a, b) => a - b), [...Array(n).keys()]);
});

test("similar meaning without any shared name counts for less", () => {
  const same = [1, 0];
  const withName = similarityMatrix(
    [art("Rafale jets get a Hyderabad line"), art("Hyderabad to assemble Rafale fighters")],
    [same, same], [same, same],
  );
  const without = similarityMatrix(
    [art("Father must maintain daughter"), art("Custody given to granddad")],
    [same, same], [same, same],
  );
  assert.ok(withName[0][1] > without[0][1] + 0.15);
});

test("groups with the embedder it is given, and handles empty input", async () => {
  assert.deepEqual(await groupArticles([], async () => []), []);
  const titles = ["Rafale line in Hyderabad", "Hyderabad gets Rafale line", "Ebola ends in Kenya"];
  const embed = async (texts: string[]) => texts.map((t) => (t.includes("Rafale") ? [1, 0] : [0, 1]));
  const groups = await groupArticles(titles.map((t) => art(t)), embed);
  assert.deepEqual(groups.map((g) => g.length).sort(), [1, 2]);
});
