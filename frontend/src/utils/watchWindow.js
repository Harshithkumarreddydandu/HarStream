export function buildWatchWindow(movies, history, budgetMinutes, bufferMinutes = 0) {
  const latestProgress = new Map();
  for (const entry of history) {
    const id = String(entry.movieId);
    const previous = latestProgress.get(id);
    if (!previous || (entry.updatedAt || "") > (previous.updatedAt || "")) {
      latestProgress.set(id, entry);
    }
  }

  const budgetSeconds = budgetMinutes * 60;
  const bufferSeconds = bufferMinutes * 60;
  const fits = [];
  let closest = null;

  for (const movie of movies) {
    if (movie.status !== "ready" || !movie.videoUrl) continue;

    const progress = latestProgress.get(String(movie.id));
    const duration = Number(progress?.totalDuration) || Number(movie.durationSeconds);
    if (!Number.isFinite(duration) || duration <= 0) continue;

    const watched = Number(progress?.watchedSeconds);
    const resumeSeconds = Number.isFinite(watched) ? Math.max(0, watched) : 0;
    if (resumeSeconds >= duration) continue;

    const remainingSeconds = duration - resumeSeconds;
    const spareSeconds = budgetSeconds - remainingSeconds;
    const pick = { movie, resumeSeconds, remainingSeconds, spareSeconds };
    if (spareSeconds >= bufferSeconds) {
      fits.push(pick);
    } else if (!closest || spareSeconds > closest.spareSeconds) {
      closest = pick;
    }
  }

  fits.sort((first, second) =>
    Number(second.resumeSeconds > 0) - Number(first.resumeSeconds > 0)
    || second.remainingSeconds - first.remainingSeconds
    || first.movie.title.localeCompare(second.movie.title)
  );
  return { fits, closest };
}

export function formatWatchTime(seconds) {
  if (seconds < 60) return `${Math.floor(seconds)} sec`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours && remainder) return `${hours} hr ${remainder} min`;
  return hours ? `${hours} hr` : `${minutes} min`;
}
