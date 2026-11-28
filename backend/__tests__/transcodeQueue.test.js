import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { SOURCES_DIR, STAGING_DIR, STREAMS_DIR } from "../config/storage.js";
import { createTranscodeQueue, readCatalog, sourceFilename } from "../transcodeQueue.js";
import { writeDB } from "../utils/db.js";

const queues = [];
function worker(options) {
  const queue = createTranscodeQueue({ retryDelayMs: 40, ...options });
  queues.push(queue);
  return queue;
}

function upload(queue) {
  const id = randomUUID();
  fs.writeFileSync(path.join(SOURCES_DIR, sourceFilename(id)), "fixture");
  queue.add({ id, title: `Movie ${id}` });
  return id;
}

function movie(id) {
  return readCatalog().find((entry) => entry.id === id);
}

async function until(check) {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    if (check()) return;
    await delay(10);
  }
  throw new Error("The queue did not reach the expected state.");
}

function controlledEncoder() {
  const jobs = new Map();
  function encode(input, stage, progress, { signal }) {
    const id = path.basename(input, ".source");
    return new Promise((resolve, reject) => {
      jobs.set(id, {
        finish() {
          fs.writeFileSync(path.join(stage, "master.m3u8"), "#EXTM3U");
          resolve({ durationSeconds: 12 });
        },
        progress,
        signal,
      });
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  }
  return { jobs, encode };
}

beforeEach(() => {
  writeDB("movies.json", []);
  for (const dir of [SOURCES_DIR, STAGING_DIR, STREAMS_DIR]) {
    for (const entry of fs.readdirSync(dir)) fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
  }
});

afterEach(async () => {
  await Promise.all(queues.splice(0).map((queue) => queue.stop()));
});

describe("Durable transcoding", () => {
  test("limits concurrency, tracks progress, and publishes only completed output", async () => {
    const { jobs, encode } = controlledEncoder();
    const queue = worker({ concurrency: 2, encode });
    const first = upload(queue);
    const second = upload(queue);
    const third = upload(queue);
    queue.start();

    await until(() => jobs.size === 2);
    expect([...jobs.keys()]).toEqual([first, second]);
    expect(queue.snapshot().counts).toMatchObject({ queued: 1, transcoding: 2 });
    expect(fs.readdirSync(STREAMS_DIR)).toEqual([]);
    jobs.get(first).progress(57);
    expect(queue.status(movie(first)).progress).toBe(57);

    jobs.get(first).finish();
    await until(() => jobs.has(third));
    expect(queue.snapshot().counts).toMatchObject({ queued: 0, transcoding: 2, ready: 1 });
    expect(movie(first)).toMatchObject({ status: "ready", durationSeconds: 12, transcodeProgress: 100 });
    expect(fs.existsSync(path.join(STREAMS_DIR, first, "master.m3u8"))).toBe(true);
    expect(fs.existsSync(path.join(SOURCES_DIR, sourceFilename(first)))).toBe(false);
  });

  test("recovers interrupted jobs and keeps legacy ready streams playable", async () => {
    const initialEncoder = controlledEncoder();
    const initial = worker({ encode: initialEncoder.encode });
    const interrupted = upload(initial);
    const queued = upload(initial);
    const legacyReady = { id: "legacy-ready", status: "ready", videoUrl: "/existing.m3u8" };
    writeDB("movies.json", [...readCatalog(), legacyReady, { id: "legacy-interrupted", status: "transcoding" }]);
    initial.start();

    await until(() => initialEncoder.jobs.has(interrupted));
    const enqueuedAt = movie(interrupted).transcodeJob.enqueuedAt;
    await initial.stop();
    fs.mkdirSync(path.join(STAGING_DIR, "interrupted-output"));
    fs.mkdirSync(path.join(STREAMS_DIR, interrupted));

    const resumedEncoder = controlledEncoder();
    const resumed = worker({ encode: resumedEncoder.encode });
    resumed.start();

    expect(movie("legacy-ready")).toEqual(legacyReady);
    expect(movie("legacy-interrupted")).toMatchObject({ status: "failed", error: expect.stringMatching(/unavailable/i) });
    expect(fs.existsSync(path.join(STAGING_DIR, "interrupted-output"))).toBe(false);
    expect(fs.existsSync(path.join(STREAMS_DIR, interrupted))).toBe(false);
    await until(() => resumedEncoder.jobs.has(queued));
    resumedEncoder.jobs.get(queued).finish();
    await until(() => resumedEncoder.jobs.has(interrupted));
    expect(movie(interrupted).transcodeJob).toMatchObject({ attempt: 2, enqueuedAt });
    resumedEncoder.jobs.get(interrupted).finish();
    await until(() => movie(interrupted).status === "ready");
  });

  test("backs off, caps retries, and lets an administrator requeue a retained source", async () => {
    let shouldFail = true;
    const queue = worker({
      async encode() {
        if (shouldFail) throw new Error("Encoder unavailable");
        return { durationSeconds: 12 };
      },
    });
    const id = upload(queue);
    queue.start();

    await until(() => movie(id).status === "failed");
    const failed = queue.snapshot().movies.find((entry) => entry.id === id);
    expect(failed).toMatchObject({ canRetry: true, attempt: 3, error: "Encoder unavailable" });
    expect(movie(id).transcodeJob.startedAt - movie(id).transcodeJob.enqueuedAt).toBeGreaterThanOrEqual(120);
    shouldFail = false;

    expect(queue.retry(id)).toBe(202);
    expect(queue.retry(id)).toBe(409);
    await until(() => movie(id).status === "ready");
    expect(movie(id).transcodeJob.attempt).toBe(1);
  });

  test("times out stuck encoders and marks invalid uploads terminal", async () => {
    const timedOut = controlledEncoder();
    const queue = worker({
      timeoutMs: 30,
      encode(input, stage, progress, { signal }) {
        if (path.basename(input, ".source") === invalid) {
          throw Object.assign(new Error("Invalid input"), { retryable: false });
        }
        return timedOut.encode(input, stage, progress, { signal });
      },
    });
    const invalid = upload(queue);
    const stuck = upload(queue);
    queue.start();

    await until(() => movie(stuck).status === "failed");
    expect(movie(stuck)).toMatchObject({ error: "Encoding exceeded the processing time limit.", transcodeJob: { attempt: 3 } });
    expect(movie(invalid)).toMatchObject({ status: "failed", transcodeJob: { attempt: 1 } });
    expect(queue.retry(invalid)).toBe(409);
    expect(fs.existsSync(path.join(SOURCES_DIR, sourceFilename(invalid)))).toBe(false);
    expect(fs.readdirSync(STAGING_DIR)).toEqual([]);
  });

  test("deleting queued and running jobs removes their input and cancels the encoder", async () => {
    const { jobs, encode } = controlledEncoder();
    const queue = worker({ encode });
    const active = upload(queue);
    const queued = upload(queue);
    queue.start();

    await until(() => jobs.has(active));
    expect(queue.delete(queued)).toBe(true);
    expect(queue.delete(active)).toBe(true);
    expect(jobs.get(active).signal.aborted).toBe(true);
    expect(jobs.has(queued)).toBe(false);
    await until(() => fs.readdirSync(STAGING_DIR).length === 0);
    expect(readCatalog()).toEqual([]);
    expect(fs.readdirSync(SOURCES_DIR)).toEqual([]);
    expect(fs.readdirSync(STREAMS_DIR)).toEqual([]);
  });
});
