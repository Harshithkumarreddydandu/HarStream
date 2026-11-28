export const DEFAULT_POSTER = "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500&auto=format&fit=crop&q=80";
export const DEFAULT_BACKDROP = "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=1200&auto=format&fit=crop&q=80";

export function getPosterUrl(path, size = "w500") {
  if (!path) return DEFAULT_POSTER;
  if (path.startsWith("http")) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function getBackdropUrl(path, size = "original") {
  if (!path) return DEFAULT_BACKDROP;
  if (path.startsWith("http")) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export default {
  DEFAULT_POSTER,
  DEFAULT_BACKDROP,
  getPosterUrl,
  getBackdropUrl,
};
