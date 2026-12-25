// Starts the grouper job on GitHub. Vercel's timer calls this, because GitHub's
// own timer runs hours late or not at all.

const DISPATCH_URL =
  "https://api.github.com/repos/profsarthak/news-digest/actions/workflows/grouper.yml/dispatches";

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export async function startJob(
  token: string | undefined,
  fetcher: Fetcher = fetch,
): Promise<{ started: boolean; message: string }> {
  if (!token) return { started: false, message: "GITHUB_JOB_TOKEN is not set in Vercel" };
  try {
    const res = await fetcher(DISPATCH_URL, {
      method: "POST",
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "user-agent": "news-digest", // GitHub refuses requests without one
      },
      body: JSON.stringify({ ref: "master" }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { started: true, message: "GitHub accepted the job" };
    // GitHub answers 404, not 403, when a token cannot see the repository.
    const hint = [401, 403, 404].includes(res.status)
      ? ": the token has expired or lacks permission, so replace GITHUB_JOB_TOKEN"
      : "";
    return { started: false, message: `GitHub answered ${res.status}${hint}` };
  } catch (err) {
    return { started: false, message: `Could not reach GitHub: ${err instanceof Error ? err.message : err}` };
  }
}
