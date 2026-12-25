import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const SITE = "https://site.test";
type Req = { url: string; method: string; mode: string };

/** Runs public/sw.js with a pretend browser around it. */
function worker() {
  const saved = new Map<string, Response>();
  const handlers: Record<string, (event: unknown) => void> = {};
  const net = { online: true, body: "", calls: 0 };
  const key = (r: Req | string) => new URL(typeof r === "string" ? r : r.url, SITE).href;
  const cache = {
    put: async (r: Req, res: Response) => void saved.set(key(r), res),
    addAll: async () => {},
  };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), {
    URL,
    Response,
    self: {
      location: { origin: SITE },
      addEventListener: (type: string, fn: (event: unknown) => void) => (handlers[type] = fn),
    },
    caches: { open: async () => cache, match: async (r: Req | string) => saved.get(key(r))?.clone() },
    fetch: async () => {
      net.calls++;
      if (!net.online) throw new TypeError("offline");
      return new Response(net.body);
    },
  });

  async function ask(path: string, mode = "cors"): Promise<Response> {
    let answer: Promise<Response> | undefined;
    const request: Req = { url: SITE + path, method: "GET", mode };
    handlers.fetch({ request, respondWith: (r: Promise<Response>) => (answer = r) });
    assert.ok(answer, "the worker should answer");
    const res = await answer;
    await new Promise((r) => setImmediate(r)); // let it finish saving its copy
    return res;
  }
  return { net, ask };
}

// What Next.js requests when a link inside the app is tapped.
const TAP = "/today?slot=evening&_rsc=1a2b3";

test("a tap inside the app gets today's page, not the copy saved yesterday", async () => {
  const { net, ask } = worker();
  net.body = "Thursday";
  await ask(TAP);
  net.body = "Friday";
  assert.equal(await (await ask(TAP)).text(), "Friday");
});

test("offline, a tap inside the app falls back to the last copy", async () => {
  const { net, ask } = worker();
  net.body = "Friday";
  await ask(TAP);
  net.online = false;
  assert.equal(await (await ask(TAP)).text(), "Friday");
});

test("offline with no copy, a tap fails so that Next.js loads the full page instead", async () => {
  const { net, ask } = worker();
  net.body = "home page";
  await ask("/today", "navigate");
  net.online = false;
  assert.equal((await ask(TAP)).type, "error");
  assert.equal(await (await ask("/today?slot=evening", "navigate")).text(), "home page");
});

test("build files never change, so they are only downloaded once", async () => {
  const { net, ask } = worker();
  await ask("/_next/static/chunks/a1b2.js");
  await ask("/_next/static/chunks/a1b2.js");
  assert.equal(net.calls, 1);
});
