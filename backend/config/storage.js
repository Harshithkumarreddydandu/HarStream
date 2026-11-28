import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const STORAGE_DIR = path.resolve(process.env.HARSTREAM_STORAGE_DIR || fileURLToPath(new URL("../storage", import.meta.url)));
export const UPLOADS_DIR = path.join(STORAGE_DIR, "uploads");
export const STREAMS_DIR = path.join(STORAGE_DIR, "streams");
export const SOURCES_DIR = path.join(STORAGE_DIR, "sources");
export const STAGING_DIR = path.join(STORAGE_DIR, "staging");
export const VIDEO_AI_DIR = path.join(STORAGE_DIR, "video-ai");

for (const directory of [UPLOADS_DIR, STREAMS_DIR, SOURCES_DIR, STAGING_DIR, VIDEO_AI_DIR]) {
  mkdirSync(directory, { recursive: true });
}
