import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";

const run = promisify(execFile);
const root = await mkdtemp(join(tmpdir(), "harstream-ai-check-"));
const secret = randomBytes(32).toString("hex");
Object.assign(process.env, {
  NODE_ENV: "test",
  HARSTREAM_DATA_DIR: join(root, "data"),
  HARSTREAM_STORAGE_DIR: join(root, "storage"),
  JWT_SECRET: secret,
  AI_BASE_URL: "http://127.0.0.1:11434/v1",
  AI_MODEL: process.env.AI_MODEL || "qwen3:4b-instruct",
  AI_API_KEY: "",
  AI_TIMEOUT_MS: "60000",
  VIDEO_AI_EMBED_MODEL: process.env.VIDEO_AI_EMBED_MODEL || "nomic-embed-text",
  WHISPER_MODEL_PATH: process.env.WHISPER_MODEL_PATH || join(homedir(), ".local/share/harstream/models/ggml-base.en.bin"),
  TMDB_API_KEY: "",
  LOG_LEVEL: "warn",
});

const fixture = join(root, "field-notes.mp4");
let server;
let stopJobs;
try {
  const first = join(root, "first.aiff");
  const second = join(root, "second.aiff");
  await run("say", ["-v", "Samantha", "-r", "150", "-o", first,
    "The greenhouse code is Cedar Seven. We stored the silver lantern in the western cabinet."]);
  await run("say", ["-v", "Samantha", "-r", "150", "-o", second,
    "The telescope session begins Thursday at seven forty-five in the evening. The meeting point is the north entrance."]);
  await run("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=0x152840:s=640x360:r=24",
    "-i", first, "-i", second,
    "-filter_complex", "[1:a]aresample=48000,adelay=1000:all=1[a];[2:a]aresample=48000,adelay=22000:all=1[b];[a][b]amix=inputs=2:duration=longest:normalize=0[aout]",
    "-map", "0:v:0", "-map", "[aout]", "-c:v", "libx264", "-c:a", "aac", "-shortest", fixture,
  ]);

  const { default: app } = await import("../app.js");
  const { transcodeQueue } = await import("../transcodeQueue.js");
  const { startVideoAiQueue, stopVideoAiQueue } = await import("../videoAiQueue.js");
  const { writeDB } = await import("../utils/db.js");
  const admin = { id: "ai-review-admin", name: "HarStream AI Reviewer", emailVerified: true, role: "admin" };
  const viewer = { id: "ai-review-viewer", emailVerified: true, role: "user" };
  assert.ok(writeDB("users.json", [admin, viewer]));
  const adminToken = jwt.sign(admin, secret, { expiresIn: "15m" });
  const viewerToken = jwt.sign(viewer, secret, { expiresIn: "15m" });
  stopJobs = () => Promise.all([transcodeQueue.stop(), stopVideoAiQueue()]);
  transcodeQueue.start();
  startVideoAiQueue();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;

  async function call(route, status, { token, data } = {}) {
    const upload = data instanceof FormData;
    const response = await fetch(origin + route, {
      method: data !== undefined ? "POST" : "GET",
      headers: { ...(token && { Authorization: "Bearer " + token }), ...(data !== undefined && !upload && { "Content-Type": "application/json" }) },
      body: upload ? data : data === undefined ? undefined : JSON.stringify(data),
      signal: AbortSignal.timeout(125_000),
    });
    const payload = await response.json();
    assert.equal(response.status, status, route + " " + JSON.stringify(payload));
    return payload;
  }

  async function ready(route, token) {
    for (let check = 0; check < 320; check += 1) {
      const state = await call(route, 200, { token });
      if (state.status === "ready") return;
      assert.notEqual(state.status, "failed", JSON.stringify(state));
      await delay(250);
    }
    assert.fail("Timed out waiting for " + route);
  }

  const form = new FormData();
  form.append("title", "HarStream AI Field Notes");
  form.append("overview", "Original synthetic dialogue about a greenhouse and a telescope session.");
  form.append("video", new Blob([await readFile(fixture)], { type: "video/mp4" }), "field-notes.mp4");
  const { movieId } = await call("/api/movies/upload", 202, { token: adminToken, data: form });
  await ready("/api/movies/" + movieId + "/transcode-status");

  const route = "/api/movies/" + movieId + "/video-ai";
  await call(route, 401);
  await call(route + "/index", 403, { token: viewerToken, data: {} });
  const question = "On which day and at what time does the telescope session start?";
  await call(route + "/ask", 409, { token: viewerToken, data: { question } });
  await call(route + "/index", 400, { token: adminToken, data: { vtt: "not a transcript" } });

  const indexStart = performance.now();
  await stopVideoAiQueue();
  await call(route + "/index", 202, { token: adminToken, data: {} });
  assert.equal((await call(route, 200, { token: viewerToken })).status, "queued");
  startVideoAiQueue();
  await ready(route, viewerToken);
  const indexMs = Math.round(performance.now() - indexStart);
  const answerStart = performance.now();
  const supported = await call(route + "/ask", 200, { token: viewerToken, data: { question } });
  const answerMs = Math.round(performance.now() - answerStart);
  assert.match(supported.answer || "", /Thursday/i);
  assert.match(supported.answer, /7[:.]45|seven.forty.five/i);
  assert.ok(supported.citations.some(({ seconds, quote }) => seconds >= 20 && /Thursday/i.test(quote)), JSON.stringify(supported));

  const recap = await call(route + "/ask", 200, { token: viewerToken, data: { mode: "recap", beforeSeconds: 12 } });
  assert.match(recap.answer || "", /greenhouse|lantern|cedar/i);
  assert.doesNotMatch(recap.answer, /telescope|thursday/i);
  assert.equal(recap.beforeSeconds, 12);
  assert.ok(recap.citations.length && recap.citations.every(({ seconds }) => seconds < 12));

  const hidden = await call(route + "/ask", 200, { token: viewerToken, data: { question, beforeSeconds: 12 } });
  assert.equal(hidden.answer, null);
  assert.deepEqual(hidden.citations, []);

  const unknown = await call(route + "/ask", 200, { token: viewerToken, data: { question: "What is the name of the narrator's dog?" } });
  assert.deepEqual({ answer: unknown.answer, citations: unknown.citations }, { answer: null, citations: [] });

  const imported = "WEBVTT\n\n00:00:05.000 --> 00:00:09.000\nThe spare signal beacon is packed in a violet pouch.\n";
  await call(route + "/index", 202, { token: adminToken, data: { vtt: imported } });
  await ready(route, viewerToken);
  const replacement = await call(route + "/ask", 200, { token: viewerToken, data: { question: "What color is the beacon pouch?" } });
  assert.match(replacement.answer || "", /violet/i);
  assert.ok(replacement.citations.some(({ seconds }) => seconds === 5), JSON.stringify(replacement));

  const general = await call("/api/chat", 200, { token: viewerToken, data: {
    message: "Compare Arrival and Interstellar for a quiet science-fiction movie night.",
  } });
  assert.equal(general.source, "model");
  assert.equal(general.intent, "COMPARE");
  assert.match(general.message, /Arrival.*116 min/);
  const followUp = await call("/api/chat", 200, { token: viewerToken, data: {
    conversationId: general.conversationId,
    message: "Which one is shorter?",
  } });
  assert.equal(followUp.conversationId, general.conversationId);
  assert.match(followUp.message, /Arrival is the shortest at 116 minutes/);

  console.log(JSON.stringify({ model: supported.model, embeddingModel: process.env.VIDEO_AI_EMBED_MODEL, indexMs, answerMs, supported, recap, hidden, unknown, replacement, harAiFollowUp: followUp.message }, null, 2));
  console.log("Live Whisper, embeddings, grounded answers, abstention, caption import, and HarAI chat passed.");
} finally {
  await stopJobs?.();
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
