import express from "express";
import { z } from "zod";
import { authenticateToken, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { movieIdParamSchema } from "../schemas/movieSchemas.js";
import { readCatalog } from "../transcodeQueue.js";
import { enqueueVideoIndex, getVideoIndex, videoAiStatus } from "../videoAiQueue.js";
import { answerVideoQuestion, videoAiConfig } from "../utils/videoAiModel.js";
import { maxVideoAiSeconds } from "../utils/videoTranscript.js";

const router = express.Router({ mergeParams: true });
const captionInput = z.object({ vtt: z.string().min(1).max(450_000).optional() });
const position = z.number().min(0).max(maxVideoAiSeconds);
const questionInput = z.union([
  z.object({ mode: z.literal("recap"), beforeSeconds: position }),
  z.object({ mode: z.literal("question").optional(), question: z.string().trim().min(3).max(500), beforeSeconds: position.optional() }),
]);
const answering = new Set();

router.use(validate({ params: movieIdParamSchema }));
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function findMovie(id) {
  return readCatalog().find((movie) => movie.id === id && movie.status === "ready" && movie.videoUrl);
}

router.get("/", authenticateToken, (req, res) => {
  if (!findMovie(req.params.id)) return res.status(404).json({ error: "Video not found." });
  const { status } = videoAiStatus(req.params.id);
  return res.json({ status });
});

router.post("/index", requireAdmin, validate({ body: captionInput }), (req, res) => {
  const movie = findMovie(req.params.id);
  if (!movie) return res.status(404).json({ error: "Video not found." });
  if (!videoAiConfig()) return res.status(503).json({ error: "Configure the answer and embedding models first." });
  try {
    enqueueVideoIndex(movie, req.body.vtt);
    return res.status(202).json(videoAiStatus(movie.id));
  } catch (error) {
    return res.status(error.code ? 500 : 400).json({ error: error.code ? "Could not save the transcript job." : error.message });
  }
});

router.post("/ask", authenticateToken, validate({ body: questionInput }), async (req, res) => {
  const { id } = req.params;
  const movie = findMovie(id);
  if (!movie) return res.status(404).json({ error: "Video not found." });
  const config = videoAiConfig();
  if (!config) return res.status(503).json({ error: "Video AI is unavailable." });
  if (videoAiStatus(id).status !== "ready") return res.status(409).json({ error: "This video’s transcript is not indexed yet." });
  const viewer = req.user.id;
  if (answering.has(viewer) || answering.size >= 4) {
    return res.status(429).json({ error: "HarAI is answering other questions. Try again shortly." });
  }
  const index = getVideoIndex(id);
  if (!index || index.embeddingKey !== config.embeddingKey) return res.status(409).json({ error: "This transcript needs to be indexed again." });

  const controller = new AbortController();
  const deadline = AbortSignal.any([controller.signal, AbortSignal.timeout(config.timeout * 2)]);
  const abort = () => controller.abort();
  res.once("close", abort);
  answering.add(viewer);
  try {
    const { question, beforeSeconds } = req.body;
    const cutoff = beforeSeconds === undefined ? undefined : Math.min(beforeSeconds, movie.durationSeconds || maxVideoAiSeconds);
    const result = await answerVideoQuestion(config, index, question, deadline, cutoff);
    if (!controller.signal.aborted) {
      if (!findMovie(id)) return res.status(404).json({ error: "Video not found." });
      res.json({ ...result, ...(cutoff !== undefined && { beforeSeconds: cutoff }) });
    }
  } catch {
    if (!controller.signal.aborted) res.status(503).json({ error: "The AI model couldn’t answer. Try again shortly." });
  } finally {
    answering.delete(viewer);
    res.off("close", abort);
  }
});

export default router;
