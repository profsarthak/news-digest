// The free daily job. Collects the three papers' public feeds, and makes the
// morning or evening list when one is due. Calls no paid service.
//
//   npm run grouper                     collect, then build the due list if missing
//   npm run grouper -- --collect-only   only collect
//   npm run grouper -- --force          rebuild the due list
//   npm run grouper -- --at 2026-12-24T06:30+05:30   build as if it were then
import { parseArgs } from "node:util";
import { buildDueList } from "../lib/grouper/build";
import { collect, fetchFeedText } from "../lib/grouper/collect";
import { embed } from "../lib/grouper/embed";
import { FEEDS } from "../lib/grouper/sources";
import { defaultStore } from "../lib/grouper/storage";

async function main() {
  const { values } = parseArgs({
    options: {
      "collect-only": { type: "boolean" },
      force: { type: "boolean" },
      at: { type: "string" },
    },
  });
  const now = values.at ? new Date(values.at) : new Date();
  if (isNaN(now.getTime())) throw new Error(`--at is not a date: ${values.at}`);

  const store = defaultStore();
  const { articles, viaBackup, failedFeeds } = await collect(fetchFeedText);
  if (articles.length === 0) throw new Error("Every feed failed; nothing was changed");
  await store.addArticles(articles, new Date());
  console.log(
    `Collected ${articles.length} articles from ${FEEDS.length - failedFeeds.length} of ${FEEDS.length} feeds.`,
  );
  if (viaBackup.length) console.log(`Through Google News: ${viaBackup.join(", ")}.`);
  if (failedFeeds.length) console.log(`Not read at all: ${failedFeeds.join(", ")}.`);
  if (values["collect-only"]) return;

  const list = await buildDueList(store, embed, now, { force: values.force });
  if (!list) {
    console.log("The list due now already exists. Use --force to rebuild it.");
    return;
  }
  console.log(`\n${list.date} ${list.slot}, about ${list.minutes} minutes`);
  for (const s of list.sections) {
    console.log(`\n${s.key.toUpperCase()}`);
    for (const { lead, also } of s.stories) {
      const papers = [...new Set(also.map((a) => (a.paper === lead.paper ? `${a.paper} (more)` : a.paper)))];
      console.log(`  - [${lead.paper}] ${lead.title}${papers.length ? `  (also: ${papers.join(", ")})` : ""}`);
    }
  }
  const left = list.rest.reduce((n, s) => n + s.stories.length, 0);
  console.log(`\nEverything else: ${left} stories.`);
  if (list.missingPapers.length) console.log(`Missing today: ${list.missingPapers.join(", ")}`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error("[grouper]", err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
