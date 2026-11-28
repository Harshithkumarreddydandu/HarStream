import { frontendOrigins } from "./config/runtime.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import { UPLOADS_DIR, STREAMS_DIR } from "./config/storage.js";

import authRouter from "./routes/auth.js";
import moviesRouter from "./routes/movies.js";
import userRouter from "./routes/user.js";
import analyticsRouter from "./routes/analytics.js";
import searchRouter from "./routes/search.js";
import recommendationsRouter from "./routes/recommendations.js";
import adminRouter from "./routes/admin.js";
import chatRouter from "./routes/chat.js";
import videoAiRouter from "./routes/videoAi.js";
import { logApiRequest, logError } from "./utils/logger.js";
import { connectMongoDB, DATA_DIR, isMongoDBConnected } from "./utils/db.js";
import { getRedisClient } from "./utils/cache.js";

connectMongoDB();


const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Enable CORS
app.use(
  cors({
    origin: frontendOrigins,
    credentials: true,
  })
);

// Basic rate limiting (skip during tests)
if (process.env.NODE_ENV !== "test") {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    skip: (req) => req.method === "GET" && /^\/admin\/transcoding\/?$/i.test(req.path),
  });
  app.use("/api", limiter);
}

// Cookie parser for refresh token handling
app.use(cookieParser());

app.use("/api/movies/:id/video-ai/index", express.json({ limit: "512kb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use(logApiRequest);

// Setup storage directories
fs.mkdirSync(DATA_DIR, { recursive: true });

// Seed Initial Database Files if not present
const seedFile = (filename, defaultData) => {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
  }
};

seedFile("users.json", []);
seedFile("movies.json", []);
seedFile("history.json", []);
seedFile("watchlist.json", []);
seedFile("analytics.json", []);
seedFile("chat-history.json", []);

// Serve Static Uploads and Transcoded Streams
const mediaPolicy = helmet.crossOriginResourcePolicy({ policy: "cross-origin" });
app.use("/uploads", mediaPolicy, express.static(UPLOADS_DIR));
app.use("/streams", mediaPolicy, express.static(STREAMS_DIR, {
  setHeaders(res, filename) {
    if (filename.endsWith(".m3u8")) res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
    if (filename.endsWith(".ts")) res.setHeader("Content-Type", "video/mp2t");
  },
}));

// Health Check Endpoint
app.get("/api/health", async (req, res) => {
  const isMongo = isMongoDBConnected();
  const redisClient = await getRedisClient().catch(() => null);
  const isRedis = Boolean(redisClient?.isReady);
  const production = process.env.NODE_ENV === "production";
  const degraded = production && (!isRedis || (Boolean(process.env.MONGODB_URI) && !isMongo));

  res.status(degraded ? 503 : 200).json({
    status: degraded ? "degraded" : "ok",
    server: "running",
    database: isMongo ? "mongodb_connected" : "json_storage_active",
    redis: isRedis ? "connected" : "offline_in_memory_fallback",
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/api/movies/:id/video-ai", videoAiRouter);
app.use("/api/movies", moviesRouter);
app.use("/api/user", userRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/search", searchRouter);
app.use("/api/recommendations", recommendationsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/chat", chatRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.too.large") return res.status(413).json({ error: "The request is too large." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body." });
  logError(err, {
    url: req.url,
    method: req.method,
    userId: req.user?.id,
  });

  res.status(500).json({ error: "Internal Server Error" });
});

export default app;
