# Putting the grouper online

Not needed on a PC: see [Run it on your PC](./README.md#run-it-on-your-pc). Online, a timed **GitHub
Actions** job writes to **Neon Postgres**, and **Vercel** serves the pages and starts the job on time.
All three are free at this size.

## Let Vercel start the job on time

GitHub's own timer can run hours late, so Vercel's timer (`vercel.json`) starts the job instead. It needs
a GitHub token that can do one thing: run jobs in this repository.

1. On GitHub, open **Settings > Developer settings > Personal access tokens > Fine-grained tokens** and
   choose **Generate new token**.
2. Name it `news-digest timer` and set it to expire in a year. Put a reminder in your calendar for that
   date.
3. Under **Repository access**, choose **Only select repositories** and pick only this one.
4. Under **Permissions**, add **Actions** and set it to **Read and write**. Leave everything else alone.
5. Generate the token and copy it. GitHub shows it once.
6. On Vercel, open the project, then **Environment Variables**. Add one with the type **Secret**, the key
   `GITHUB_JOB_TOKEN`, the token as its value, and only **Production** ticked. Save it.
7. Redeploy: Vercel only gives a new variable to the next deployment.

To test it, open **Observability > Schedules** on Vercel, pick a schedule and choose **Run Schedule**. A
new run should appear in GitHub's Actions tab within a minute.

If the token expires, the lists still arrive, but only when GitHub's late backup timer gets to them.

## If the site is already live

The archive's site and database can stay as they are.

1. Check that the repository has a `DATABASE_URL` secret: `gh secret list`.
2. Merge this code into the default branch. Vercel redeploys, and the timed job turns on by itself.
3. Start the first run by hand rather than waiting:

   ```bash
   gh workflow run "News grouper"
   ```

   It creates two new tables, `grouper_articles` and `grouper_lists`. The archive's `digests` table is
   not touched.
4. Open `/today` on the site.
5. The old `ANTHROPIC_API_KEY` secret is no longer used. Delete it when you are ready:

   ```bash
   gh secret delete ANTHROPIC_API_KEY
   ```

   Also revoke the key itself in the Anthropic console.

The Hindu's news fills in over the first day, as the job builds up headlines.

## Starting from nothing

1. **Neon:** create a free project at https://neon.tech and copy the pooled `postgresql://` address.
   Tables are created on first use.
2. **GitHub:** save it as a secret. Paste the value when asked, so it stays out of your shell history.

   ```bash
   gh secret set DATABASE_URL
   ```

3. **Vercel:** create a project from the repository (framework preset: Next.js) and add the same
   `DATABASE_URL` to its production environment.
4. Run the job once: `gh workflow run "News grouper"`.

## Install on an Android phone

Open `/today` in Chrome, then menu (⋮) > **Add to Home screen**. If NewsDigest was installed before,
remove the old icon and add it again so that it opens on `/today`.

## Changing the database password

```bash
npm run rotate-secrets
```

It asks for the new `DATABASE_URL` and updates GitHub, Vercel and `.env.local` together.
`DRY_RUN=1 npm run rotate-secrets` shows what it would do.

## If something is wrong

| What you see | Likely cause |
|--------------|--------------|
| `/today` says "No list yet" | The job has not finished a run. Check the Actions tab |
| The lists come hours late | Vercel could not start the job. Its log line `[start]` says why, usually an expired `GITHUB_JOB_TOKEN` |
| The list is a day old | Both timers failed, or the job is failing. Check the Actions tab, then Vercel's Observability > Schedules |
| "Nothing new from Mint" | That paper's feeds changed or are down. The run log names the failing feeds |
| The log says "Through Google News" | Normal: The Indian Express refuses GitHub's servers, so the backup is in use |
| Job fails on "Check the database" | The `DATABASE_URL` secret is missing |

To rebuild the current list by hand: `gh workflow run "News grouper" -f rebuild=true`.

To stop everything: Actions > News grouper > ⋯ > **Disable workflow**. Vercel's starts then fail harmlessly. The pages keep the last lists.
