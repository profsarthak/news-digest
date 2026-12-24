import path from "node:path";

// all-MiniLM-L6-v2 (Apache 2.0), a 23 MB open model. It runs on this machine
// or inside the free job: no account, no key, no per-use cost. Only the
// collecting script imports this file, so the website never loads it.
const MODEL = "Xenova/all-MiniLM-L6-v2";
const BATCH = 32;

let extractor: Promise<(texts: string[]) => Promise<number[][]>> | null = null;

async function load() {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.cacheDir = process.env.MODEL_CACHE ?? path.join(process.cwd(), ".data", "models");
  const run = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
  return async (texts: string[]) =>
    (await run(texts, { pooling: "mean", normalize: true })).tolist() as number[][];
}

/** Turns texts into unit vectors whose dot product measures shared meaning. */
export async function embed(texts: string[]): Promise<number[][]> {
  extractor ??= load();
  const run = await extractor;
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) out.push(...(await run(texts.slice(i, i + BATCH))));
  return out;
}
