const genreIds = {
  Action: 28, Adventure: 12, Animation: 16, Comedy: 35, Crime: 80, Documentary: 99, Drama: 18,
  Family: 10751, Fantasy: 14, History: 36, Horror: 27, Music: 10402, Mystery: 9648,
  Romance: 10749, "Science Fiction": 878, Thriller: 53, War: 10752, Western: 37,
};
const genreNames = new Map(Object.entries(genreIds).map(([name, id]) => [id, name]));
const titleIntents = new Set(["SEARCH_MOVIE", "COMPARE", "MOVIE_QUESTION"]);

const normalizeName = (value) => String(value ?? "").normalize("NFKD")
  .replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const equalTitle = (film, title) => [film.title, film.original_title].some((name) =>
  normalizeName(name) === normalizeName(title));

async function tmdb(path, params = {}) {
  const key = process.env.TMDB_API_KEY?.trim();
  if (!key || key.startsWith("replace_with_")) return null;
  try {
    const url = new URL("https://api.themoviedb.org/3" + path);
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(name, value);
    }
    if (/^[a-f0-9]{32}$/i.test(key)) url.searchParams.set("api_key", key);
    const response = await fetch(url, {
      headers: url.searchParams.has("api_key") ? undefined : { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(4500),
      redirect: "error",
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function fromTmdb(raw, actor) {
  return {
    id: String(raw.id),
    title: raw.title,
    original_title: raw.original_title,
    release_date: raw.release_date,
    overview: raw.overview,
    poster_path: raw.poster_path,
    genres: raw.genres?.map(({ name }) => name) ?? raw.genre_ids?.map((id) => genreNames.get(id)).filter(Boolean) ?? [],
    runtime: raw.runtime > 0 ? raw.runtime : null,
    original_language: raw.original_language,
    vote_average: raw.vote_average,
    popularity: raw.popularity,
    cast: raw.credits?.cast?.slice(0, 8).map(({ name }) => name) ?? (actor ? [actor] : []),
    streamable: false,
    source: "tmdb",
  };
}

const singleMovie = (data) => data?.id && data.title && !data.adult ? data : null;

async function findTmdbTitle(title) {
  const results = await tmdb("/search/movie", { query: title, include_adult: false });
  return results?.results?.find((film) => singleMovie(film) && equalTitle(film, title)) ?? null;
}

function satisfiesFilters(movie, plan) {
  const genres = movie.genres.map(normalizeName);
  const year = Number(movie.release_date?.slice(0, 4));
  if (plan.streamableOnly && !movie.streamable) return false;
  if (plan.language && movie.original_language !== plan.language) return false;
  if (plan.actor && !movie.cast?.some((name) => normalizeName(name) === normalizeName(plan.actor))) return false;
  if (plan.maxMinutes && (!movie.runtime || movie.runtime > plan.maxMinutes)) return false;
  if (plan.fromYear && (!year || year < plan.fromYear)) return false;
  if (plan.throughYear && (!year || year > plan.throughYear)) return false;
  if (plan.genres.some((genre) => !genres.includes(normalizeName(genre)))) return false;
  return !plan.excludeGenres.length ||
    (genres.length > 0 && !plan.excludeGenres.some((genre) => genres.includes(normalizeName(genre))));
}

function hasFilters(plan) {
  return plan.genres.length || plan.excludeGenres.length || plan.language || plan.actor ||
    plan.maxMinutes || plan.fromYear || plan.throughYear;
}

async function findActor(name) {
  if (!name) return null;
  const data = await tmdb("/search/person", { query: name, include_adult: false });
  return data?.results?.find((person) => normalizeName(person.name) === normalizeName(name)) ?? null;
}

async function remoteCandidates(plan, titles, actor) {
  if (titleIntents.has(plan.intent)) return titles;
  if (plan.actor && !actor) return [];
  const anchor = plan.intent === "SIMILAR_TO" && titles[0];
  if (anchor && !hasFilters(plan)) {
    const similar = await tmdb(`/movie/${anchor.id}/similar`);
    return similar?.results ?? [];
  }
  const defaultGenres = anchor?.genre_ids?.slice(0, 1);
  const data = await tmdb("/discover/movie", {
    include_adult: false,
    with_original_language: plan.language ?? undefined,
    with_genres: plan.genres.map((genre) => genreIds[genre]).join(",") || defaultGenres?.join(","),
    without_genres: plan.excludeGenres.map((genre) => genreIds[genre]).join(",") || undefined,
    with_cast: actor?.id,
    "with_runtime.lte": plan.maxMinutes ?? undefined,
    "primary_release_date.gte": plan.fromYear ? `${plan.fromYear}-01-01` : undefined,
    "primary_release_date.lte": plan.throughYear ? `${plan.throughYear}-12-31` : undefined,
    sort_by: "popularity.desc",
  });
  const recommended = plan.intent === "RECOMMEND" && !plan.actor ? titles : [];
  return [...recommended, ...(data?.results ?? [])];
}

export async function discoverMoviesForPlan(plan, catalog) {
  if (plan.intent === "GUIDANCE") return [];
  const lookup = titleIntents.has(plan.intent);
  const resemblesTitle = plan.intent === "SIMILAR_TO";
  const localTitles = plan.titles.flatMap((title) => catalog.filter((film) => equalTitle(film, title)));
  const anchor = resemblesTitle ? localTitles[0] : null;
  const [titles, actor] = plan.streamableOnly ? [[], null] : await Promise.all([
    Promise.all(plan.titles.map(findTmdbTitle)).then((found) => found.filter(Boolean)),
    findActor(plan.actor),
  ]);

  const local = lookup ? localTitles : catalog.filter((film) => {
    if (!resemblesTitle) return true;
    return anchor && film.genres.some((genre) => anchor.genres.includes(genre)) && !equalTitle(film, anchor.title);
  });

  const candidates = plan.streamableOnly ? [] : await remoteCandidates(plan, titles, actor);
  const uniqueCandidates = Array.from(new Map(candidates.filter(singleMovie).map((film) => [film.id, film])).values()).slice(0, 10);
  const needDetails = lookup || plan.maxMinutes;
  const enriched = await Promise.all(uniqueCandidates.map(async (film) => {
    const details = needDetails ? await tmdb(`/movie/${film.id}`, {
      append_to_response: lookup ? "credits" : undefined,
    }) : null;
    return fromTmdb(singleMovie(details) || film, lookup ? null : actor?.name);
  }));

  const anchorTitle = resemblesTitle && (anchor?.title || titles[0]?.title || plan.titles[0]);
  const combined = [...local.filter((film) => film.source === "catalog"), ...enriched, ...local.filter((film) => film.source !== "catalog")];
  const unique = new Map();
  const filters = plan.intent === "COMPARE" ? { ...plan, maxMinutes: null } : plan;
  for (const film of combined) {
    if ((anchorTitle && equalTitle(film, anchorTitle)) || !satisfiesFilters(film, filters)) continue;
    const identity = normalizeName(film.title) + ":" + (film.release_date?.slice(0, 4) ?? "");
    if (!unique.has(identity)) unique.set(identity, film);
  }
  return [...unique.values()].slice(0, 12);
}
