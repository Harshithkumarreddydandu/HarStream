import { afterAll } from "@jest/globals";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dataDir = mkdtempSync(join(tmpdir(), "harstream-test-data-"));
const storageDir = mkdtempSync(join(tmpdir(), "harstream-test-storage-"));
process.env.HARSTREAM_DATA_DIR = dataDir;
process.env.HARSTREAM_STORAGE_DIR = storageDir;
process.env.AI_API_KEY = "";
process.env.AI_MODEL = "";
process.env.TMDB_API_KEY = "";

afterAll(() => {
  rmSync(dataDir, { recursive: true, force: true });
  rmSync(storageDir, { recursive: true, force: true });
});
