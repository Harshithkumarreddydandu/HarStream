import express from "express";
import rateLimit from "express-rate-limit";
import { readDB, writeDB } from "../utils/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { invalidateCache } from "../utils/cache.js";
import { readCatalog, transcodeQueue } from "../transcodeQueue.js";
import { UPLOADS_DIR, STREAMS_DIR } from "../config/storage.js";
import { existsSync } from "node:fs";
import { videoAiCapabilities, videoAiStatus } from "../videoAiQueue.js";

const router = express.Router();

const monitorLimit = rateLimit({
  windowMs: 60_000,
  max: 90,
  skip: () => process.env.NODE_ENV === "test",
});

router.get("/transcoding", monitorLimit, requireAdmin, (_req, res) => {
  const snapshot = transcodeQueue.snapshot();
  const movies = snapshot.movies.map((movie) => movie.status === "ready"
    ? { ...movie, videoAi: videoAiStatus(movie.id) } : movie);
  res.set("Cache-Control", "no-store").json({ ...snapshot, movies, videoAi: videoAiCapabilities() });
});

// 1. Get admin dashboard overview
router.get("/dashboard", requireAdmin, (req, res) => {
  try {
    const movies = readDB("movies.json");
    const users = readDB("users.json");
    const analytics = readDB("analytics.json");
    const history = readDB("history.json");

    const totalMovies = movies.length;
    const totalUsers = users.length;
    const totalViews = analytics.length;
    const activeUsers = new Set(analytics.map(a => a.userId)).size;

    // Movies by status
    const moviesByStatus = movies.reduce((acc, movie) => {
      acc[movie.status] = (acc[movie.status] || 0) + 1;
      return acc;
    }, {});

    // Recent uploads (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentUploads = movies.filter(m => new Date(m.createdAt) >= sevenDaysAgo);

    // Storage usage (approximate)
    const storageUsage = {
      totalMovies: movies.length,
      avgSize: 50, // MB (estimated)
      totalSize: movies.length * 50 // MB
    };

    res.json({
      overview: {
        totalMovies,
        totalUsers,
        totalViews,
        activeUsers
      },
      moviesByStatus,
      recentUploads: recentUploads.length,
      storageUsage
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    res.status(500).json({ error: "Failed to fetch admin dashboard" });
  }
});

// 2. Get all users with stats
router.get("/users", requireAdmin, (req, res) => {
  try {
    const users = readDB("users.json");
    const history = readDB("history.json");
    const watchlist = readDB("watchlist.json");

    const usersWithStats = users.map(user => {
      const userHistory = history.filter(h => h.userId === user.id);
      const userWatchlist = watchlist.filter(w => w.userId === user.id);
      
      return {
        ...user,
        password: undefined, // Don't send password
        stats: {
          videosWatched: new Set(userHistory.map(h => h.movieId)).size,
          totalWatchTime: userHistory.reduce((sum, h) => sum + (h.watchedSeconds || 0), 0),
          watchlistCount: userWatchlist.length
        }
      };
    });

    res.json(usersWithStats);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// 3. Update user role
router.put("/users/:id/role", requireAdmin, (req, res) => {
  try {
    const { role } = req.body;
    const users = readDB("users.json");
    const userIndex = users.findIndex(u => u.id === req.params.id);

    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!["user", "admin", "moderator"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    users[userIndex].role = role;
    writeDB("users.json", users);

    res.json({ message: "User role updated successfully" });
  } catch (error) {
    console.error("Update user role error:", error);
    res.status(500).json({ error: "Failed to update user role" });
  }
});

// 4. Delete user
router.delete("/users/:id", requireAdmin, (req, res) => {
  try {
    const users = readDB("users.json");
    const userIndex = users.findIndex(u => u.id === req.params.id);

    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found" });
    }

    users.splice(userIndex, 1);
    writeDB("users.json", users);

    // Clean up user's data
    let history = readDB("history.json");
    history = history.filter(h => h.userId !== req.params.id);
    writeDB("history.json", history);

    let watchlist = readDB("watchlist.json");
    watchlist = watchlist.filter(w => w.userId !== req.params.id);
    writeDB("watchlist.json", watchlist);

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

// 5. Get all movies with detailed stats
router.get("/movies", requireAdmin, (req, res) => {
  try {
    const movies = readDB("movies.json");
    const analytics = readDB("analytics.json");

    const moviesWithStats = movies.map(movie => {
      const movieAnalytics = analytics.filter(a => a.movieId === movie.id);
      
      return {
        ...transcodeQueue.publicMovie(movie),
        stats: {
          totalViews: movieAnalytics.length,
          uniqueViewers: new Set(movieAnalytics.map(a => a.userId)).size,
          avgWatchDuration: movieAnalytics.length > 0 
            ? Math.round(movieAnalytics.reduce((sum, a) => sum + (a.duration || 0), 0) / movieAnalytics.length)
            : 0
        }
      };
    });

    res.json(moviesWithStats);
  } catch (error) {
    console.error("Get admin movies error:", error);
    res.status(500).json({ error: "Failed to fetch movies" });
  }
});

// 6. Update movie details
router.put("/movies/:id", requireAdmin, (req, res) => {
  try {
    const { title, overview, genres, cast, releaseYear } = req.body;
    const movies = readCatalog();
    const movieIndex = movies.findIndex(m => m.id === req.params.id);

    if (movieIndex === -1) {
      return res.status(404).json({ error: "Movie not found" });
    }

    // Update only provided fields
    if (title) movies[movieIndex].title = title;
    if (overview) movies[movieIndex].overview = overview;
    if (genres) movies[movieIndex].genres = genres;
    if (cast) movies[movieIndex].cast = cast;
    if (releaseYear) movies[movieIndex].releaseYear = releaseYear;

    if (!writeDB("movies.json", movies)) throw new Error("Could not persist the movie catalog.");
    invalidateCache("cache:/api/movies*");

    res.json({ message: "Movie updated successfully", movie: transcodeQueue.publicMovie(movies[movieIndex]) });
  } catch (error) {
    console.error("Update movie error:", error);
    res.status(500).json({ error: "Failed to update movie" });
  }
});

// 7. Get content moderation queue (flagged content)
router.get("/moderation", requireAdmin, (req, res) => {
  try {
    const movies = readDB("movies.json");
    const analytics = readDB("analytics.json");

    // Flag movies with low engagement or potential issues
    const flaggedMovies = movies.filter(movie => {
      const movieAnalytics = analytics.filter(a => a.movieId === movie.id);
      const views = movieAnalytics.length;
      
      // Flag if no views after 7 days
      const daysSinceUpload = (Date.now() - new Date(movie.createdAt)) / (1000 * 60 * 60 * 24);
      if (daysSinceUpload > 7 && views === 0) {
        return true;
      }

      // Flag if high drop-off rate (watched < 10%)
      const history = readDB("history.json");
      const movieHistory = history.filter(h => h.movieId === movie.id);
      if (movieHistory.length > 0) {
        const avgProgress = movieHistory.reduce((sum, h) => sum + h.progressPercent, 0) / movieHistory.length;
        if (avgProgress < 10) {
          return true;
        }
      }

      return false;
    }).map(movie => ({
      ...transcodeQueue.publicMovie(movie),
      flagReason: movieAnalytics.filter(a => a.movieId === movie.id).length === 0 
        ? "No views after 7 days" 
        : "High drop-off rate"
    }));

    res.json(flaggedMovies);
  } catch (error) {
    console.error("Moderation queue error:", error);
    res.status(500).json({ error: "Failed to fetch moderation queue" });
  }
});

// 8. Get system health
router.get("/health", requireAdmin, async (req, res) => {
  try {
    const movies = readDB("movies.json");
    const users = readDB("users.json");
    
    // Check for any failed transcoding jobs
    const failedTranscodes = movies.filter(m => m.status === "failed").map(transcodeQueue.publicMovie);
    const storageReady = existsSync(UPLOADS_DIR) && existsSync(STREAMS_DIR);

    res.json({
      status: "healthy",
      checks: {
        database: "ok",
        storage: storageReady ? "ok" : "error",
        failedTranscodes: failedTranscodes.length,
        totalMovies: movies.length,
        totalUsers: users.length
      },
      failedTranscodes
    });
  } catch (error) {
    console.error("Health check error:", error);
    res.status(500).json({ error: "Failed to check system health" });
  }
});

// 9. Get analytics export (CSV format)
router.get("/analytics/export", requireAdmin, (req, res) => {
  try {
    const analytics = readDB("analytics.json");
    const movies = readDB("movies.json");
    const users = readDB("users.json");

    // Create CSV header
    let csv = "Timestamp,User Name,Movie Title,Genre,Duration,Quality,Device\n";

    // Add data rows
    analytics.forEach(event => {
      const movie = movies.find(m => m.id === event.movieId);
      const user = users.find(u => u.id === event.userId);
      
      csv += `${event.timestamp},"${user?.name || "Unknown"}","${movie?.title || "Unknown"}",${event.genre},${event.duration},${event.quality},${event.deviceType}\n`;
    });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=analytics_export.csv");
    res.send(csv);
  } catch (error) {
    console.error("Analytics export error:", error);
    res.status(500).json({ error: "Failed to export analytics" });
  }
});

export default router;
