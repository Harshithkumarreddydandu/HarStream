import axios from "axios";

const credential = import.meta.env?.VITE_TMDB_API_KEY?.trim();
export const tmdbConfigured = Boolean(credential && !/^(?:your_|replace_with_)/i.test(credential));
const bearer = credential?.split(".").length === 3;
const tmdbApi = axios.create({
  baseURL: import.meta.env?.VITE_TMDB_BASE_URL || "https://api.themoviedb.org/3",
  timeout: 8000,
  ...(bearer ? { headers: { Authorization: `Bearer ${credential}` } } : { params: { api_key: credential } }),
});
tmdbApi.interceptors.request.use((request) => {
  if (!tmdbConfigured) throw new Error("Film discovery is unavailable in this setup.");
  return request;
});

export default tmdbApi;
