export function getYouTubeTrailer(movie) {
  return movie.videos?.results?.find((entry) =>
    entry.site === "YouTube" && ["Trailer", "Teaser"].includes(entry.type) && /^[\w-]{11}$/.test(entry.key));
}
