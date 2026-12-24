# Free twice-a-day news grouper at `/today`

## Context

The old digest paid Claude about $0.33 a day to write explainers. Its daily job is now switched off. You want something different and free: read The Indian Express, The Hindu and Mint without meeting the same story three times, open the originals with your own subscriptions, and reach a clear end in 45-60 minutes.

**Your choices**
- The app picks a finite list. Everything else sits behind one link.
- It lives in the same app at a new address, `/today`. The archive stays where it is.
- The paid code is removed, with a git tag to recover it.
- When unsure, keep stories apart (you may see a repeat, but nothing is hidden).
- Two lists a day, with separate focuses: morning (ready about 6:30 am IST) and evening (about 6:30 pm IST).
- No story repeats between the two. The daily total stays at 45-60 minutes.
- It uses your personal brand design.

## What you will see

`/today`, at phone size, in your brand design (next section):

| Slot | Section | Paper | Picks | Rough time |
|---|---|---|---|---|
| Morning: think | 1. Main news | Indian Express first | 3 stories | 9 min |
| | 2. Opinion | The Hindu | 1 editorial, 1 op-ed, 1 Text & Context | 14 min |
| Evening: catch up | 1. Main news | Indian Express first | 4 stories | 12 min |
| | 2. Explained | Indian Express | 2 pieces | 10 min |
| | 3. Money & tech | Mint | 4 stories | 12 min |

- Why this split: The Hindu's editorials go up after midnight, so they are fresh in the morning. Markets close at 3:30 pm, so Mint is most useful in the evening.
- `/today` opens on the latest list, with a Morning / Evening switch. Each list has its own finish line.
- A missed morning list stays behind the switch. It is not added to the evening.
- New developments on a story you were already given go under "everything else", marked as updates.
- About 23 minutes in the morning and 34 in the evening, 57 in total. This is a fixed guess per type of piece, because the feeds don't give article lengths. The screen will say "about".
- Each story shows one main link, plus "also in The Hindu, Mint" links. A story used in one section never appears again in another.
- You can tick stories off. Ticks are saved on your phone only.
- The list ends with a finish line, then a link to `/today/all` with every other group, by section, which also has an end.
- The list is fixed once made. It doesn't change while you read. Until the next build, `/today` keeps showing the last list, clearly dated.
- If a paper's feed fails, the page says which one is missing.

## Design: your personal brand

**Source:** your brand folder on this PC (`Sarthak Vedant — Personal Brand`), which I only read. The colours, fonts, borders and hard shadows are already in the app and match it. What's missing are the parts that make it recognisably yours, so I'll add them:

```
+--------------------------------------+
| ◆ PROFSARTHAK    SYS.TIME 18:41 · IST|  sticky bar, live clock
|                                      |
|  THU 24 DEC.                         |  Space Grotesk caps, orange full stop
| ( MORNING | EVENING )                |  your capsule toggle
|                                      |
| +----------+-----------+-----------+ |
| | 34       | 10        | 03        | |  your StatCallout, as one strip
| | ABOUT MIN| STORIES   | PAPERS    | |
| +----------+-----------+-----------+ |
|                                      |
| /01 NEWS\ /02 EXPLAINED\ /03 MONEY\ |  folder tabs, jump to a section
| ==================================== |
| ┌ /01 — MAIN NEWS              0/4 ┐ |  crop marks at the corners
| | [ ] Two Indian seafarers missing | |
| |     after projectile hits oil    | |
| |     tanker off Oman              | |
| |     READ IN INDIAN EXPRESS ↗     | |
| |     [ALSO: THE HINDU]            | |  your Tag chips
| |----------------------------------| |  1.5px ink lines between stories
| | [✓] ...                          | |  read = muted olive
| └                                  ┘ |
|                                      |
| :::::::::: halftone orange ::::::::: |  your DitherBlock, once,
| :::  THAT'S YOUR EVENING.       :::: |  as the finish line
| [ SEE EVERYTHING ELSE → ]            |  your Button
+--------------------------------------+
```

- **Orange stays rare.** It marks the full stop, the active tab, the read links and the finish line. The big halftone block appears only at the end, so finishing is the most striking moment on the page.
- **Surfaces:** paper for news and Mint, sage for The Hindu's opinion section (your "human voice" surface), ink for the finish line. The status bar is translucent bone, as on the personal site.
- **Type:** section titles in tight capitals. Story headlines stay in normal case, as in your FindingCard, because long headlines in capitals are hard to read. Labels in Space Mono.
- **Motion:** cards shift into their shadow in 170 ms and settle flat when pressed. No bounces, and motion switches off if your phone asks for reduced motion.
- **Rules kept:** square corners, no gradients, no stock photos, no invented logo. The newspapers appear by name only, never with their logos or colours.
- **Archive pages keep their current look.** They share the same colours and fonts, so the two still match.

## How it works

1. **Collect (hourly).** Read the public feeds and remember headline, blurb, link, time and section. Hourly matters because The Hindu's national feed only holds about 2.4 hours of stories.
2. **Clean.** Drop stock-tip clickbait, live blogs, sport, lifestyle, horoscopes and exam notices. Fix odd titles such as `R&amp;D`.
3. **Group.** Score each pair of stories by meaning (all-MiniLM-L6-v2, a free 23 MB open model that runs inside the job) plus shared words. Pairs with no name or rare word in common are marked down. The cut-off is set on the cautious side.
4. **Pick (twice a day, first run after 4:30 am and after 4:30 pm IST).** Rank groups by how many papers covered them, how many articles, section and freshness. Skip stories that were in the last few lists.
5. **Show.** The website only reads the finished list. It never runs the model.

**Test on today's 323 headlines:** this method found 87% of the cross-paper matches and got 25 of 29 cross-paper groups right. Shared words alone made 14 wrong cross-paper matches; this made 4. I tuned it on one day only, so I will also check it on different headlines and report that score separately.

## Changes to the project

Work on branch `feat/free-grouper`. Nothing is pushed.

**Add**
- `lib/grouper/`: `sources.ts` (feeds, sections, junk rules), `collect.ts`, `similarity.ts`, `group.ts`, `select.ts`, `types.ts`, `storage.ts`. Each does one job and can be tested alone.
- `components/brand/`: `StatusBar`, `FolderTabs`, `CropFrame`, `StatStrip`, `Tag`, `Button`, `DitherBlock`. These are ported from your brand folder's versions in `components/core` and `components/data`, using the colours already in `app/globals.css`. Only the ones this page uses.
- `app/today/page.tsx` and `app/today/all/page.tsx`, built from those pieces.
- `scripts/grouper.ts`, run with `npm run grouper`. Options: collect only, or force a build.
- `.github/workflows/grouper.yml` to replace the paid workflow. It only starts working if you later approve pushing it.
- Tests with Node's built-in test runner (no new test package), and a design note in `docs/`.

**Reuse:** `rss-parser` and the fetch and date handling in `lib/feeds.ts`, `uniqueSlug` in `lib/util.ts`, `formatDate` in `lib/format.ts`, and the "Neon if configured, otherwise local files" pattern in `lib/storage.ts`.

**Remove** (after tagging the current version `paid-pipeline-final`)
- `lib/anthropic.ts`, `cluster.ts`, `compile.ts`, `research.ts`, `opeds.ts`, `scrape.ts`, `feeds.ts`
- `app/api/cron/compile/`, the old compile, probe and test scripts, and the old workflow
- Packages `@anthropic-ai/sdk`, `@extractus/article-extractor`, `zod`
- The function that writes digests, so the archive becomes read-only
- The Anthropic entries in `.env.example` and `scripts/rotate-secrets.mjs`

**Leave alone:** all archive pages and addresses, the stored digests, and your secrets.

**Small change to notice:** the home-screen icon would open `/today` instead of the archive. `/today` links to the archive.

## Storage and cost

- **On this PC:** files under `.data/grouper/`, which git ignores.
- **Later, online:** two new tables in your existing free Neon database, separate from the digests table. I won't connect to Neon in this work. The database code will be tested against a local stand-in, and the first real run needs your yes.
- **Cost: $0.** GitHub Actions is free for public repos, and yours is public. The Neon and Vercel free plans cover this small use.
- **Catch:** GitHub switches off timers in public repos after 60 days without a commit. It is one click to turn back on, and the README will say so.

## Steps

1. Tag the old version, create the branch, commit the design note.
2. Feeds, cleaning and collecting, with tests.
3. Grouping, with tests. Today's hand-checked headlines become the answer key.
4. Picking the list, with tests for size, no repeats, and one missing paper.
5. Storage, then the brand components, then the `/today` and `/today/all` pages.
6. Remove the paid pipeline.
7. New workflow, then README, DEPLOY and `.env.example`, including cost and setup.

Tests are written before the code in steps 2-4. Each step is its own commit.

## How I'll check it

- Run all tests, the type check, the linter and a production build.
- Run a quality test with the real model on today's answer key. It fails if matches found drop below 80% or correct matches below 90%.
- Score a second set of headlines the method was not tuned on, and show you the wrong and missed groups.
- Run `npm run grouper` on live feeds, open `/today` at phone size (375 px), and test the ticks, links, end message and "everything else" page.
- Compare the page side by side with your brand folder's component and motif cards, and check that small text has enough contrast to read. I'll send you a screenshot.
- Open the archive pages, old dated links and the Opinion tab to confirm they still work.
- Search the project to confirm nothing can call Anthropic or any other paid service.

## Not in this work without asking you

Pushing, deploying, changing the live site, writing to Neon, or deleting the old `ANTHROPIC_API_KEY` secret on GitHub. I'll ask about each at the end.

**Limit on this PC:** a single run only sees what the feeds hold at that moment, so The Hindu's national news will be thin until the hourly job is live. Editorials, op-eds and Text & Context are not affected.
