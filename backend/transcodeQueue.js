import fs from "node:fs";
import path from "node:path";
import { publicBaseUrl } from "./config/runtime.js";
import { SOURCES_DIR, STAGING_DIR, STREAMS_DIR, UPLOADS_DIR } from "./config/storage.js";
import { transcodeVideo } from "./transcoder.js";
import { invalidateCache } from "./utils/cache.js";
import { readDB, writeDB } from "./utils/db.js";
import { logger } from "./utils/logger.js";

const movieIdPattern = /^[\w-]+$/;
const maxAttempts = 3;
const cachePattern = "cache:/api/movies*";

function setting(name, defaultValue, min, max) {
  const value = Number(process.env[name] ?? defaultValue);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}.`);
  }
  return value;
}

export const sourceFilename = (id) => `${id}.source`;
const sourcePath = (id) => path.join(SOURCES_DIR, sourceFilename(id));
const streamPath = (id) => path.join(STREAMS_DIR, id);
export const readCatalog = () => readDB("movies.json", { strict: true });

function saveCatalog(movies) {
  if (!writeDB("movies.json", movies)) throw new Error("Could not persist the movie catalog.");
}

function removeMedia(filename, recursive = false) {
  try {
    fs.rmSync(filename, { force: true, recursive });
  } catch (error) {
    logger.error("Could not remove media", { filename, error: error.message });
  }
}

function queueMovie(movie, now, attempt = 0) {
  movie.status = "queued";
  movie.videoUrl = "";
  movie.transcodeProgress = 0;
  movie.error = null;
  movie.updatedAt = new Date(now).toISOString();
  movie.transcodeJob = {
    posterFilename: movie.transcodeJob?.posterFilename ?? null,
    enqueuedAt: now,
    runAfter: now,
    attempt,
  };
}

function removeJobFromMovie(movie) {
  const { transcodeJob, ...publicMovie } = movie;
  return publicMovie;
}

export function createTranscodeQueue({
  encode = transcodeVideo,
  concurrency = setting("TRANSCODE_CONCURRENCY", 1, 1, 4),
  timeoutMs = setting("TRANSCODE_TIMEOUT_MS", 3_600_000, 1000, 86_400_000),
  retryDelayMs = 5000,
} = {}) {
  const active = new Map();
  let running = false;
  let timer;

  function wake(delay = 0) {
    clearTimeout(timer);
    if (!running) return;
    timer = setTimeout(pump, delay);
    timer.unref();
  }

  function recoverInterrupted(movies) {
    const interrupted = movies.filter((movie) => movie.status === "transcoding" && !active.has(movie.id));
    if (!interrupted.length) return;

    const now = Date.now();
    for (const movie of interrupted) {
      const job = movie.transcodeJob;
      const hasSource = Boolean(job && movieIdPattern.test(movie.id) && fs.existsSync(sourcePath(movie.id)));
      if (hasSource && job.attempt < maxAttempts) {
        queueMovie(movie, now, job.attempt);
        movie.transcodeJob.enqueuedAt = job.enqueuedAt;
        movie.error = "Encoding was interrupted. Waiting to restart.";
      } else {
        movie.status = "failed";
        movie.videoUrl = "";
        movie.transcodeProgress = 0;
        movie.updatedAt = new Date(now).toISOString();
        movie.error = hasSource ? "Encoding was interrupted too many times." : "The original upload is unavailable. Upload the video again.";
        if (job) Object.assign(job, { finishedAt: now, retryable: hasSource });
      }
      if (movieIdPattern.test(movie.id)) removeMedia(streamPath(movie.id), true);
      logger.info("Recovered interrupted transcode", { movieId: movie.id, status: movie.status });
    }
    saveCatalog(movies);
    void invalidateCache(cachePattern);
  }

  function pump() {
    try {
      const movies = readCatalog();
      recoverInterrupted(movies);
      const queued = movies.filter((movie) => movie.status === "queued" && movie.transcodeJob)
        .sort((first, second) => first.transcodeJob.runAfter - second.transcodeJob.runAfter);

      for (const movie of queued) {
        if (active.size >= concurrency) break;
        const job = movie.transcodeJob;
        const now = Date.now();
        if (job.runAfter > now) {
          wake(job.runAfter - now);
          break;
        }

        movie.status = "transcoding";
        movie.transcodeProgress = 0;
        movie.error = null;
        movie.updatedAt = new Date(now).toISOString();
        job.attempt += 1;
        job.startedAt = now;
        delete job.finishedAt;
        delete job.retryable;
        saveCatalog(movies);

        const execution = { controller: new AbortController(), progress: 0 };
        active.set(movie.id, execution);
        execution.done = Promise.resolve().then(() => run(movie.id, execution)).catch((error) => {
          logger.error("Could not record transcode result", { movieId: movie.id, error: error.message });
        }).finally(() => {
          active.delete(movie.id);
          wake();
        });
      }
    } catch (error) {
      logger.error("Could not dispatch transcode jobs", { error: error.message });
      wake(2000);
    }
  }

  async function run(id, execution) {
    const { controller } = execution;
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = AbortSignal.any([controller.signal, timeout]);
    let stage;
    let result;
    let failure;

    try {
      signal.throwIfAborted();
      if (!fs.existsSync(sourcePath(id))) {
        throw Object.assign(new Error("The original upload is unavailable. Upload the video again."), { retryable: false });
      }
      stage = fs.mkdtempSync(path.join(STAGING_DIR, `${id}-`));
      result = await encode(sourcePath(id), stage, (progress) => {
        execution.progress = Math.min(progress, 99);
      }, { signal });
    } catch (error) {
      failure = error;
    }

    try {
      if (controller.signal.aborted) return;
      const movies = readCatalog();
      const movie = movies.find((entry) => entry.id === id);
      if (!movie) return;
      const job = movie.transcodeJob;
      const now = Date.now();
      if (timeout.aborted) failure = new Error("Encoding exceeded the processing time limit.");

      if (!failure) {
        try {
          fs.rmSync(streamPath(id), { recursive: true, force: true });
          fs.renameSync(stage, streamPath(id));
        } catch (error) {
          logger.error("Could not publish HLS output", { movieId: id, error: error.message });
          failure = new Error("Could not publish the stream.");
        }
      }

      movie.updatedAt = new Date(now).toISOString();
      job.finishedAt = now;
      if (failure) {
        job.retryable = failure.retryable !== false;
        movie.error = failure.retryable === false || !failure.code
          ? failure.message
          : "Could not process the upload.";
        if (job.retryable && job.attempt < maxAttempts) {
          movie.status = "queued";
          job.runAfter = now + retryDelayMs * (2 ** (job.attempt - 1));
        } else {
          movie.status = "failed";
        }
      } else {
        movie.status = "ready";
        movie.transcodeProgress = 100;
        movie.durationSeconds = result.durationSeconds;
        movie.videoUrl = `${publicBaseUrl}/streams/${id}/master.m3u8`;
      }

      saveCatalog(movies);
      if (!failure || !job.retryable) removeMedia(sourcePath(id));
      void invalidateCache(cachePattern);
      logger.info("Transcode attempt finished", {
        movieId: id,
        status: movie.status,
        attempt: job.attempt,
        processingMs: now - job.startedAt,
        error: movie.error,
      });
    } finally {
      if (stage) removeMedia(stage, true);
    }
  }

  function status(movie) {
    return {
      status: movie.status,
      progress: active.get(movie.id)?.progress ?? movie.transcodeProgress ?? 0,
      error: movie.error || null,
    };
  }

  return {
    start() {
      if (running) return;
      const movies = readCatalog();
      recoverInterrupted(movies);
      for (const filename of fs.readdirSync(STAGING_DIR)) removeMedia(path.join(STAGING_DIR, filename), true);
      const retainedSources = new Set(movies.filter((movie) => movie.transcodeJob && (
        movie.status === "queued" || (movie.status === "failed" && movie.transcodeJob.retryable)
      )).map((movie) => sourceFilename(movie.id)));
      for (const filename of fs.readdirSync(SOURCES_DIR)) {
        if (filename.endsWith(".source") && !retainedSources.has(filename)) removeMedia(path.join(SOURCES_DIR, filename));
      }
      running = true;
      wake();
    },

    async stop() {
      running = false;
      clearTimeout(timer);
      const executions = [...active.values()];
      for (const { controller } of executions) controller.abort();
      await Promise.all(executions.map(({ done }) => done));
    },

    add(movie, posterFilename) {
      const movies = readCatalog();
      movie.transcodeJob = { posterFilename };
      queueMovie(movie, Date.now());
      movies.push(movie);
      saveCatalog(movies);
      wake();
      void invalidateCache(cachePattern);
      return removeJobFromMovie(movie);
    },

    retry(id) {
      const movies = readCatalog();
      const movie = movies.find((entry) => entry.id === id);
      if (!movie) return 404;
      if (movie.status !== "failed" || !movie.transcodeJob?.retryable || !fs.existsSync(sourcePath(id))) return 409;
      queueMovie(movie, Date.now());
      saveCatalog(movies);
      wake();
      void invalidateCache(cachePattern);
      return 202;
    },

    delete(id) {
      const movies = readCatalog();
      const movie = movies.find((entry) => entry.id === id);
      if (!movie || !movieIdPattern.test(id)) return false;
      saveCatalog(movies.filter((entry) => entry.id !== id));
      active.get(id)?.controller.abort();
      removeMedia(sourcePath(id));
      removeMedia(streamPath(id), true);
      const poster = movie.transcodeJob?.posterFilename;
      if (poster?.startsWith(`${id}.`) && path.basename(poster) === poster) removeMedia(path.join(UPLOADS_DIR, poster));
      void invalidateCache(cachePattern);
      return true;
    },

    publicMovie(movie) {
      return { ...removeJobFromMovie(movie), transcodeProgress: status(movie).progress };
    },

    status,

    snapshot() {
      const counts = { queued: 0, transcoding: 0, ready: 0, failed: 0 };
      const movies = readCatalog().map((movie) => {
        if (Object.hasOwn(counts, movie.status)) counts[movie.status] += 1;
        const job = movie.transcodeJob;
        const processingMs = job?.finishedAt && job.startedAt ? job.finishedAt - job.startedAt : null;
        return {
          ...removeJobFromMovie(movie),
          ...status(movie),
          attempt: job?.attempt ?? null,
          retryAt: movie.status === "queued" && job?.attempt ? new Date(job.runAfter).toISOString() : null,
          canRetry: movie.status === "failed" && Boolean(job?.retryable && movieIdPattern.test(movie.id) && fs.existsSync(sourcePath(movie.id))),
          queueWaitMs: job?.startedAt ? job.startedAt - job.enqueuedAt : null,
          processingMs,
        };
      });
      return { concurrency, maxAttempts, counts, movies };
    },
  };
}

export const transcodeQueue = createTranscodeQueue();
