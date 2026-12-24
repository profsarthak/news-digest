import { promises as fs } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { KEEP_HOURS, mergeArticles } from "./collect";
import type { Article, ReadingList } from "./types";

// Where the grouper keeps its own data: local files on a PC, or two of its own
// tables in Neon when DATABASE_URL is set. It never touches the archive's
// `digests` table.
export type Store = {
  addArticles(fresh: Article[], now: Date): Promise<void>;
  readArticles(): Promise<Article[]>;
  writeList(list: ReadingList): Promise<void>;
  /** Newest first. */
  latestLists(count: number): Promise<ReadingList[]>;
};

export function fileStore(dir = path.join(process.cwd(), ".data", "grouper")): Store {
  const articlesFile = path.join(dir, "articles.json");
  const listsDir = path.join(dir, "lists");
  // Sorts evening after morning on the same day.
  const fileName = (l: ReadingList) => `${l.date}-${l.slot === "morning" ? 1 : 2}-${l.slot}.json`;

  async function readJson<T>(file: string, fallback: T): Promise<T> {
    try {
      return JSON.parse(await fs.readFile(file, "utf8")) as T;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
      throw err;
    }
  }
  const readArticles = () => readJson<Article[]>(articlesFile, []);

  return {
    readArticles,
    async addArticles(fresh, now) {
      const merged = mergeArticles(await readArticles(), fresh, now);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(articlesFile, JSON.stringify(merged), "utf8");
    },
    async writeList(list) {
      await fs.mkdir(listsDir, { recursive: true });
      await fs.writeFile(path.join(listsDir, fileName(list)), JSON.stringify(list, null, 1), "utf8");
    },
    async latestLists(count) {
      const files = await fs.readdir(listsDir).catch(() => [] as string[]);
      const newest = files.filter((f) => f.endsWith(".json")).sort().reverse().slice(0, count);
      return Promise.all(newest.map((f) => readJson(path.join(listsDir, f), null as unknown as ReadingList)));
    },
  };
}

export type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export function sqlStore(query: Query): Store {
  let ready: Promise<unknown> | null = null;
  const run: Query = async (text, params) => {
    ready ??= query(
      `CREATE TABLE IF NOT EXISTS grouper_articles (
         url TEXT PRIMARY KEY, published_at TIMESTAMPTZ NOT NULL, payload JSONB NOT NULL)`,
    ).then(() =>
      query(
        `CREATE TABLE IF NOT EXISTS grouper_lists (
           date DATE NOT NULL, slot TEXT NOT NULL, payload JSONB NOT NULL, PRIMARY KEY (date, slot))`,
      ),
    );
    await ready;
    return query(text, params);
  };

  return {
    async addArticles(fresh, now) {
      const cutoff = new Date(now.getTime() - KEEP_HOURS * 3_600_000).toISOString();
      // Only new or changed rows are written, to stay well inside the free plan.
      await run(
        `INSERT INTO grouper_articles AS old (url, published_at, payload)
         SELECT a->>'url', (a->>'publishedAt')::timestamptz, a FROM jsonb_array_elements($1::jsonb) a
         ON CONFLICT (url) DO UPDATE SET published_at = EXCLUDED.published_at, payload = EXCLUDED.payload
         WHERE old.payload->>'kind' <> 'textcontext' AND old.payload IS DISTINCT FROM EXCLUDED.payload`,
        [JSON.stringify(mergeArticles([], fresh, now))],
      );
      await run(`DELETE FROM grouper_articles WHERE published_at < $1::timestamptz`, [cutoff]);
    },
    async readArticles() {
      return (await run(`SELECT payload FROM grouper_articles`)).map((r) => r.payload as Article);
    },
    async writeList(list) {
      await run(
        `INSERT INTO grouper_lists (date, slot, payload) VALUES ($1::date, $2, $3::jsonb)
         ON CONFLICT (date, slot) DO UPDATE SET payload = EXCLUDED.payload`,
        [list.date, list.slot, JSON.stringify(list)],
      );
    },
    async latestLists(count) {
      const rows = await run(
        `SELECT payload FROM grouper_lists ORDER BY date DESC, (slot = 'evening') DESC LIMIT $1::int`,
        [count],
      );
      return rows.map((r) => r.payload as ReadingList);
    },
  };
}

export function defaultStore(): Store {
  const url = process.env.DATABASE_URL;
  if (!url) return fileStore();
  const sql = neon(url);
  return sqlStore((text, params) => sql.query(text, params) as Promise<Record<string, unknown>[]>);
}
