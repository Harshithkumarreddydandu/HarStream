import express from "express";
import { readDB } from "../utils/db.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Content-based filtering + Collaborative filtering hybrid
router.get("/", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const movies = readDB("movies.json");
    const history = readDB("history.json");
    const analytics = readDB("analytics.json");

    const readyMovies = movies.filter(m => m.status === "ready");
    
    // Get user's watch history
    const userHistory = history.filter(h => h.userId === userId);
    const watchedMovieIds = new Set(userHistory.map(h => h.movieId));

    // Get user's genre preferences from analytics
    const userAnalytics = analytics.filter(a => a.userId === userId);
    const genrePreferences = userAnalytics.reduce((acc, event) => {
      acc[event.genre] = (acc[event.genre] || 0) + 1;
      return acc;
    }, {});

    // Calculate recommendation scores for each movie
    const recommendations = readyMovies
      .filter(movie => !watchedMovieIds.has(movie.id))
      .map(movie => {
        let score = 0;

        // 1. Genre matching (40% weight)
        if (movie.genres) {
          movie.genres.forEach(genre => {
            const genreCount = genrePreferences[genre] || 0;
            score += genreCount * 0.4;
          });
        }

        // 2. Popularity score (30% weight)
        const movieViews = analytics.filter(a => a.movieId === movie.id).length;
        const popularityScore = Math.min(movieViews / 10, 1) * 0.3;
        score += popularityScore;

        // 3. Recency (20% weight)
        const daysSinceUpload = (Date.now() - new Date(movie.createdAt)) / (1000 * 60 * 60 * 24);
        const recencyScore = Math.max(0, 1 - daysSinceUpload / 30) * 0.2;
        score += recencyScore;

        // 4. Rating bonus (10% weight) - if you add ratings later
        const ratingBonus = (movie.rating || 0) / 10 * 0.1;
        score += ratingBonus;

        return {
          ...movie,
          recommendationScore: Math.round(score * 100) / 100,
          reasons: generateReasons(movie, genrePreferences, movieViews)
        };
      })
      .sort((a, b) => b.recommendationScore - a.recommendationScore)
      .slice(0, 20);

    res.json(recommendations);
  } catch (error) {
    console.error("Recommendations error:", error);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

// Trending videos (based on recent views)
router.get("/trending", (req, res) => {
  try {
    const { timeRange = "7d" } = req.query;
    const movies = readDB("movies.json");
    const analytics = readDB("analytics.json");

    const readyMovies = movies.filter(m => m.status === "ready");

    // Calculate time threshold
    const now = new Date();
    let timeThreshold;
    
    switch (timeRange) {
      case "1d":
        timeThreshold = new Date(now.setDate(now.getDate() - 1));
        break;
      case "7d":
        timeThreshold = new Date(now.setDate(now.getDate() - 7));
        break;
      case "30d":
        timeThreshold = new Date(now.setDate(now.getDate() - 30));
        break;
      default:
        timeThreshold = new Date(now.setDate(now.getDate() - 7));
    }

    // Filter analytics by time range
    const recentAnalytics = analytics.filter(
      a => new Date(a.timestamp) >= timeThreshold
    );

    // Calculate view counts
    const viewCounts = recentAnalytics.reduce((acc, event) => {
      acc[event.movieId] = (acc[event.movieId] || 0) + 1;
      return acc;
    }, {});

    // Sort movies by view count
    const trending = readyMovies
      .map(movie => ({
        ...movie,
        viewCount: viewCounts[movie.id] || 0,
        trendScore: calculateTrendScore(movie.id, recentAnalytics)
      }))
      .sort((a, b) => b.trendScore - a.trendScore)
      .slice(0, 20);

    res.json(trending);
  } catch (error) {
    console.error("Trending error:", error);
    res.status(500).json({ error: "Failed to fetch trending videos" });
  }
});

// Continue watching (based on watch history)
router.get("/continue-watching", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const history = readDB("history.json");
    const movies = readDB("movies.json");

    const userHistory = history.filter(h => h.userId === userId);
    const readyMovies = movies.filter(m => m.status === "ready");

    const continueWatching = userHistory
      .filter(h => h.progressPercent < 90 && h.progressPercent > 5) // Partially watched
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 10)
      .map(h => {
        const movie = readyMovies.find(m => m.id === h.movieId);
        if (!movie) return null;
        return {
          ...movie,
          progressPercent: h.progressPercent,
          watchedSeconds: h.watchedSeconds,
          totalDuration: h.totalDuration,
          lastWatched: h.updatedAt
        };
      })
      .filter(Boolean);

    res.json(continueWatching);
  } catch (error) {
    console.error("Continue watching error:", error);
    res.status(500).json({ error: "Failed to fetch continue watching" });
  }
});

// Similar videos (based on genre and cast)
router.get("/similar/:movieId", (req, res) => {
  try {
    const { movieId } = req.params;
    const movies = readDB("movies.json");

    const targetMovie = movies.find(m => m.id === movieId);
    if (!targetMovie) {
      return res.status(404).json({ error: "Movie not found" });
    }

    const readyMovies = movies.filter(m => m.status === "ready" && m.id !== movieId);

    const similar = readyMovies
      .map(movie => {
        let similarity = 0;

        // Genre overlap (50% weight)
        if (targetMovie.genres && movie.genres) {
          const commonGenres = targetMovie.genres.filter(g => movie.genres.includes(g));
          similarity += (commonGenres.length / Math.max(targetMovie.genres.length, movie.genres.length)) * 0.5;
        }

        // Cast overlap (30% weight)
        if (targetMovie.cast && movie.cast) {
          const commonCast = targetMovie.cast.filter(c => movie.cast.includes(c));
          similarity += (commonCast.length / Math.max(targetMovie.cast.length, movie.cast.length)) * 0.3;
        }

        // Year proximity (20% weight)
        const yearDiff = Math.abs(parseInt(targetMovie.releaseYear) - parseInt(movie.releaseYear));
        similarity += Math.max(0, 1 - yearDiff / 10) * 0.2;

        return {
          ...movie,
          similarityScore: Math.round(similarity * 100) / 100
        };
      })
      .filter(m => m.similarityScore > 0.1)
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, 10);

    res.json(similar);
  } catch (error) {
    console.error("Similar videos error:", error);
    res.status(500).json({ error: "Failed to fetch similar videos" });
  }
});

// Helper functions
function generateReasons(movie, genrePreferences, viewCount) {
  const reasons = [];

  if (movie.genres) {
    const topGenre = movie.genres
      .sort((a, b) => (genrePreferences[b] || 0) - (genrePreferences[a] || 0))[0];
    if (topGenre && genrePreferences[topGenre] > 0) {
      reasons.push(`Because you like ${topGenre}`);
    }
  }

  if (viewCount > 5) {
    reasons.push("Popular right now");
  }

  if (reasons.length === 0) {
    reasons.push("Recommended for you");
  }

  return reasons;
}

function calculateTrendScore(movieId, recentAnalytics) {
  const movieEvents = recentAnalytics.filter(a => a.movieId === movieId);
  
  if (movieEvents.length === 0) return 0;

  // Weight recent events more heavily
  const now = Date.now();
  const weightedScore = movieEvents.reduce((sum, event) => {
    const hoursAgo = (now - new Date(event.timestamp).getTime()) / (1000 * 60 * 60);
    const weight = Math.max(0.1, 1 - hoursAgo / 168); // Decay over 7 days
    return sum + weight;
  }, 0);

  return Math.round(weightedScore * 100) / 100;
}

export default router;
