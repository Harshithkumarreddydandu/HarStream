import tmdbApi from "../api/tmdbApi.js";
import { getPreferredLanguage } from "../utils/language.js";

const resolveLanguage = (language) => language || getPreferredLanguage();

export const getTrendingMovies = async (language, { signal } = {}) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/trending/movie/week", {
    params: { language: lang },
    signal,
  });
  return data.results;
};

export const getTopRatedMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/movie/top_rated", {
    params: { language: lang },
  });
  return data.results;
};

export const getActionMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/discover/movie", {
    params: { with_genres: 28, language: lang },
  });
  return data.results;
};

export const getComedyMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/discover/movie", {
    params: { with_genres: 35, language: lang },
  });
  return data.results;
};

export const getRomanceMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/discover/movie", {
    params: { with_genres: 10749, language: lang },
  });
  return data.results;
};

export const getSciFiMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/discover/movie", {
    params: { with_genres: 878, language: lang },
  });
  return data.results;
};

export const getUpcomingMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/movie/upcoming", {
    params: { language: lang },
  });
  return data.results;
};

export const getNowPlayingMovies = async (language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/movie/now_playing", {
    params: { language: lang },
  });
  return data.results;
};

export const discoverMovies = async (options = {}, language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/discover/movie", {
    params: {
      language: lang,
      sort_by: "popularity.desc",
      include_adult: false,
      ...options,
    },
  });
  return data.results;
};

export const getMovieDetails = async (id, language, { signal } = {}) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get(`/movie/${id}`, {
    signal,
    params: {
      language: lang,
      append_to_response: "videos,credits,similar",
    },
  });
  return data;
};

export const getMovieCredits = async (id) => {
  const { data } = await tmdbApi.get(`/movie/${id}/credits`);
  return data.cast;
};

export const getSimilarMovies = async (id, language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get(`/movie/${id}/similar`, {
    params: { language: lang },
  });
  return data.results;
};

export const searchMovies = async (query, language) => {
  const lang = resolveLanguage(language);
  const { data } = await tmdbApi.get("/search/movie", {
    params: {
      query,
      language: lang,
    },
  });
  return data.results;
};
