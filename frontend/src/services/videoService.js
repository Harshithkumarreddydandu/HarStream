import axios from "axios";
import authApi from "./authService.js";
import { API_URL } from "../config/api.js";

// Fetch list of custom uploaded movies
export const getCustomMovies = async (signal) => {
  const { data } = await axios.get(`${API_URL}/api/movies`, { signal });
  return data;
};

// Fetch details for a specific custom movie
export const getCustomMovieDetails = async (id, signal) => {
  const { data } = await axios.get(`${API_URL}/api/movies/${id}`, { signal });
  return data;
};

// Upload video with metadata and monitor file upload progress
export const uploadCustomMovie = async (formData, onUploadProgress) => {
  const { data } = await authApi.post("/movies/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (progressEvent) => {
      if (!progressEvent.total) return;
      const percentCompleted = Math.round(
        (progressEvent.loaded * 100) / progressEvent.total
      );
      if (onUploadProgress) onUploadProgress(percentCompleted);
    }
  });
  return data;
};

export const getTranscodeQueue = async (signal) => {
  const { data } = await authApi.get("/admin/transcoding", { signal });
  return data;
};

export const retryTranscode = async (id) => {
  const { data } = await authApi.post(`/movies/${id}/retry-transcode`);
  return data;
};

export const getVideoAiStatus = async (id, signal) => {
  const { data } = await authApi.get(`/movies/${id}/video-ai`, { signal });
  return data;
};

export const queueVideoAiIndex = async (id, vtt) => {
  const { data } = await authApi.post(`/movies/${id}/video-ai/index`, vtt === undefined ? {} : { vtt });
  return data;
};

export const askVideo = async (id, input, signal) => {
  const { data } = await authApi.post(`/movies/${encodeURIComponent(id)}/video-ai/ask`, input, { signal });
  return data;
};

// Delete custom uploaded video
export const deleteCustomMovie = async (id) => {
  const { data } = await authApi.delete(`/movies/${id}`);
  return data;
};

// Fetch User Watch History
export const getWatchHistory = async (signal) => {
  const { data } = await authApi.get("/user/history", { signal });
  return data;
};

// Update Playback Time Progress in DB
export const updateWatchHistory = async (movieId, title, poster_path, watchedSeconds, totalDuration) => {
  const { data } = await authApi.post("/user/history", {
    movieId,
    title,
    poster_path,
    watchedSeconds,
    totalDuration
  });
  return data;
};

// Fetch Favorites / Watchlist
export const getWatchlist = async (signal) => {
  const { data } = await authApi.get("/user/watchlist", { signal });
  return data;
};

// Toggle Watchlist state
export const toggleWatchlist = async (movieId, title, poster_path, type = "custom") => {
  const { data } = await authApi.post("/user/watchlist", {
    movieId,
    title,
    poster_path,
    type
  });
  return data;
};
