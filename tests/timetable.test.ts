import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { dueSlot } from "../lib/grouper/slots";

type Schedule = { schedule: string; timezone?: string; function?: string };
const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  functions: Record<string, { experimentalTriggers?: { type: string }[] }>;
  schedules: Record<string, Schedule>;
};
const START = "app/api/grouper/start/route.ts";

/** Minutes past midnight in India for each daily run of a Vercel timer. */
function indianTimes(s: Schedule): number[] {
  assert.equal(s.timezone, "Asia/Kolkata");
  const [minute, hours, ...rest] = s.schedule.split(" ");
  assert.deepEqual(rest, ["*", "*", "*"], "should run every day");
  return hours.split(",").map((h) => Number(h) * 60 + Number(minute));
}
const vercelTimes = Object.values(vercel.schedules).flatMap(indianTimes);

/** Runs a day set up in GitHub's own backup timer. */
function githubRuns(): number {
  const yml = readFileSync(".github/workflows/grouper.yml", "utf8");
  return [...yml.matchAll(/cron: "([^"]+)"/g)]
    .map(([, cron]) => cron.split(" "))
    .reduce((n, [m, h]) => n + m.split(",").length * h.split(",").length, 0);
}

test("each list gets two starts that finish by about 6 o'clock", () => {
  const latestStart = 15; // Vercel's free plan may start up to 15 minutes late
  for (const [slot, by] of [["morning", 6 * 60], ["evening", 18 * 60]] as const) {
    const useful = vercelTimes.filter((t) => {
      const at = new Date(Date.UTC(2026, 11, 25, 0, t) - 330 * 60_000);
      return t + latestStart <= by && t > by - 120 && dueSlot(at).slot === slot;
    });
    assert.equal(useful.length, 2, `${slot} starts: ${useful}`);
  }
});

test("only Vercel's timer can reach the start button", () => {
  assert.ok(existsSync(START));
  assert.deepEqual(vercel.functions[START].experimentalTriggers, [{ type: "schedule/v1beta" }]);
  for (const s of Object.values(vercel.schedules)) assert.equal(s.function, "api/grouper/start");
});

test("all timers together stay well inside Neon's free hours", () => {
  assert.ok(githubRuns() > 0, "GitHub's own timer stays on as a backup");
  assert.ok(vercelTimes.length + githubRuns() <= 16, `${vercelTimes.length} + ${githubRuns()} runs a day`);
});
