import express from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { publicBaseUrl } from "../config/runtime.js";
import { SOURCES_DIR, STREAMS_DIR, UPLOADS_DIR } from "../config/storage.js";
import { readCatalog, sourceFilename, transcodeQueue } from "../transcodeQueue.js";
import { removeVideoIndex } from "../videoAiQueue.js";
import { requireAdmin } from "../middleware/auth.js";
import { cacheMiddleware } from "../utils/cache.js";
import { logger } from "../utils/logger.js";
import { validate } from "../middleware/validate.js";
import { movieIdParamSchema, movieUploadSchema } from "../schemas/movieSchemas.js";

const router = express.Router();

const videoExtensions = new Set([".mp4", ".m4v", ".mov", ".webm", ".mkv", ".avi", ".mpeg", ".mpg", ".ogv", ".3gp", ".ts"]);
const posterExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

const storage = multer.diskStorage({
  destination: (_req, file, callback) => {
    callback(null, file.fieldname === "poster" ? UPLOADS_DIR : SOURCES_DIR);
  },
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, file.fieldname === "poster" ? req.movieId + extension : sourceFilename(req.movieId));
  },
});

const uploadFields = multer({
  storage,
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const isPoster = file.fieldname === "poster";
    if (!(isPoster ? posterExtensions : videoExtensions).has(extension)) {
      return callback(new Error(isPoster ? "Unsupported poster format." : "Unsupported video format."));
    }
    callback(null, true);
  },
  limits: { fileSize: 200 * 1024 * 1024, files: 2, fields: 5 },
}).fields([{ name: "video", maxCount: 1 }, { name: "poster", maxCount: 1 }]);

function receiveMovieFiles(req, res, next) {
  req.movieId = randomUUID();
  uploadFields(req, res, (error) => {
    if (error) return res.status(400).json({ error: error.message });
    next();
  });
}

function cleanRejectedUpload(files) {
  for (const { path: filename } of Object.values(files || {}).flat()) {
    try {
      fs.rmSync(filename, { force: true });
    } catch (error) {
      logger.error("Could not remove rejected upload", { error: error.message, filename });
    }
  }
}

function publicMovie(movie) {
  const result = transcodeQueue.publicMovie(movie);
  if (movie.durationSeconds || movie.status !== "ready" || !/^[\w-]+$/.test(movie.id)) return result;
  try {
    const playlist = fs.readFileSync(path.join(STREAMS_DIR, movie.id, "stream_0.m3u8"), "utf8");
    const durationSeconds = [...playlist.matchAll(/^#EXTINF:([\d.]+)/gm)]
      .reduce((total, match) => total + Number(match[1]), 0);
    if (durationSeconds > 0) result.durationSeconds = durationSeconds;
  } catch {
    // Older records may reference media stored outside this instance.
  }
  return result;
}

router.get("/", cacheMiddleware(60), (_req, res) => {
  res.json(readCatalog().map(publicMovie));
});

router.get("/:id", validate({ params: movieIdParamSchema }), (req, res) => {
  const movie = readCatalog().find(({ id }) => id === req.params.id);
  if (!movie) return res.status(404).json({ error: "Movie not found" });
  res.json(publicMovie(movie));
});

router.get("/:id/transcode-status", validate({ params: movieIdParamSchema }), (req, res) => {
  res.set("Cache-Control", "no-store");
  const movie = readCatalog().find(({ id }) => id === req.params.id);
  if (!movie) return res.status(404).json({ error: "Movie not found" });
  res.json(transcodeQueue.status(movie));
});

router.post("/upload", requireAdmin, receiveMovieFiles, (req, res, next) => {
  const fields = movieUploadSchema.safeParse(req.body);
  if (!fields.success || !req.files?.video?.length) {
    cleanRejectedUpload(req.files);
    return res.status(400).json({ error: fields.error?.issues[0].message || "A video file is required." });
  }

  const { title, overview, releaseYear, genres, cast } = fields.data;
  const id = req.movieId;
  const poster = req.files.poster?.[0];
  const posterUrl = poster
    ? `${publicBaseUrl}/uploads/${poster.filename}`
    : "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500";
  const movie = {
    id,
    title,
    overview,
    releaseYear: releaseYear || new Date().getFullYear().toString(),
    genres: genres ? genres.split(",").map((genre) => genre.trim()) : ["Custom"],
    cast: cast ? cast.split(",").map((name) => name.trim()) : [],
    poster_path: posterUrl,
    backdrop_path: posterUrl,
    createdAt: new Date().toISOString(),
  };

  let queued;
  try {
    queued = transcodeQueue.add(movie, poster?.filename);
  } catch (error) {
    cleanRejectedUpload(req.files);
    return next(error);
  }

  res.location(`/api/movies/${id}/transcode-status`).status(202).json({
    success: true,
    message: "Upload saved and queued for encoding.",
    movieId: id,
    movie: queued,
  });
});

router.post("/:id/retry-transcode", requireAdmin, validate({ params: movieIdParamSchema }), (req, res) => {
  const status = transcodeQueue.retry(req.params.id);
  if (status === 404) return res.status(404).json({ error: "Movie not found." });
  if (status === 409) return res.status(409).json({ error: "This upload cannot be retried." });
  res.location(`/api/movies/${req.params.id}/transcode-status`).status(202).json({ status: "queued" });
});

router.delete("/:id", requireAdmin, (req, res) => {
  if (!transcodeQueue.delete(req.params.id)) return res.status(404).json({ error: "Movie not found" });
  removeVideoIndex(req.params.id);
  res.json({ success: true, message: "Movie deleted successfully" });
});

export default router;
