import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { arch, cpus, platform, tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";

const run = promisify(execFile);
const root = await mkdtemp(join(tmpdir(), "harstream-media-check-"));
const storage = join(root, "storage");
const jwtSecret = randomBytes(32).toString("hex");
Object.assign(process.env, {
  NODE_ENV: "test",
  HARSTREAM_DATA_DIR: join(root, "data"),
  HARSTREAM_STORAGE_DIR: storage,
  JWT_SECRET: jwtSecret,
  LOG_LEVEL: process.env.LOG_LEVEL || "warn",
  TRANSCODE_CONCURRENCY: "1",
  TRANSCODE_TIMEOUT_MS: "60000",
});

const heights = [480, 720, 1080];
const clipSeconds = 12;
const clipCount = 3;
const adminToken = jwt.sign({ id: "media-test-admin", role: "admin" }, jwtSecret, { expiresIn: "5m" });
const userToken = jwt.sign({ id: "media-test-user", role: "user" }, jwtSecret, { expiresIn: "5m" });

let server;
let queue;
const stopProbe = new AbortController();
let probe;
try {
  const fixture = join(root, "fixture.mp4");
  await run("ffmpeg", [
    "-hide_banner", "-loglevel", "error",
    "-f", "lavfi", "-i", "testsrc2=size=640x360:rate=24",
    "-f", "lavfi", "-i", "sine=frequency=550",
    "-t", String(clipSeconds), "-c:v", "libx264", "-threads:v", "2", "-c:a", "aac", fixture,
  ]);
  const video = await readFile(fixture);

  const { default: app } = await import("../app.js");
  ({ transcodeQueue: queue } = await import("../transcodeQueue.js"));
  const { writeDB } = await import("../utils/db.js");
  const admin = { id: "media-test-admin", role: "admin", emailVerified: true };
  assert.equal(writeDB("users.json", [admin]), true);
  queue.start();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;

  async function call(path, expectedStatus, { token, method, body, signal } = {}) {
    const response = await fetch(origin + path, {
      method,
      body,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (response.status !== expectedStatus) {
      assert.fail(`${method || "GET"} ${path} returned ${response.status}, expected ${expectedStatus}. ${await response.text()}`);
    }
    return response;
  }

  async function upload(name, data, { title = name, token = adminToken, status = 202 } = {}) {
    const form = new FormData();
    form.append("title", title);
    form.append("overview", "Synthetic footage for testing the HLS pipeline.");
    form.append("video", new Blob([data], { type: "video/mp4" }), "fixture.mp4");
    const startedAt = performance.now();
    const response = await call("/api/movies/upload", status, { token, method: "POST", body: form });
    return {
      elapsedMs: performance.now() - startedAt,
      data: await response.json(),
      location: response.headers.get("location"),
    };
  }

  const readQueue = async () => (await call("/api/admin/transcoding", 200, { token: adminToken })).json();
  await call("/api/admin/transcoding", 401);
  await call("/api/admin/transcoding", 403, { token: userToken });
  await upload("Unauthorized upload", video, { token: userToken, status: 403 });
  await upload("Missing title", video, { title: " ", status: 400 });
  assert.deepEqual(await readdir(join(storage, "sources")), []);

  const probeLatencies = [];
  async function measureHealth() {
    while (!stopProbe.signal.aborted) {
      const startedAt = performance.now();
      try {
        const response = await call("/api/health", 200, { signal: stopProbe.signal });
        await response.arrayBuffer();
        probeLatencies.push(performance.now() - startedAt);
        await delay(25, undefined, { signal: stopProbe.signal });
      } catch (error) {
        if (!stopProbe.signal.aborted) throw error;
      }
    }
  }

  probe = measureHealth();
  // The probe is awaited after the batch. Keep early failures attached to the promise until then.
  probe.catch(() => {});
  const batchStart = performance.now();
  const uploads = await Promise.all(Array.from({ length: clipCount }, (_, i) => upload(`Benchmark clip ${i + 1}`, video)));
  for (const { data, location } of uploads) {
    assert.equal(data.movie.status, "queued");
    assert.equal(data.movie.videoUrl, "");
    assert.equal(data.movie.transcodeJob, undefined);
    assert.equal(location, `/api/movies/${data.movieId}/transcode-status`);
  }

  let sawQueuePressure = false;
  const deadlines = performance.now() + 120_000;
  let snapshot;
  while (performance.now() < deadlines) {
    snapshot = await readQueue();
    assert.ok(snapshot.counts.transcoding <= 1, "Concurrency limit was exceeded.");
    assert.equal(snapshot.counts.failed, 0, JSON.stringify(snapshot.movies));
    if (!sawQueuePressure && snapshot.counts.queued && snapshot.counts.transcoding === 1) {
      sawQueuePressure = true;
      const waiting = snapshot.movies.find((entry) => entry.status === "queued");
      await (await call(`/streams/${waiting.id}/master.m3u8`, 404)).arrayBuffer();
      await (await call(`/sources/${waiting.id}.source`, 404)).arrayBuffer();
    }
    if (snapshot.counts.ready === clipCount) break;
    await delay(50);
  }
  const batchMs = performance.now() - batchStart;
  stopProbe.abort();
  await probe;
  assert.ok(sawQueuePressure, "The batch did not exercise the queue.");
  assert.equal(snapshot?.counts.ready, clipCount, "Timed out waiting for encoding.");
  assert.deepEqual(await readdir(join(storage, "sources")), []);
  assert.deepEqual(await readdir(join(storage, "staging")), []);

  let validatedSegments = 0;
  for (const { data, location } of uploads) {
    const status = await (await call(location, 200)).json();
    assert.deepEqual(status, { status: "ready", progress: 100, error: null });
    const movie = await (await call(`/api/movies/${data.movieId}`, 200)).json();
    assert.equal(movie.durationSeconds, clipSeconds);
    assert.equal(movie.transcodeJob, undefined);
    const streamPath = new URL(movie.videoUrl).pathname;
    const streamDir = streamPath.slice(0, streamPath.lastIndexOf("/") + 1);
    const response = await call(streamPath, 200);
    assert.match(response.headers.get("content-type"), /^application\/vnd\.apple\.mpegurl/i);
    const master = await response.text();
    assert.deepEqual([...master.matchAll(/RESOLUTION=\d+x(\d+)/g)].map((match) => Number(match[1])), heights);
    const variants = master.match(/^stream_\d+\.m3u8$/gm);
    assert.equal(variants?.length, heights.length);

    for (const variant of variants) {
      const playlist = await (await call(streamDir + variant, 200)).text();
      assert.match(playlist, /#EXT-X-ENDLIST/);
      const segments = playlist.match(/^stream_\d+_\d+\.ts$/gm);
      assert.equal(segments?.length, 2);
      for (const segment of segments) {
        const segmentResponse = await call(streamDir + segment, 200);
        assert.match(segmentResponse.headers.get("content-type"), /^video\/mp2t/i);
        const bytes = new Uint8Array(await segmentResponse.arrayBuffer());
        assert.ok(bytes.length > 188 && bytes[0] === 0x47, "Expected MPEG transport stream packets.");
        validatedSegments += 1;
      }
    }
  }

  const invalid = await upload("Corrupt clip", Buffer.from("not a video"));
  let failed;
  for (let check = 0; check < 100; check += 1) {
    const current = (await readQueue()).movies.find((entry) => entry.id === invalid.data.movieId);
    if (current.status === "failed") {
      failed = current;
      break;
    }
    await delay(50);
  }
  assert.ok(failed, "Invalid media did not reach a terminal status.");
  assert.equal(failed.attempt, 1);
  assert.equal(failed.canRetry, false);
  const retryPath = `/api/movies/${failed.id}/retry-transcode`;
  await (await call(retryPath, 403, { token: userToken, method: "POST" })).arrayBuffer();
  await (await call(retryPath, 409, { token: adminToken, method: "POST" })).arrayBuffer();

  const deletePath = `/api/movies/${uploads[0].data.movieId}`;
  await (await call(deletePath, 200, { token: adminToken, method: "DELETE" })).arrayBuffer();
  await (await call(deletePath, 404)).arrayBuffer();
  await (await call(`/streams/${uploads[0].data.movieId}/master.m3u8`, 404)).arrayBuffer();

  assert.equal(writeDB("users.json", [{ ...admin, role: "user" }]), true);
  await (await call("/api/admin/transcoding", 403, { token: adminToken })).arrayBuffer();

  function percentile(samples, fraction) {
    assert.ok(samples.length);
    const sorted = [...samples].sort((a, b) => a - b);
    return Number(sorted[Math.ceil(sorted.length * fraction) - 1].toFixed(2));
  }
  const { stdout: version } = await run("ffmpeg", ["-version"]);
  console.log(JSON.stringify({
    host: `${platform()} ${arch()} · ${cpus()[0]?.model}`,
    node: process.version,
    ffmpeg: version.split("\n")[0],
    workload: { clips: clipCount, clipSeconds, concurrency: 1, renditionHeights: heights },
    uploadMedianMs: percentile(uploads.map(({ elapsedMs }) => elapsedMs), 0.5),
    batchReadyMs: Math.round(batchMs),
    encodingMedianMs: percentile(snapshot.movies.map(({ processingMs }) => processingMs), 0.5),
    healthSamples: probeLatencies.length,
    healthP95Ms: percentile(probeLatencies, 0.95),
    validatedSegments,
  }, null, 2));
  console.log("Media pipeline passed real upload, concurrent queueing, HLS delivery, rejection, and deletion checks.");
} finally {
  stopProbe.abort();
  await probe?.catch(() => {});
  await queue?.stop();
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
