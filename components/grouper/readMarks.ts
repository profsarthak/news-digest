"use client";

import { useSyncExternalStore } from "react";

// Which stories are ticked off. Kept in this browser only, never sent anywhere.
const KEY = "grouper:read";
const KEEP = 300;
const EMPTY: string[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cached: string[] = EMPTY;

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached; // storage blocked: ticks last until the page closes
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const parsed: unknown = JSON.parse(raw ?? "[]");
      cached = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : EMPTY;
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setRead(url: string, isRead: boolean) {
  const next = read().filter((u) => u !== url);
  if (isRead) next.push(url);
  cached = next.slice(-KEEP);
  try {
    cachedRaw = JSON.stringify(cached);
    localStorage.setItem(KEY, cachedRaw);
  } catch {
    // storage blocked: the tick still shows for this visit
  }
  listeners.forEach((l) => l());
}

export function useReadMarks(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
