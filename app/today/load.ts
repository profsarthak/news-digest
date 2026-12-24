import { defaultStore } from "@/lib/grouper/storage";
import type { ReadingList, Slot } from "@/lib/grouper/types";
import { listsBySlot } from "@/lib/grouper/view";

export type SlotParam = { searchParams: Promise<{ slot?: string | string[] }> };

/** The newest list of each kind, and the one asked for (the latest by default). */
export async function loadLists({ searchParams }: SlotParam): Promise<{
  lists: Record<Slot, ReadingList | undefined>;
  list: ReadingList | undefined;
}> {
  const { slot } = await searchParams;
  const latest = await defaultStore().latestLists(4);
  const lists = listsBySlot(latest);
  const asked = slot === "morning" || slot === "evening" ? lists[slot] : undefined;
  return { lists, list: asked ?? latest[0] };
}
