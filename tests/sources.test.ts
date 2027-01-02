import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, isJunk } from "../lib/grouper/sources";

const ie = "https://indianexpress.com/article/";
const th = "https://www.thehindu.com/";
const mint = "https://www.livemint.com/";

test("classifies each paper's sections by URL", () => {
  const cases: [string, string | null][] = [
    [ie + "india/some-story-123/", "news"],
    [ie + "world/some-story-123/", "news"],
    [ie + "political-pulse/some-story-123/", "news"],
    [ie + "business/some-story-123/", "money"],
    [ie + "explained/explained-global/why-123/", "explained"],
    [ie + "opinion/columns/view-123/", "opinion"],
    [th + "news/national/a-story/article1.ece", "news"],
    [th + "news/national/tamil-nadu/a-story/article1.ece", "news"],
    [th + "news/international/a-story/article1.ece", "news"],
    [th + "business/Economy/food-inflation-broadens/article1.ece", "money"],
    [th + "sci-tech/technology/a-story/article1.ece", "money"],
    [th + "opinion/editorial/weakest-link/article1.ece", "editorial"],
    [th + "opinion/lead/the-union-budget/article1.ece", "oped"],
    [th + "opinion/op-ed/three-academies/article1.ece", "oped"],
    [mint + "news/india/a-story-1.html", "news"],
    [mint + "economy/a-story-1.html", "money"],
    [mint + "market/stock-market-news/a-story-1.html", "money"],
    [mint + "opinion/online-views/a-view-1.html", "opinion"],
  ];
  for (const [url, kind] of cases) assert.equal(classify(url), kind, url);
});

test("drops sections that are not part of the routine", () => {
  for (const url of [
    ie + "lifestyle/health/meals-1/",
    ie + "sports/cricket/match-1/",
    ie + "entertainment/bollywood/film-1/",
    ie + "cities/pune/a-local-story-1/",
    ie + "education/admit-card-1/",
    th + "sport/cricket/match/article1.ece",
    th + "news/cities/Coimbatore/local/article1.ece",
    th + "videos/shorts/clip/article1.ece",
  ])
    assert.equal(classify(url), null, url);
});

test("spots stock tips, live blogs and exam notices", () => {
  for (const t of [
    "RVNL dividend: Railway company announces ₹1 payout per share; check record date",
    "800% rally in 7 years! Why is Motilal Oswal betting on this multibagger stock",
    "GMDC share price today: Shares surge 7.5% on massive volume spike",
    "Parliament Winter Session Live Updates: Raghav Chadha attacks Punjab CM",
    "India News Updates, 24 December 2026: 14 Poonch terrorists operating",
    "J&K Bank PO admit card 2026 out at jkb.bank.in",
    "Park Medi World shares rise despite muted trends; Equirus Securities sees 37% more gains | Target, SL",
    "Tata Motors: Should investors hold? Analyst suggests stop-loss at ₹610",
  ])
    assert.equal(isJunk(t), true, t);
});

test("keeps real stories that merely mention markets or exams", () => {
  for (const t of [
    "Markets tank on selling in IT, FMCG stocks; Sensex slumps 786 points",
    "Bill to raise FDI limit in PSU banks sent to Standing Committee",
    "What’s the row over the CLAT 2027? | Explained",
    "Food inflation broadens as price pressures spread across states: RBI",
    "SpiceJet shares rise after CMD Singh offers to step down",
    "India misses export target, SLBC data shows",
  ])
    assert.equal(isJunk(t), false, t);
});

test("takes the NYT's world reports, and skips its live blogs, videos and other desks", () => {
  const nyt = (path: string) => classify(`https://www.nytimes.com${path}`);
  assert.equal(nyt("/2027/01/01/world/europe/a-story.html"), "world");
  assert.equal(nyt("/live/2027/01/01/world/a-live-blog"), null);
  assert.equal(nyt("/video/world/americas/100000011375389/a-video.html"), null);
  assert.equal(nyt("/2027/01/01/us/politics/a-story.html"), null);
  assert.equal(nyt("/2027/01/01/opinion/a-column.html"), null);
});
