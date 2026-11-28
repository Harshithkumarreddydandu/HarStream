import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { STREAMS_DIR, VIDEO_AI_DIR } from "./config/storage.js";
import { readCatalog } from "./transcodeQueue.js";
import { logger } from "./utils/logger.js";
import { buildPassages, maxVideoAiSeconds, parseTranscript } from "./utils/videoTranscript.js";
import { embedText, videoAiConfig } from "./utils/videoAiModel.js";

const run = promisify(execFile);
const validId = /^[a-z\d_-]{1,100}$/i;
const batchSize = 16;
const pending = new Set(["queued", "indexing"]);
const localPlaylist = (id) => path.join(STREAMS_DIR, id, "stream_0.m3u8");
const folder = (id) => path.join(VIDEO_AI_DIR, id);
const statePath = (id) => path.join(folder(id), "state.json");
const indexPath = (id) => path.join(folder(id), "index.json");
const inputPath = (id) => path.join(folder(id), "captions.vtt");

let running = false;
let timer;
let active;

function readJson(filename) {
  try {
    return JSON.parse(fs.readFileSync(filename, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return null;
  }
}

function writeAtomic(filename, data) {
  const temporary = filename + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(temporary, data, { flag: "wx", mode: 0o600 });
    fs.renameSync(temporary, filename);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

const writeState = (id, data) => writeAtomic(statePath(id), JSON.stringify(data));
const isReadyMovie = (movie) => movie?.status === "ready" && Boolean(movie.videoUrl);

function whisperModel() {
  const filename = process.env.WHISPER_MODEL_PATH?.trim();
  return filename && fs.existsSync(filename) ? filename : null;
}

export function videoAiCapabilities() {
  const enabled = Boolean(videoAiConfig());
  return { enabled, transcription: enabled && Boolean(whisperModel()) };
}

export function videoAiStatus(id) {
  const config = videoAiConfig();
  if (!config) return { status: "disabled" };
  if (!validId.test(id)) return { status: "idle" };
  const state = readJson(statePath(id));
  if (!state) return { status: "idle" };
  if (state.status === "ready" && state.embeddingKey !== config.embeddingKey) return { status: "stale" };
  return {
    status: state.status,
    stage: state.stage ?? null,
    error: state.error ?? null,
    passages: state.passages ?? null,
  };
}

export function getVideoIndex(id) {
  return validId.test(id) ? readJson(indexPath(id)) : null;
}

function validateCues(cues, durationSeconds) {
  if (durationSeconds > 0 && cues.some(({ end }) => end > durationSeconds + 2)) {
    throw new Error("The transcript extends beyond this video's runtime.");
  }
  return buildPassages(cues);
}

export function enqueueVideoIndex(movie, vtt) {
  const id = movie.id;
  if (!validId.test(id) || !isReadyMovie(movie)) throw new Error("Choose a ready upload.");
  if (movie.durationSeconds > maxVideoAiSeconds) throw new Error("Video AI supports uploads up to three hours.");
  if (pending.has(videoAiStatus(id).status)) return;
  let source;
  if (vtt !== undefined) {
    validateCues(parseTranscript(vtt), movie.durationSeconds);
    fs.mkdirSync(folder(id), { recursive: true, mode: 0o700 });
    writeAtomic(inputPath(id), vtt);
    source = "captions";
  } else if (fs.existsSync(inputPath(id))) {
    source = "captions";
  } else if (whisperModel() && fs.existsSync(localPlaylist(id))) {
    source = "speech";
  } else {
    throw new Error("Upload a WebVTT transcript or configure Whisper for local uploads.");
  }

  fs.mkdirSync(folder(id), { recursive: true, mode: 0o700 });
  writeState(id, { status: "queued", source, queuedAt: Date.now() });
  wake();
}

async function transcribe(id, signal) {
  const model = whisperModel();
  if (!model) throw new Error("Whisper's model file is unavailable.");
  const scratch = fs.mkdtempSync(path.join(folder(id), "work-"));
  const wav = path.join(scratch, "audio.wav");
  const output = path.join(scratch, "captions");
  const input = localPlaylist(id);
  try {
    const options = { signal, killSignal: "SIGKILL", maxBuffer: 2 * 1024 * 1024 };
    const { stdout } = await run("ffprobe", [
      "-v", "error", "-protocol_whitelist", "file,crypto", "-select_streams", "a:0",
      "-show_entries", "stream=index", "-of", "csv=p=0", input,
    ], options);
    if (!stdout.trim()) throw new Error("This video has no audio track. Upload a WebVTT transcript.");
    await run("ffmpeg", [
      "-nostdin", "-v", "error", "-protocol_whitelist", "file,crypto", "-i", input,
      "-t", String(maxVideoAiSeconds), "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav,
    ], options);
    const executable = process.env.WHISPER_CLI?.trim() || "whisper-cli";
    await run(executable, [
      "-m", model, "-f", wav, "-l", process.env.WHISPER_LANGUAGE?.trim() || "en",
      "-t", "4", "-ovtt", "-of", output, "-np",
    ], options);
    return fs.readFileSync(output + ".vtt", "utf8");
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("A required media or Whisper command is unavailable.");
    if (error.cmd) {
      logger.warn("Video AI transcription command failed", { movieId: id, details: String(error.stderr || "").slice(-700) });
      throw new Error("Automatic transcription failed. Check the Whisper setup or upload captions.");
    }
    throw error;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

async function processIndex(movie, job, config, controller) {
  const id = movie.id;
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(45 * 60 * 1000)]);
  try {
    const state = { ...job, status: "indexing", stage: job.source === "speech" ? "speech" : "embeddings" };
    writeState(id, state);
    const vtt = job.source === "speech" ? await transcribe(id, signal) : fs.readFileSync(inputPath(id), "utf8");
    const passages = validateCues(parseTranscript(vtt), movie.durationSeconds);
    signal.throwIfAborted();

    if (job.source === "speech") writeAtomic(inputPath(id), vtt);
    writeState(id, { ...state, source: "captions", stage: "embeddings" });
    for (let offset = 0; offset < passages.length; offset += batchSize) {
      const batch = passages.slice(offset, offset + batchSize);
      const vectors = await embedText(config, batch.map(({ text }) => text), "document", signal);
      signal.throwIfAborted();
      batch.forEach((passage, index) => { passage.vector = vectors[index]; });
    }

    if (!isReadyMovie(readCatalog().find((entry) => entry.id === id))) return;
    writeAtomic(indexPath(id), JSON.stringify({ embeddingKey: config.embeddingKey, passages }));
    writeState(id, { ...job, status: "ready", source: "captions", embeddingKey: config.embeddingKey, passages: passages.length });
    logger.info("Video AI transcript indexed", { movieId: id, passages: passages.length });
  } catch (error) {
    if (controller.signal.aborted) return;
    const message = signal.aborted ? "Transcript indexing exceeded its time limit." : error.code ? "Transcript indexing could not complete." : error.message;
    writeState(id, { ...job, status: "failed", error: message });
    logger.warn("Video AI indexing failed", { movieId: id, error: message });
  }
}

function wake(delay = 0) {
  if (!running || active) return;
  clearTimeout(timer);
  timer = setTimeout(pump, delay);
  timer.unref();
}

function pump() {
  const config = videoAiConfig();
  if (!config || !running || active) return;
  try {
    const candidates = readCatalog().filter(isReadyMovie).filter(({ id }) => validId.test(id))
      .map((movie) => ({ movie, job: readJson(statePath(movie.id)) }))
      .filter(({ job }) => pending.has(job?.status))
      .sort((first, second) => first.job.queuedAt - second.job.queuedAt);
    const next = candidates[0];
    if (!next) return;
    const controller = new AbortController();
    active = { id: next.movie.id, controller };
    active.work = processIndex(next.movie, next.job, config, controller).catch((error) => {
      logger.error("Could not persist video AI job state", { movieId: next.movie.id, error: error.message });
      return new Promise((resolve) => setTimeout(resolve, 2000));
    }).finally(() => {
      active = null;
      wake();
    });
  } catch (error) {
    logger.error("Could not read video AI jobs", { error: error.message });
    wake(2000);
  }
}

export function startVideoAiQueue() {
  running = true;
  // Scratch files belong to earlier processes. Job state and captions remain available for recovery.
  for (const id of fs.readdirSync(VIDEO_AI_DIR)) {
    if (!validId.test(id) || !fs.statSync(folder(id)).isDirectory()) continue;
    for (const entry of fs.readdirSync(folder(id))) {
      if (entry.startsWith("work-")) fs.rmSync(path.join(folder(id), entry), { recursive: true, force: true });
    }
  }
  wake();
}

export async function stopVideoAiQueue() {
  running = false;
  clearTimeout(timer);
  active?.controller.abort();
  await active?.work;
}

export function removeVideoIndex(id) {
  if (!validId.test(id)) return;
  if (active?.id === id) active.controller.abort();
  try {
    fs.rmSync(folder(id), { recursive: true, force: true });
  } catch (error) {
    logger.warn("Could not remove video AI files", { movieId: id, error: error.message });
  }
}
