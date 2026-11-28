import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import StreamableMovie from "../models/StreamableMovie.js";
import WatchlistItem from "../models/WatchlistItem.js";
import PlaybackProgress from "../models/PlaybackProgress.js";
import AnalyticsEvent from "../models/AnalyticsEvent.js";
import AIConversation from "../models/AIConversation.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DATA_DIR = path.resolve(process.env.HARSTREAM_DATA_DIR || path.join(__dirname, "../data"));

let isMongoConnected = false;

export async function connectMongoDB() {
  if (process.env.NODE_ENV === "test") return false;
  if (isMongoConnected) return true;

  const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/harstream";

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2000,
    });
    isMongoConnected = true;
    console.log("🍃 MongoDB connected successfully");
    await seedJsonToMongo();
    return true;
  } catch (error) {
    isMongoConnected = false;
    // Keep server running with JSON storage fallback if MongoDB is not running locally
    return false;
  }
}

export function isMongoDBConnected() {
  return isMongoConnected && mongoose.connection.readyState === 1;
}

export async function seedJsonToMongo() {
  if (!isMongoDBConnected()) return;

  try {
    const usersJson = readDB("users.json");
    if (usersJson.length > 0 && (await User.countDocuments()) === 0) {
      await User.insertMany(usersJson);
      console.log(`🌱 Migrated ${usersJson.length} users to MongoDB`);
    }

    const moviesJson = readDB("movies.json");
    if (moviesJson.length > 0 && (await StreamableMovie.countDocuments()) === 0) {
      await StreamableMovie.insertMany(moviesJson);
      console.log(`🌱 Migrated ${moviesJson.length} streamable movies to MongoDB`);
    }

    const watchlistJson = readDB("watchlist.json");
    if (watchlistJson.length > 0 && (await WatchlistItem.countDocuments()) === 0) {
      await WatchlistItem.insertMany(watchlistJson);
      console.log(`🌱 Migrated ${watchlistJson.length} watchlist items to MongoDB`);
    }

    const historyJson = readDB("history.json");
    if (historyJson.length > 0 && (await PlaybackProgress.countDocuments()) === 0) {
      await PlaybackProgress.insertMany(historyJson);
      console.log(`🌱 Migrated ${historyJson.length} playback progress records to MongoDB`);
    }
  } catch (err) {
    console.error("Migration seed error:", err);
  }
}

export function readDB(filename, { strict = false } = {}) {
  try {
    const filePath = path.join(DATA_DIR, filename);
    const data = fs.readFileSync(filePath, "utf-8");
    const records = JSON.parse(data);
    if (!Array.isArray(records)) throw new Error(`Expected an array in ${filename}`);
    return records;
  } catch (error) {
    if (error.code === "ENOENT" && !strict) return [];
    if (strict) throw error;
    console.error(`Error reading database file ${filename}:`, error);
    return [];
  }
}

export function writeDB(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), { flag: "wx", mode: 0o600 });
    fs.renameSync(tempPath, filePath);
    return true;
  } catch (error) {
    try { fs.rmSync(tempPath, { force: true }); } catch { /* Preserve the original error. */ }
    console.error(`Error writing database file ${filename}:`, error);
    return false;
  }
}

export default {
  connectMongoDB,
  isMongoDBConnected,
  readDB,
  writeDB,
};
