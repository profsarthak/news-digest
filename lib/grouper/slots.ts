import type { Slot } from "./types";

const IST_OFFSET_MIN = 5 * 60 + 30;
// Builds may start from these times. GitHub's free timer often runs an hour or
// more late, so this aims to have lists ready by about 6:30 am and 6:30 pm.
const MORNING_FROM = 4 * 60 + 30;
const EVENING_FROM = 16 * 60 + 30;

/** The most recent list that should exist at `now`, in Indian time. */
export function dueSlot(now: Date): { date: string; slot: Slot } {
  const ist = new Date(now.getTime() + IST_OFFSET_MIN * 60_000);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  if (minutes < MORNING_FROM) ist.setUTCDate(ist.getUTCDate() - 1);
  return {
    date: ist.toISOString().slice(0, 10),
    slot: minutes >= MORNING_FROM && minutes < EVENING_FROM ? "morning" : "evening",
  };
}
