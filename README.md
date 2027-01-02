# NewsDigest

A free, finite news reader for your phone. Twice a day it reads the public headlines of **The Indian
Express, The Hindu and Mint**, groups articles about the same story across the three papers, and picks
a short list that ends. Each morning it adds two world stories from **The New York Times**. You open the
originals in the papers' own apps or sites, with your own subscriptions.

**It costs nothing to run.** No AI service is called and no API key is needed. Grouping uses a small open
model that runs on your own machine or inside the free job.

| List | Ready about | What is in it | Reading time |
|------|-------------|---------------|-------------:|
| Morning: think | 6:30 am IST | 3 main news, 2 NYT world stories, then The Hindu's editorial, op-ed and Text & Context | ~29 min |
| Evening: catch up | 6:30 pm IST | 4 main news, 2 Express Explained, 4 Mint money and tech | ~34 min |

- No article is given twice. New developments on a story you already had go under "Story updates".
- One exception: when all three papers have new reports on it since you last had it, the story can come back
  to main news, marked "Update to an earlier story".
- A story you last had more than two days ago can come back like any other. It gets the same mark if the
  papers kept reporting on it in between.
- Everything that did not make the list sits behind one link, `/today/all`.
- Ticks are saved in your browser only.
- Reading times are rough guesses per type of piece. The feeds do not say how long an article is.

🔗 **Live site: [news-digest-theta.vercel.app](https://news-digest-theta.vercel.app/)**. Its home page is a
**finished archive** of an earlier version, 9 June to 30 July 2026. See [The archive](#the-archive).

---

## Run it on your PC

You need Node 22 or newer. No accounts, keys or database.

```bash
npm install
npm run grouper      # reads the feeds and builds the list that is due now
npm run dev          # then open http://localhost:3000/today
```

The first run downloads the grouping model (23 MB) from Hugging Face into `.data/models`. Everything is
stored under `.data/`, which git ignores.

| Command | What it does |
|---------|--------------|
| `npm run grouper` | Collect headlines, and build the due list if it does not exist yet |
| `npm run grouper -- --collect-only` | Only collect |
| `npm run grouper -- --force` | Rebuild the due list |
| `npm run grouper -- --at 2026-12-24T06:30+05:30` | Build the list as if it were that time |
| `npm test` | Fast tests |
| `npm run test:quality` | Runs the real model on two days of headlines that were grouped by hand |

A single run only sees what the feeds hold at that moment. The Hindu's national feed covers about 2.5
hours on a busy day, so its news looks thin until the online job is collecting.

To put it online, follow [DEPLOY.md](./DEPLOY.md).

---

## Cost

| Part | Cost | Why |
|------|-----:|-----|
| Headlines | $0 | Public RSS feeds |
| Grouping | $0 | Open model (all-MiniLM-L6-v2, Apache 2.0) run by the job itself |
| Timed job | $0 | GitHub Actions is free for public repositories |
| Storage | $0 | Neon free plan, two small tables |
| Website | $0 | Vercel Hobby plan |

If you make the repository private, GitHub gives a monthly allowance of free minutes instead. Check
that 14 runs a day fit inside it.

### Free limits

Checked in each service's documentation on 25 December 2026.

| Service | Limit | What this uses |
|---------|-------|----------------|
| Neon | 100 CU-hours a month | About 10, if all 14 daily runs happen. Every 15 minutes all day would be about 66 |
| Neon | 5 GB sent out a month | About 0.5 MB a run and 0.3 MB each time the page is opened |
| GitHub Actions | One timed run every 5 minutes at most, often hours late | 8 backup tries a day, about a minute each |
| Vercel Hobby | 1,000,000 function calls a month | One each time a page is opened, and 6 a day to start the job |
| Vercel Schedules (beta) | 5,000 timed runs a month, each at most every 15 minutes and up to 15 minutes late | About 180 a month |

Neon is the one to watch. The database stays awake for 5 minutes after each run, so more runs cost more
of its hours. The figures assume its smallest size, 0.25 CU, and nothing else in the same project.

---

## How it works

```
Vercel's timer, 6 times a day ──► starts the job on GitHub (GitHub's own timer is the backup)

GitHub Actions                                  Vercel
  1. read 22 public RSS feeds                     /today       the list
  2. drop stock tips, live blogs, sport, ...      /today/all   everything else
  3. keep 4 days of headlines   ──► Neon ──►      /            the archive
  4. if a list is due:
       group matching stories, pick, save
```

**Grouping.** Each pair of headlines is scored on shared meaning (the model) and shared words, with rare
words and names counting most. Pairs with no telling word in common are marked down. The most alike
groups are joined until nothing is alike enough.

**How good is it?** Measured against headlines grouped by hand:

| Day | Matches found | Joins that were right |
|-----|--------------:|----------------------:|
| 24 Dec 2026 (used for tuning) | 85% | 94% |
| 23 Dec 2026 (held out) | 94% | 92% |

So expect a few mistakes a day. It leans towards keeping stories apart: you may see a story twice, but
rarely a story hidden inside the wrong group.

**World.** The New York Times does not allow its articles in AI systems, so its stories never go through the
model and do not compete in main news. The World section takes them in the NYT's own order, its home page first,
from two different regions when it can. A story is skipped when its headline is about India, or shares enough
words with something already on your lists. So you may sometimes see a story in both places.

**Picking.** Stories covered by more papers come first, then those with more articles, with small
nudges for national news, freshness and variety.

Main news also follows a topic order: government and courts, economy, world, party politics, anything else,
then accidents and weather. Topic counts for more than a second paper does: a policy story in one paper beats
an accident in two, but not one in all three. A crime against one person comes last, and mostly lands under
"everything else". Topics are read from words in the headlines, so a few are wrong. It cannot judge importance
the way an editor would.

---

## Make it yours

| To change | Edit |
|-----------|------|
| Papers and feeds, sections, unwanted headlines | [`lib/grouper/sources.ts`](./lib/grouper/sources.ts) |
| The topic order for main news, and its words | [`lib/grouper/topics.ts`](./lib/grouper/topics.ts) |
| Which headlines count as a single crime case | [`lib/grouper/crime.ts`](./lib/grouper/crime.ts) |
| How many stories per section, and in which list | `PLAN` in [`lib/grouper/select.ts`](./lib/grouper/select.ts) |
| When lists are due | [`lib/grouper/slots.ts`](./lib/grouper/slots.ts) |
| How cautious grouping is | `JOIN_AT` in [`lib/grouper/group.ts`](./lib/grouper/group.ts), then run `npm run test:quality` |
| Colours, fonts, shadows | the tokens at the top of [`app/globals.css`](./app/globals.css) |
| Link-preview card | [`app/opengraph-image.png`](./app/opengraph-image.png) (1200×630) and its alt text file |
| App name and icons | [`app/manifest.ts`](./app/manifest.ts), then `node --import tsx scripts/make-icons.ts` |

The look is my personal brand system: square corners, 1.5px ink borders, hard offset shadows, bone paper
and one orange accent. Its building blocks (folder tabs, crop marks, stat strip, dither block) are in
[`components/brand/`](./components/brand).

## Project structure

```
app/today/            the list, and /today/all
app/page.tsx, [date]/ the archive
components/brand/     personal-brand building blocks
components/grouper/   story rows, ticks, slot switch, finish line
lib/grouper/
  sources.ts          feeds, sections and junk rules
  collect.ts          read, clean and merge feeds, with the Google News backup
  identity.ts         spots one article arriving by two routes
  embed.ts            the local model (used only by the job)
  similarity.ts       how alike two articles are
  group.ts            joins matching stories
  select.ts           picks the finite list
  slots.ts            morning or evening
  storage.ts          local files, or Neon
  build.ts            ties the steps together
scripts/grouper.ts    the job
tests/                fast tests, plus tests/quality with the hand-made answer keys
```

## The archive

Until July 2026 this project paid for an AI model to write explainers, about $0.33 a day. That run has
ended. Its digests are still readable at `/` and `/2026-06-09` style addresses, and the code can only read
them. The paid pipeline was removed; the last version with it is the git tag `paid-pipeline-final`.

## Good to know

- **The papers' apps.** On Android, a link opens in a paper's app if it is installed and set to open its
  own links (App info > Open by default). Otherwise it opens in the browser.
- **The Indian Express through Google.** That paper refuses its feeds to GitHub's servers. When it does, the
  job reads the same headlines from Google News' public feed. Those links pass through Google before they
  open the article, so they may open in the browser rather than the Express app.
- **The timer can stop.** GitHub switches off timers in public repositories after 60 days without a
  commit. Turn it back on under Actions > News grouper.
- **Timers run late, or not at all.** GitHub delays or drops timed runs when it is busy. The job tries every
  15 minutes from 4:30 to 6:30, morning and evening, so that one run gets through in time.
- **A feed can break.** The other papers carry on, and the page says which one is missing.

## Disclaimer

Personal project. It reads headlines, blurbs and links from public RSS feeds (the papers' own, or Google
News) and links back to each paper. It never fetches article pages, stores newspaper logins or republishes paywalled text. Respect
each paper's terms.
