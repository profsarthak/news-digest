import { test } from "node:test";
import assert from "node:assert/strict";
import { dueSlot } from "../lib/grouper/slots";

test("knows which list is due, in Indian time", () => {
  const cases: [string, string, string][] = [
    ["2026-12-24T04:29:00+05:30", "2026-12-23", "evening"],
    ["2026-12-24T04:30:00+05:30", "2026-12-24", "morning"],
    ["2026-12-24T16:29:00+05:30", "2026-12-24", "morning"],
    ["2026-12-24T16:30:00+05:30", "2026-12-24", "evening"],
    ["2026-12-24T23:59:00+05:30", "2026-12-24", "evening"],
    ["2027-01-01T01:00:00+05:30", "2026-12-31", "evening"],
  ];
  for (const [now, date, slot] of cases)
    assert.deepEqual(dueSlot(new Date(now)), { date, slot }, now);
});
