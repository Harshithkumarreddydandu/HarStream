import { readDB } from "./db.js";

const normalize = (v = "") => String(v).toLowerCase().trim();

const genreMap = {
  action: 28,
  comedy: 35,
  romance: 10749,
  love: 10749,
  horror: 27,
  thriller: 53,
  drama: 18,
  family: 10751,
  documentary: 99,
  animation: 16,
  fantasy: 14,
  crime: 80,
  mystery: 9648,
  scifi: 878,
  "sci-fi": 878,
  "science fiction": 878,
};

function searchMoviesLocal(term, max = 6) {
  const movies = readDB("movies.json") || [];
  const q = normalize(term);
  if (!q) return movies.slice(0, max);

  // match by title
  const byTitle = movies.filter((m) => normalize(m.title || m.name || "").includes(q));
  if (byTitle.length > 0) return byTitle.slice(0, max);

  // match by genre keywords
  const id = Object.entries(genreMap).find(([k]) => q.includes(k))?.[1];
  if (id) {
    const byGenre = movies.filter((m) => Array.isArray(m.genre_ids) && m.genre_ids.includes(id));
    if (byGenre.length > 0) return byGenre.slice(0, max);
  }

  // fallback - return first N
  return movies.slice(0, max);
}

export async function buildAssistantReply(input, context = {}) {
  const query = normalize(input);

  if (!query) {
    return {
      text: 'I’m here to help with browsing, recommendations, uploads, and app navigation. Ask me anything about HarStream.',
      suggestions: ['Recommend me a movie', 'Show me trending', 'How do I upload a movie?'],
    };
  }

  if (query.includes('watchlist') || query.includes('my list')) {
    return {
      text: 'I can take you to your watchlist so you can keep track of movies you want to revisit.',
      action: { type: 'navigate', to: '/my-list' },
      suggestions: ['Open my list', 'Show my profile', 'What is popular right now?'],
    };
  }

  if (query.includes('recommend') || query.includes('suggest') || query.includes('movie for me')) {
    const movies = searchMoviesLocal(query, 6);
    return {
      text: 'I can recommend something right now. Here are a few picks from the catalog for you.',
      movies,
      suggestions: ['Action movies', 'Romantic movies', 'Sci-fi picks'],
    };
  }

  if (query.includes('trending') || query.includes('popular')) {
    const movies = readDB('movies.json') || [];
    return {
      text: 'These are the hottest picks on HarStream right now.',
      movies: movies.slice(0, 6),
      suggestions: ['Show action', 'Show romance', 'Show sci-fi'],
    };
  }

  if (query.includes('action') || query.includes('comedy') || query.includes('romance') || query.includes('sci-fi') || query.includes('horror')) {
    const movies = searchMoviesLocal(query, 6);
    return {
      text: `Here are some selections for "${input}".`,
      movies,
      suggestions: ['More like this', 'Show trending', 'Open my watchlist'],
    };
  }

  if (query.includes('upload') || query.includes('add movie')) {
    return {
      text: 'You can upload a movie from the upload page. Pick a file, add details, and submit to make it available.',
      action: { type: 'navigate', to: '/upload' },
      suggestions: ['Open upload page', 'Show recommendations', 'Help me browse'],
    };
  }

  if (query.includes('hello') || query.includes('hi') || query.includes('help')) {
    return {
      text: 'Hello! I can help you browse movies, recommend content, explain how the app works, and guide you to pages like your watchlist, history, profile, or upload area.',
      suggestions: ['Recommend me a movie', 'Show me trending', 'How do I upload a movie?'],
    };
  }

  // Default fallback
  const movies = searchMoviesLocal(query, 6);
  return {
    text: `I’m tuned to help you browse HarStream more naturally. Try asking for a genre, a mood, or a specific movie. I found a few results for "${input}".`,
    movies,
    suggestions: ['Recommend something', 'Show trending', 'Open my watchlist'],
  };
}

export default buildAssistantReply;
