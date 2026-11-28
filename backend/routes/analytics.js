import express from "express";
import { readDB, writeDB } from "../utils/db.js";
import { authenticateToken, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// 1. Track video view event
router.post("/track", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const { movieId, movieTitle, genre, duration, quality, deviceType } = req.body;

    const analytics = readDB("analytics.json");
    
    const event = {
      id: Date.now().toString(),
      userId,
      movieId,
      movieTitle: movieTitle || "Unknown",
      genre: genre || "Unknown",
      duration: duration || 0,
      quality: quality || "720p",
      deviceType: deviceType || "desktop",
      timestamp: new Date().toISOString(),
      eventType: "view"
    };

    analytics.push(event);
    writeDB("analytics.json", analytics);

    res.json({ message: "Analytics event tracked successfully" });
  } catch (error) {
    console.error("Analytics tracking error:", error);
    res.status(500).json({ error: "Failed to track analytics" });
  }
});

// 2. Get platform-wide analytics (Admin only)
router.get("/dashboard", requireAdmin, (req, res) => {
  try {
    const analytics = readDB("analytics.json");
    const movies = readDB("movies.json");
    const users = readDB("users.json");

    // Calculate key metrics
    const totalViews = analytics.length;
    const uniqueViewers = new Set(analytics.map(a => a.userId)).size;
    const totalVideos = movies.length;
    const totalUsers = users.length;

    // Views by genre
    const viewsByGenre = analytics.reduce((acc, event) => {
      acc[event.genre] = (acc[event.genre] || 0) + 1;
      return acc;
    }, {});

    // Views by quality
    const viewsByQuality = analytics.reduce((acc, event) => {
      acc[event.quality] = (acc[event.quality] || 0) + 1;
      return acc;
    }, {});

    // Views by device
    const viewsByDevice = analytics.reduce((acc, event) => {
      acc[event.deviceType] = (acc[event.deviceType] || 0) + 1;
      return acc;
    }, {});

    // Top 10 most viewed videos
    const videoViewCounts = analytics.reduce((acc, event) => {
      acc[event.movieId] = (acc[event.movieId] || 0) + 1;
      return acc;
    }, {});

    const topVideos = Object.entries(videoViewCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([movieId, count]) => {
        const movie = movies.find(m => m.id === movieId);
        return {
          movieId,
          title: movie?.title || "Unknown",
          views: count,
          poster: movie?.poster_path || ""
        };
      });

    // Views over time (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const viewsByDate = analytics
      .filter(event => new Date(event.timestamp) >= sevenDaysAgo)
      .reduce((acc, event) => {
        const date = new Date(event.timestamp).toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {});

    // Average watch duration
    const totalDuration = analytics.reduce((sum, event) => sum + (event.duration || 0), 0);
    const avgDuration = totalViews > 0 ? Math.round(totalDuration / totalViews) : 0;

    res.json({
      overview: {
        totalViews,
        uniqueViewers,
        totalVideos,
        totalUsers,
        avgDuration
      },
      viewsByGenre,
      viewsByQuality,
      viewsByDevice,
      topVideos,
      viewsByDate
    });
  } catch (error) {
    console.error("Analytics dashboard error:", error);
    res.status(500).json({ error: "Failed to fetch analytics dashboard" });
  }
});

// 3. Get video-specific analytics (Admin only)
router.get("/video/:movieId", requireAdmin, (req, res) => {
  try {
    const { movieId } = req.params;
    const analytics = readDB("analytics.json");

    const videoEvents = analytics.filter(a => a.movieId === movieId);

    if (videoEvents.length === 0) {
      return res.json({
        movieId,
        totalViews: 0,
        uniqueViewers: 0,
        avgDuration: 0,
        viewsByQuality: {},
        viewsByDevice: {},
        viewsOverTime: []
      });
    }

    const uniqueViewers = new Set(videoEvents.map(a => a.userId)).size;
    const totalDuration = videoEvents.reduce((sum, e) => sum + (e.duration || 0), 0);
    const avgDuration = Math.round(totalDuration / videoEvents.length);

    const viewsByQuality = videoEvents.reduce((acc, event) => {
      acc[event.quality] = (acc[event.quality] || 0) + 1;
      return acc;
    }, {});

    const viewsByDevice = videoEvents.reduce((acc, event) => {
      acc[event.deviceType] = (acc[event.deviceType] || 0) + 1;
      return acc;
    }, {});

    // Views over time (hourly for last 24 hours)
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    const viewsOverTime = videoEvents
      .filter(event => new Date(event.timestamp) >= twentyFourHoursAgo)
      .reduce((acc, event) => {
        const hour = new Date(event.timestamp).toISOString().slice(0, 13) + ":00";
        acc[hour] = (acc[hour] || 0) + 1;
        return acc;
      }, {});

    res.json({
      movieId,
      totalViews: videoEvents.length,
      uniqueViewers,
      avgDuration,
      viewsByQuality,
      viewsByDevice,
      viewsOverTime
    });
  } catch (error) {
    console.error("Video analytics error:", error);
    res.status(500).json({ error: "Failed to fetch video analytics" });
  }
});

// 4. Get user's viewing analytics (Personal)
router.get("/my-stats", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const analytics = readDB("analytics.json");

    const userEvents = analytics.filter(a => a.userId === userId);

    const totalWatchTime = userEvents.reduce((sum, e) => sum + (e.duration || 0), 0);
    const videosWatched = new Set(userEvents.map(e => e.movieId)).size;

    const genrePreferences = userEvents.reduce((acc, event) => {
      acc[event.genre] = (acc[event.genre] || 0) + 1;
      return acc;
    }, {});

    const qualityUsage = userEvents.reduce((acc, event) => {
      acc[event.quality] = (acc[event.quality] || 0) + 1;
      return acc;
    }, {});

    // Recent activity (last 10)
    const recentActivity = userEvents
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);

    res.json({
      totalWatchTime,
      videosWatched,
      genrePreferences,
      qualityUsage,
      recentActivity
    });
  } catch (error) {
    console.error("User analytics error:", error);
    res.status(500).json({ error: "Failed to fetch user analytics" });
  }
});

export default router;
