import { promises as fs } from "fs";
import path from "path";
import type { Digest } from "./types";

// The archive on a PC: one file per day under .data/digests/. Read-only, like
// lib/db.ts. Callers go through lib/data.ts.
const DIR = path.join(process.cwd(), ".data", "digests");

export async function readDigest(date: string): Promise<Digest | null> {
  try {
    const raw = await fs.readFile(path.join(DIR, `${date}.json`), "utf8");
    return JSON.parse(raw) as Digest;
  } catch {
    return null;
  }
}

/** Stored digest dates, newest first. */
export async function listDigestDates(): Promise<string[]> {
  try {
    const files = await fs.readdir(DIR);
    return files
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}
