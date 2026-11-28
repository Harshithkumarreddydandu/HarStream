import { getWatchlist as fetchSavedTitles, toggleWatchlist as toggleSavedTitle } from "../services/videoService";

function getGuestWatchlist() {
  try {
    const items = JSON.parse(localStorage.getItem("watchlist"));
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export async function getWatchlist(signal) {
  const items = localStorage.getItem("harstream_token")
    ? await fetchSavedTitles(signal)
    : getGuestWatchlist();
  return items.map((item) => ({ ...item, id: String(item.movieId ?? item.id) }));
}

export async function toggleWatchlist(movie) {
  const id = String(movie.id);
  if (localStorage.getItem("harstream_token")) {
    const result = await toggleSavedTitle(id, movie.title, movie.poster_path, movie.videoUrl ? "custom" : "tmdb");
    return result.added;
  }

  const items = await getWatchlist();
  const added = !items.some((item) => item.id === id);
  const nextItems = added ? [{
    id,
    title: movie.title,
    poster_path: movie.poster_path,
    vote_average: movie.vote_average,
    release_date: movie.release_date,
    type: movie.videoUrl ? "custom" : "tmdb",
  }, ...items] : items.filter((item) => item.id !== id);
  localStorage.setItem("watchlist", JSON.stringify(nextItems));
  return added;
}
