import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileStore } from "../lib/grouper/storage";
import { checkStore } from "./store-contract";

test("local files keep articles and lists", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "grouper-"));
  try {
    await checkStore(fileStore(dir));
  } finally {
    await rm(dir, { recursive: true });
  }
});
