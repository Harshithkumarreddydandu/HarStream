import { readDB } from "./db.js";
import { genres, startMovieConversation } from "./aiProvider.js";
import { discoverMoviesForPlan } from "./movieDiscovery.js";

const FALLBACK_MOVIES = [
  {
    id: "interstellar",
    title: "Interstellar",
    poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    vote_average: 8.7,
    release_date: "2014-11-07",
    overview: "A team of explorers travels through a wormhole in search of a new home for humanity.",
    genres: ["Science Fiction", "Drama"],
    runtime: 169,
    status: "ready",
    popularity: 84,
    streamable: true,
  },
  {
    id: "arrival",
    title: "Arrival",
    poster_path: "/tHbdV3x7E2s5kN9azfFjJQxg6f7.jpg",
    vote_average: 8.0,
    release_date: "2016-11-11",
    overview: "A linguist is recruited to help communicate with mysterious visitors from another world.",
    genres: ["Science Fiction", "Drama"],
    runtime: 116,
    status: "ready",
    popularity: 72,
    streamable: true,
  },
  {
    id: "dune",
    title: "Dune",
    poster_path: "/d5NXSklP2F4hY3QY3B0lKj5M2rH.jpg",
    vote_average: 8.3,
    release_date: "2021-10-22",
    overview: "Paul Atreides arrives on Arrakis to protect the most valuable resource in the universe.",
    genres: ["Science Fiction", "Adventure"],
    runtime: 155,
    status: "ready",
    popularity: 80,
    streamable: true,
  },
  {
    id: "inception",
    title: "Inception",
    poster_path: "/edv5CZvWj09upOsy2Y6IwDhK8bt.jpg",
    vote_average: 8.8,
    release_date: "2010-07-16",
    overview: "A thief enters the dreams of others to plant an idea in the mind of a CEO.",
    genres: ["Action", "Science Fiction", "Thriller"],
    runtime: 148,
    status: "ready",
    popularity: 88,
    streamable: true,
  },
  {
    id: "joker",
    title: "Joker",
    poster_path: "/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg",
    vote_average: 8.4,
    release_date: "2019-10-04",
    overview: "A failed comedian spirals deeper into madness while seeking identity and purpose.",
    genres: ["Crime", "Drama", "Thriller"],
    runtime: 122,
    status: "ready",
    popularity: 73,
    streamable: true,
  },
  {
    id: "parasite",
    title: "Parasite",
    poster_path: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
    vote_average: 8.5,
    release_date: "2019-05-30",
    overview: "A poor family schemes to infiltrate a wealthy household in a tense social thriller.",
    genres: ["Thriller", "Drama", "Comedy"],
    runtime: 132,
    status: "ready",
    popularity: 76,
    streamable: true,
  },
  {
    id: "the-dark-knight",
    title: "The Dark Knight",
    poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    vote_average: 9.0,
    release_date: "2008-07-18",
    overview: "Batman faces the Joker in a dark crime epic that redefines the genre.",
    genres: ["Action", "Crime", "Drama"],
    runtime: 152,
    status: "ready",
    popularity: 90,
    streamable: true,
  },
  {
    id: "spirited-away",
    title: "Spirited Away",
    poster_path: "/39wmItIWsg5sZMyfAhnkUDTgQ9K.jpg",
    vote_average: 8.5,
    release_date: "2001-07-20",
    overview: "A young girl becomes trapped in a mysterious spirit world and must find a way home.",
    genres: ["Animation", "Fantasy", "Adventure"],
    runtime: 125,
    status: "ready",
    popularity: 79,
    streamable: true,
  },
  {
    id: "la-la-land",
    title: "La La Land",
    poster_path: "/uU3bsc2UOqu8A3Mo0IXq4jR1WYs.jpg",
    vote_average: 8.0,
    release_date: "2016-12-09",
    overview: "A jazz musician and an aspiring actress fall in love in modern-day Los Angeles.",
    genres: ["Music", "Romance", "Drama"],
    runtime: 128,
    status: "ready",
    popularity: 68,
    streamable: true,
  },
  {
    id: "knives-out",
    title: "Knives Out",
    poster_path: "/pThyQovXQmz4lFZ3LtM7i50T4wY.jpg",
    vote_average: 7.9,
    release_date: "2019-11-27",
    overview: "An acclaimed detective investigates a wealthy family mystery hidden behind laughter and lies.",
    genres: ["Mystery", "Comedy", "Crime"],
    runtime: 130,
    status: "ready",
    popularity: 70,
    streamable: true,
  },
];

const normalize = (value = "") => String(value).trim().toLowerCase();

const normalizeMovie = (movie, source) => ({
  id: String(movie.id ?? movie.movieId ?? movie.title ?? Math.random()),
  title: movie.title || movie.name || "Untitled movie",
  poster_path: movie.poster_path || movie.poster || null,
  vote_average: Number(movie.vote_average ?? movie.rating ?? 0),
  release_date: movie.release_date || (movie.releaseYear ? `${movie.releaseYear}-01-01` : null),
  overview: movie.overview || "",
  genres: Array.isArray(movie.genres) ? movie.genres : (movie.genre ? [movie.genre] : []),
  runtime: movie.durationSeconds > 0 ? Math.ceil(movie.durationSeconds / 60) : Number(movie.runtime) || null,
  original_language: movie.original_language ?? null,
  cast: Array.isArray(movie.cast) ? movie.cast : [],
  popularity: Number(movie.popularity || movie.vote_average || 0),
  status: movie.status || "ready",
  streamable: source === "catalog" && movie.status === "ready" && Boolean(movie.videoUrl),
  ...(source === "catalog" && movie.status === "ready" && movie.videoUrl ? { videoUrl: movie.videoUrl } : {}),
  source,
});

const localMovies = () => {
  const movies = readDB("movies.json");
  return Array.isArray(movies) ? movies.map((movie) => normalizeMovie(movie, "catalog")) : [];
};
const referenceMovies = () => FALLBACK_MOVIES.map((movie) => normalizeMovie({
  ...movie,
  original_language: { parasite: "ko", "spirited-away": "ja" }[movie.id] ?? "en",
}, "reference"));

const getCatalog = () => {
  const movies = localMovies();
  return movies.length ? movies : referenceMovies();
};

export function searchMovies(query, limit = 6) {
  const list = getCatalog();
  const term = normalize(query);
  if (!term) return list.slice(0, limit);

  const byTitle = list.filter((movie) => normalize(movie.title).includes(term));
  if (byTitle.length) return byTitle.slice(0, limit);

  const byGenre = list.filter((movie) =>
    (movie.genres || []).some((genre) => normalize(genre).includes(term))
  );
  if (byGenre.length) return byGenre.slice(0, limit);

  return list.slice(0, limit);
}

export function getTrendingMovies(limit = 6) {
  return getCatalog()
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, limit);
}

export function getPopularMovies(limit = 6) {
  return getCatalog()
    .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
    .slice(0, limit);
}

export function getTopRatedMovies(limit = 6) {
  return getCatalog()
    .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
    .slice(0, limit);
}

export function getMoviesByGenre(genre, limit = 6) {
  const target = normalize(genre);
  if (!target) return getTrendingMovies(limit);
  return getCatalog().filter((movie) =>
    (movie.genres || []).some((item) => normalize(item).includes(target))
  ).slice(0, limit);
}

export function getMovieDetails(movieId) {
  const list = getCatalog();
  return list.find((movie) => normalize(movie.id) === normalize(movieId)) || null;
}

export function getSimilarMovies(movieId, limit = 6) {
  const target = getMovieDetails(movieId);
  if (!target) return getTrendingMovies(limit);
  const list = getCatalog().filter((movie) => normalize(movie.id) !== normalize(movieId));
  return list
    .map((movie) => {
      const commonGenres = (target.genres || []).filter((genre) =>
        (movie.genres || []).includes(genre)
      );
      const score = commonGenres.length * 0.7 + (target.vote_average && movie.vote_average ? Math.min(1, Math.abs(target.vote_average - movie.vote_average) / 10) : 0);
      return { ...movie, similarityScore: Number(score.toFixed(2)) };
    })
    .sort((a, b) => (b.similarityScore || 0) - (a.similarityScore || 0))
    .slice(0, limit);
}

export function getStreamableMovies(limit = 8) {
  return getCatalog()
    .filter((movie) => movie.streamable)
    .slice(0, limit);
}

export function getUserWatchlist(userId) {
  if (!userId) return [];
  const list = readDB("watchlist.json") || [];
  return list.filter((item) => item.userId === userId).map((item) => ({
    id: item.movieId,
    title: item.title,
    poster_path: item.poster_path,
    vote_average: item.vote_average || 0,
    addedAt: item.addedAt,
  }));
}

export function getUserWatchHistory(userId) {
  if (!userId) return [];
  const history = readDB("history.json") || [];
  return history.filter((item) => item.userId === userId).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export function getContinueWatching(userId) {
  const history = getUserWatchHistory(userId);
  return history
    .filter((entry) => Number(entry.progressPercent || 0) < 90)
    .slice(0, 6)
    .map((entry) => ({
      ...getMovieDetails(entry.movieId),
      progressPercent: Number(entry.progressPercent || 0),
      watchedSeconds: Number(entry.watchedSeconds || 0),
      totalDuration: Number(entry.totalDuration || 0),
      lastWatched: entry.updatedAt,
    }))
    .filter(Boolean);
}

export function getPersonalizedRecommendations(userId, limit = 6) {
  const history = getUserWatchHistory(userId);
  const watchlist = getUserWatchlist(userId);
  const genreCounts = {};

  history.forEach((entry) => {
    const movie = getMovieDetails(entry.movieId);
    (movie?.genres || []).forEach((genre) => {
      genreCounts[genre] = (genreCounts[genre] || 0) + 1;
    });
  });

  watchlist.forEach((entry) => {
    const movie = getMovieDetails(entry.id);
    (movie?.genres || []).forEach((genre) => {
      genreCounts[genre] = (genreCounts[genre] || 0) + 1;
    });
  });

  const topGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]).map(([genre]) => genre);
  const catalog = getCatalog();
  const watchedIds = new Set(history.map((entry) => String(entry.movieId)));
  const recommendations = catalog
    .filter((movie) => !watchedIds.has(String(movie.id)))
    .map((movie) => {
      const overlap = (movie.genres || []).filter((genre) => topGenres.includes(genre)).length;
      const score = overlap * 3 + Number(movie.vote_average || 0);
      return { ...movie, score: Number(score.toFixed(2)) };
    })
    .sort((a, b) => (b.score || 0) - (a.score || 0));

  return recommendations.slice(0, limit);
}

const NAVIGATION_MAP = {
  home: "/",
  movies: "/movies",
  "watchlist": "/my-list",
  "my list": "/my-list",
  profile: "/profile",
  settings: "/settings",
  upload: "/upload",
  history: "/history",
  "continue watching": "/history",
};

export function navigateTo(destination) {
  const key = normalize(destination);
  const path = NAVIGATION_MAP[key];
  if (!path) return null;
  return { type: "NAVIGATE", path };
}

const getIntentFromMessage = (message) => {
  const text = normalize(message);
  if (!text) return "HELP";
  if (/show.*trending|trending.*now|what.*trending|popular/.test(text)) return "TRENDING";
  if (/recommend|suggest|pick.*for.*me|something.*watch/.test(text)) return "RECOMMEND";
  if (/watchlist|my list|saved movies|favorites/.test(text)) return "WATCHLIST";
  if (/continue watching|resume|what.*watching/.test(text)) return "CONTINUE_WATCHING";
  if (/history|watched|what did i watch/.test(text)) return "WATCH_HISTORY";
  if (/similar to|like .*interstellar|like .*inception|something like/.test(text)) return "SIMILAR_TO";
  if (/genre|thriller|comedy|romance|sci-fi|horror|action|drama|fantasy/.test(text)) return "GENRE_SEARCH";
  if (/search|find|movie called|look for/.test(text)) return "SEARCH_MOVIE";
  if (/home|movies|profile|settings|upload|history/.test(text)) return "OPEN_PAGE";
  if (/hello|hi|help/.test(text)) return "HELP";
  return "GENERAL_ENTERTAINMENT";
};

const buildActionForIntent = (intent, message, userId) => {
  if (intent === "WATCHLIST") return { type: "NAVIGATE", path: "/my-list" };
  if (intent === "OPEN_PAGE") {
    const destination = Object.keys(NAVIGATION_MAP).find((key) => normalize(message).includes(key));
    if (destination) return { type: "NAVIGATE", path: NAVIGATION_MAP[destination] };
  }

  if (intent === "CONTINUE_WATCHING" && userId) {
    return { type: "NAVIGATE", path: "/history" };
  }

  return null;
};

const buildReason = (movie) => {
  return movie?.genres?.length ? movie.genres.join(" / ") : "From the movie catalog";
};

const numberWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const movieLanguages = { english: "en", hindi: "hi", telugu: "te", tamil: "ta", malayalam: "ml",
  korean: "ko", japanese: "ja", spanish: "es", french: "fr", german: "de", bengali: "bn" };

function viewerFilters(text) {
  const query = normalize(text);
  const time = query.match(/\b(under|less than|up to|at most|within|only have|have|only)\s+(\d{1,3}|one|two|three|four)\s*(minutes?|mins?|hours?|hrs?)\b/);
  const minutes = time ? (numberWords[time[2]] ?? Number(time[2])) * (time[3][0] === "h" ? 60 : 1) - Number(/^(under|less than)$/.test(time[1])) : null;
  const year = query.match(/\b(after|since|from)\s+(\d{4})\b|\b(\d{4})\s+or later\b/);
  const language = Object.keys(movieLanguages).find((name) => new RegExp(`\\b${name}\\b`).test(query));
  const count = query.match(/^(?:find|recommend|give me|pick)\s+(one|two|three|four|five|six|[1-6])\b/);
  const aliases = (genre) => genre === "Science Fiction" ? "sci[- ]fi|science fiction" : normalize(genre);
  const excludes = (genre) => new RegExp(`\\b(?:no|without)\\s+(?:${aliases(genre)})\\b`).test(query);
  const excludeGenres = genres.filter(excludes);
  const requestedGenres = genres.filter((genre) => new RegExp(`\\b(?:${aliases(genre)})\\b`).test(query) && !excludes(genre));
  const streamableOnly = /\b(?:available|playable|watch|stream)\b.{0,30}\bon harstream\b/.test(query);
  return {
    ...(minutes > 0 && { maxMinutes: minutes }),
    ...(year && { fromYear: Number(year[2] ?? year[3]) + Number(year[1] === "after") }),
    ...(language && { language: movieLanguages[language] }),
    ...(count && { limit: numberWords[count[1]] ?? Number(count[1]) }),
    ...(excludeGenres.length && { excludeGenres }),
    ...(requestedGenres.length && { genres: requestedGenres }),
    ...(streamableOnly && { streamableOnly: true }),
  };
}

function priorComparison(text, history) {
  if (!/\b(?:those|these|they|them|either|the two|both)\b|^which (?:one|is)\b/i.test(text)) return null;
  const previous = history.findLast((turn) => turn.sender === "ai" && turn.intent === "COMPARE");
  const titles = previous?.recommendations?.map(({ title }) => title).filter(Boolean);
  return titles?.length > 1 ? { intent: "COMPARE", titles } : null;
}

function compareFilms(matches, maxMinutes, comments, question) {
  const facts = matches.map((movie) => {
    const details = [movie.release_date?.slice(0, 4), movie.runtime ? `${movie.runtime} min` : "runtime unavailable"].filter(Boolean);
    return `${movie.title} — ${details.join(" · ")}`;
  });
  const known = matches.filter((movie) => movie.runtime);
  let decision = "";
  if (maxMinutes) {
    const fits = known.filter((movie) => movie.runtime <= maxMinutes);
    const fitTitles = fits.map(({ title }) => title).join(", ");
    decision = fits.length
      ? `${fitTitles} ${fits.length === 1 ? "fits" : "fit"} your ${maxMinutes}-minute window.`
      : `I couldn’t verify a title in this comparison that fits your ${maxMinutes}-minute window.`;
    if (!fits.length) return [facts.join("\n"), decision].join("\n\n");
  } else if (known.length > 1 && /shorter|shortest|runtime|how long/i.test(question)) {
    const sorted = known.toSorted((a, b) => a.runtime - b.runtime);
    if (sorted[0].runtime < sorted[1].runtime) decision = `${sorted[0].title} is the shortest at ${sorted[0].runtime} minutes.`;
  }
  const commentary = comments?.match(/[^.!?]+(?:[.!?]+|$)/g)?.filter((sentence) => !/\d/.test(sentence)).join("").trim();
  return [facts.join("\n"), decision, commentary].filter(Boolean).join("\n\n");
}

async function modelReply(text, history, filters, comparison) {
  const conversation = await startMovieConversation(text, history);
  if (!conversation) return null;

  const plan = { ...conversation.plan, ...filters, ...comparison };
  const catalog = [...localMovies().filter((movie) => movie.status === "ready"), ...referenceMovies()];
  const matches = await discoverMoviesForPlan(plan, catalog);
  if (plan.intent !== "GUIDANCE" && !matches.length) {
    return {
      success: true,
      source: "model",
      intent: plan.intent,
      message: "I couldn’t verify a match for those preferences in the catalog I can access. Would you like to broaden the mood, language, or time limit?",
      recommendations: [],
      suggestions: ["Try fewer filters", "Show popular films"],
      action: null,
    };
  }
  const answer = await conversation.answer(matches.map((movie) => ({
    id: movie.id,
    title: movie.title,
    year: movie.release_date?.slice(0, 4),
    overview: movie.overview?.slice(0, 350),
    genres: movie.genres,
    runtime: movie.runtime,
    language: movie.original_language,
    cast: movie.cast?.slice(0, 6),
    streamable: movie.streamable,
    source: movie.source,
  })), plan);
  if (plan.intent === "COMPARE") {
    return {
      success: true,
      source: "model",
      intent: plan.intent,
      message: compareFilms(matches, plan.maxMinutes, answer?.message, text),
      recommendations: matches.slice(0, 5).map((movie) => ({ ...movie, reason: buildReason(movie) })),
      suggestions: answer?.suggestions ?? ["Which is shortest?", "Find something similar"],
      action: null,
    };
  }
  if (!answer) {
    if (!matches.length) return null;
    return {
      success: true,
      source: "catalog",
      intent: plan.intent,
      message: "These are the closest catalog matches I could verify.",
      recommendations: matches.slice(0, plan.limit ?? 6).map((movie) => ({ ...movie, reason: buildReason(movie) })),
      suggestions: ["Compare these picks", "Which is shortest?"],
      action: null,
    };
  }

  const picks = new Map(answer.picks.map(({ id, reason }) => [String(id), reason]));
  const byId = new Map(matches.map((movie) => [movie.id, movie]));
  const recommendations = [];
  for (const [id, reason] of picks) {
    if (byId.has(id)) recommendations.push({ ...byId.get(id), reason });
  }
  if (!recommendations.length && ["RECOMMEND", "GENRE_SEARCH", "SIMILAR_TO", "SEARCH_MOVIE"].includes(plan.intent)) {
    recommendations.push(...matches.map((movie) => ({ ...movie, reason: buildReason(movie) })));
  }
  return {
    success: true,
    source: "model",
    intent: plan.intent,
    message: answer.message,
    recommendations: recommendations.slice(0, plan.limit ?? 6),
    suggestions: [...new Set(answer.suggestions)],
    action: null,
  };
}

export async function generateChatReply(message, context = {}) {
  const text = String(message || "").trim();
  const intent = getIntentFromMessage(text);
  const navigation = intent === "WATCHLIST" && /^(open|show|take me to|go to)\b/i.test(text);
  if (text && !navigation) {
    const filters = viewerFilters(text);
    const history = context.history ?? [];
    const comparison = priorComparison(text, history);
    const answer = await modelReply(text, history, filters, comparison);
    if (answer) return answer;
    const hasConstraints = filters.language || filters.maxMinutes || filters.fromYear || filters.excludeGenres || filters.streamableOnly;
    if (hasConstraints || comparison) {
      const plan = { intent: "RECOMMEND", titles: [], genres: [], excludeGenres: [], ...filters, ...comparison };
      const matches = await discoverMoviesForPlan(plan, [...localMovies().filter((movie) => movie.status === "ready"), ...referenceMovies()]);
      return {
        success: true,
        source: "catalog",
        intent: plan.intent,
        message: comparison && matches.length ? compareFilms(matches, plan.maxMinutes, null, text)
          : matches.length ? "I checked the catalog against your filters." : "I couldn’t verify a film that meets your filters.",
        recommendations: matches.slice(0, plan.limit ?? 6).map((movie) => ({ ...movie, reason: buildReason(movie) })),
        suggestions: ["Try fewer filters", "Show popular films"],
        action: null,
      };
    }
  }
  return { ...localReply(text, intent, context.userId ?? null), source: "catalog" };
}

function localReply(text, intent, userId) {
  if (!text) {
    return {
      success: false,
      message: "Please type what you want to watch.",
      intent: "VALIDATION",
      recommendations: [],
      action: null,
      suggestions: ["Show trending", "Recommend me a movie", "Open watchlist"],
    };
  }

  const helpfulReply = (message, suggestions, action = null) => ({ success: true, intent: "HELP", message, recommendations: [], suggestions, action });
  if (/^(hi|hey|hello|hey there|good (morning|evening|afternoon))[!. ]*$/i.test(text)) {
    return helpfulReply("Hey! What kind of movie night are you after—something relaxing, exciting, or a little unexpected?", ["Something relaxing", "A thriller under two hours", "Help me use HarStream"]);
  }
  if (/^(thanks|thank you|thank you so much|cheers)[!. ]*$/i.test(text)) {
    return helpfulReply("You’re welcome! Want to keep exploring, or have you found your pick?", ["Find something similar", "Open watchlist"]);
  }
  if (/how.*(work|use|start)|help me use|new to harstream|show me around/i.test(text)) {
    return helpfulReply("Start with Browse films to explore titles. Look for ‘Play on HarStream’ to find something available here; other titles may offer details and trailers. Watch Window helps fit a film into your free time, and Watch Party keeps playback in sync with friends. Want to try the player first?", ["What can I watch on HarStream?", "Open watchlist"], { type: "NAVIGATE", path: "/demo" });
  }

  const action = buildActionForIntent(intent, text, userId);

  if (intent === "WATCHLIST") {
    return {
      success: true,
      message: "Opening your watchlist.",
      intent,
      recommendations: [],
      action: { type: "NAVIGATE", path: "/my-list" },
      suggestions: ["Show trending", "Recommend something", "Continue watching"],
    };
  }

  if (intent === "OPEN_PAGE") {
    return {
      success: true,
      message: action ? "Opening the requested page." : "I can help you jump to the app sections you need.",
      intent,
      recommendations: [],
      action,
      suggestions: ["Show trending", "Open profile", "Open settings"],
    };
  }

  if (intent === "TRENDING") {
    const recommendations = getTrendingMovies(6).map((movie) => ({ ...movie, reason: "Trending right now on HarStream" }));
    return {
      success: true,
      message: "Here are some of the hottest picks right now.",
      intent,
      recommendations,
      action: null,
      suggestions: ["Recommend something", "Sci-fi picks", "Continue watching"],
    };
  }

  if (intent === "RECOMMEND") {
    const recommendations = (getPersonalizedRecommendations(userId, 6).length ? getPersonalizedRecommendations(userId, 6) : getPopularMovies(6)).map((movie) => ({
      ...movie,
      reason: buildReason(movie),
    }));
    return {
      success: true,
      message: userId ? "I picked these based on your watch patterns and the most popular titles." : "I picked a few strong options you can start with right away.",
      intent,
      recommendations,
      action: null,
      suggestions: ["Show trending", "Something like Interstellar", "Open watchlist"],
    };
  }

  if (intent === "GENRE_SEARCH") {
    const genre = text.match(/(thriller|comedy|romance|sci-fi|science fiction|horror|action|drama|fantasy|animation)/i)?.[0];
    const recommendations = getMoviesByGenre(genre || "Drama", 6).map((movie) => ({ ...movie, reason: `${genre || "Drama"} mood match` }));
    return {
      success: true,
      message: genre ? `Here are some ${genre} picks for you.` : "Here are some great picks based on that mood.",
      intent,
      recommendations,
      action: null,
      suggestions: ["Recommend something", "Show trending", "My list"],
    };
  }

  if (intent === "SIMILAR_TO") {
    const query = text.replace(/something like|similar to|like /gi, "").trim() || "Interstellar";
    const matchedMovie = getCatalog().find((movie) => normalize(movie.title).includes(normalize(query)));
    const recommendations = matchedMovie ? getSimilarMovies(matchedMovie.id, 6)
      .map((movie) => ({ ...movie, reason: `Similar to ${matchedMovie.title}` })) : [];
    return {
      success: true,
      message: matchedMovie ? `If you liked ${matchedMovie.title}, these are the closest matches.` : `I couldn’t find “${query}” in the catalog.`,
      intent,
      recommendations,
      action: null,
      suggestions: ["Recommend something", "Show trending", "Open watchlist"],
    };
  }

  if (intent === "CONTINUE_WATCHING") {
    const recommendations = userId ? getContinueWatching(userId).map((movie) => ({ ...movie, reason: "Continue where you left off" })) : getTrendingMovies(4).map((movie) => ({ ...movie, reason: "Trending right now" }));
    return {
      success: true,
      message: userId ? "Here’s what you were watching." : "Here are some strong picks to continue with.",
      intent,
      recommendations,
      action: null,
      suggestions: ["Recommend something", "Show trending", "Open watchlist"],
    };
  }

  if (intent === "WATCH_HISTORY") {
    const recommendations = userId ? getUserWatchHistory(userId).slice(0, 6).map((entry) => ({ ...getMovieDetails(entry.movieId), reason: "In your history" })).filter(Boolean) : getTrendingMovies(4);
    return {
      success: true,
      message: userId ? "Here are the titles you’ve watched most recently." : "I can help look through your current watch history when you’re signed in.",
      intent,
      recommendations,
      action: null,
      suggestions: ["Recommend something", "Continue watching", "Open watchlist"],
    };
  }

  if (intent === "SEARCH_MOVIE") {
    const query = text.replace(/^find|^search(?: for)?|^look for|^movie called/i, "").trim() || "Interstellar";
    const recommendations = getCatalog().filter((movie) => normalize(movie.title).includes(normalize(query)))
      .slice(0, 6).map((movie) => ({ ...movie, reason: `Matched your search for ${query}` }));
    return {
      success: true,
      message: recommendations.length ? `I found titles matching “${query}”.` : `I couldn’t find “${query}” in the catalog.`,
      intent,
      recommendations,
      action: null,
      suggestions: ["Show trending", "Recommend something", "Open watchlist"],
    };
  }

  return {
    success: true,
    message: "Let’s narrow it down. What mood are you after, and which language would you like? I’m using catalog search right now, so detailed conversational answers may be limited.",
    intent: "HELP",
    recommendations: [],
    action: null,
    suggestions: ["Recommend me a movie", "Show trending", "Open watchlist"],
  };
}

export default generateChatReply;
