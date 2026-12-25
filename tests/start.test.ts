import assert from "node:assert/strict";
import { test } from "node:test";
import { startJob } from "../lib/grouper/start";

type Call = { url: string; init: RequestInit };

/** Stands in for GitHub: answers with `status` and remembers what it was asked. */
function github(status: number) {
  const calls: Call[] = [];
  const fetcher = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(status === 204 ? null : "{}", { status });
  };
  return { calls, fetcher };
}

test("asks GitHub to start the grouper job on the live branch", async () => {
  const { calls, fetcher } = github(204);
  const result = await startJob("test-token", fetcher);

  assert.equal(result.started, true);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://api.github.com/repos/profsarthak/news-digest/actions/workflows/grouper.yml/dispatches",
  );
  assert.equal(calls[0].init.method, "POST");
  assert.deepEqual(JSON.parse(String(calls[0].init.body)), { ref: "master" });
  assert.equal(new Headers(calls[0].init.headers).get("authorization"), "Bearer test-token");
});

test("GitHub's newer 200 answer also counts as started", async () => {
  assert.equal((await startJob("test-token", github(200).fetcher)).started, true);
});

test("without a token it says so and does not call GitHub", async () => {
  const { calls, fetcher } = github(204);
  const result = await startJob(undefined, fetcher);

  assert.equal(result.started, false);
  assert.match(result.message, /GITHUB_JOB_TOKEN/);
  assert.equal(calls.length, 0);
});

test("a refused token is reported as one to replace, without showing it", async () => {
  for (const status of [401, 403, 404]) {
    const result = await startJob("test-token", github(status).fetcher);
    assert.equal(result.started, false);
    assert.match(result.message, new RegExp(`${status}.*token`));
    assert.doesNotMatch(result.message, /test-token/);
  }
});

test("a GitHub failure or a lost connection is reported, not thrown", async () => {
  const down = await startJob("test-token", github(503).fetcher);
  assert.equal(down.started, false);
  assert.match(down.message, /503/);

  const lost = await startJob("test-token", async () => {
    throw new TypeError("fetch failed");
  });
  assert.equal(lost.started, false);
  assert.match(lost.message, /fetch failed/);
});
