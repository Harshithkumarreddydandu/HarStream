import express from "express";
import { readDB } from "../utils/db.js";

const router = express.Router();

// Advanced search with filters and sorting
router.get("/", (req, res) => {
  try {
    const { 
      query, 
      genre, 
      year, 
      sortBy = "createdAt", 
      order = "desc",
      limit = 20,
      offset = 0 
    } = req.query;

    let movies = readDB("movies.json");

    // Filter by search query (title, overview, cast)
    if (query) {
      const searchLower = query.toLowerCase();
      movies = movies.filter(movie => 
        movie.title?.toLowerCase().includes(searchLower) ||
        movie.overview?.toLowerCase().includes(searchLower) ||
        movie.cast?.some(c => c.toLowerCase().includes(searchLower))
      );
    }

    // Filter by genre
    if (genre) {
      movies = movies.filter(movie => 
        movie.genres?.includes(genre)
      );
    }

    // Filter by release year
    if (year) {
      movies = movies.filter(movie => 
        movie.releaseYear === year
      );
    }

    // Only show ready videos
    movies = movies.filter(movie => movie.status === "ready");

    // Sorting
    const sortFields = {
      title: (a, b) => a.title.localeCompare(b.title),
      releaseYear: (a, b) => parseInt(b.releaseYear) - parseInt(a.releaseYear),
      createdAt: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      popularity: (a, b) => (b.popularity || 0) - (a.popularity || 0)
    };

    const sortFn = sortFields[sortBy] || sortFields.createdAt;
    movies.sort(order === "asc" ? (a, b) => sortFn(b, a) : sortFn);

    // Pagination
    const total = movies.length;
    const paginatedMovies = movies.slice(parseInt(offset), parseInt(offset) + parseInt(limit));

    res.json({
      movies: paginatedMovies,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + parseInt(limit) < total
      }
    });
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: "Search failed" });
  }
});

// Get search suggestions (autocomplete)
router.get("/suggestions", (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || query.length < 2) {
      return res.json({ suggestions: [] });
    }

    const movies = readDB("movies.json");
    const searchLower = query.toLowerCase();

    const suggestions = movies
      .filter(movie => 
        movie.status === "ready" &&
        (movie.title?.toLowerCase().includes(searchLower) ||
         movie.cast?.some(c => c.toLowerCase().includes(searchLower)))
      )
      .slice(0, 10)
      .map(movie => ({
        id: movie.id,
        title: movie.title,
        poster: movie.poster_path,
        year: movie.releaseYear
      }));

    res.json({ suggestions });
  } catch (error) {
    console.error("Suggestions error:", error);
    res.status(500).json({ error: "Failed to get suggestions" });
  }
});

// Get available filters
router.get("/filters", (req, res) => {
  try {
    const movies = readDB("movies.json");
    const readyMovies = movies.filter(m => m.status === "ready");

    // Extract unique genres
    const genres = [...new Set(
      readyMovies.flatMap(m => m.genres || [])
    )].sort();

    // Extract unique years
    const years = [...new Set(
      readyMovies.map(m => m.releaseYear)
    )].sort().reverse();

    res.json({
      genres,
      years
    });
  } catch (error) {
    console.error("Filters error:", error);
    res.status(500).json({ error: "Failed to get filters" });
  }
});

export default router;
