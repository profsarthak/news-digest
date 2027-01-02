import { groupArticles, type Embed } from "./group";
import { dropDoubles } from "./identity";
import { buildList } from "./select";
import { dueSlot } from "./slots";
import type { Store } from "./storage";
import type { Article, ReadingList } from "./types";

/** Grouping looks back this far, to recognise stories from earlier lists. */
const GROUP_HOURS = 48;
/** Three days of lists: enough to not repeat a slow-burning story. */
const REMEMBER_LISTS = 6;

/**
 * The NYT's world reports are left out on purpose: its terms do not allow its
 * articles in an AI model, and the grouping uses one.
 */
const isGrouped = (a: Article) => a.kind === "news" || a.kind === "money" || a.kind === "explained";

/** Makes the list due at `now`. Returns null if it already exists. */
export async function buildDueList(
  store: Store,
  embed: Embed,
  now: Date,
  { force = false }: { force?: boolean } = {},
): Promise<ReadingList | null> {
  const { date, slot } = dueSlot(now);
  const isThis = (l: ReadingList) => l.date === date && l.slot === slot;
  const lists = await store.latestLists(REMEMBER_LISTS);
  if (!force && lists.some(isThis)) return null;

  const known = dropDoubles(
    (await store.readArticles()).filter((a) => Date.parse(a.publishedAt) <= now.getTime()),
  );
  const cutoff = now.getTime() - GROUP_HOURS * 3_600_000;
  const groups = await groupArticles(
    known.filter((a) => isGrouped(a) && Date.parse(a.publishedAt) >= cutoff),
    embed,
  );
  const list = buildList({
    groups,
    opinion: known.filter((a) => !isGrouped(a) && a.kind !== "world"),
    world: known.filter((a) => a.kind === "world"),
    previous: lists.filter((l) => !isThis(l) && Date.parse(l.builtAt) < now.getTime()),
    date,
    slot,
    now,
  });
  if (list.sections.length === 0) throw new Error("Nothing to list: no fresh articles were collected");
  await store.writeList(list);
  return list;
}
