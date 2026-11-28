import { getTrendingMovies, searchMovies } from '../services/tmdbService.js';

const ROUTE_HINTS = {
  '/': 'You are on the main experience page, where the latest content is showcased.',
  '/my-list': 'Your watchlist is ready for you.',
  '/profile': 'Your profile and saved activity are here.',
  '/history': 'Your watch history lives here.',
  '/upload': 'You can upload content from this screen.',
  '/ai': 'The AI recommendation space is open for you.',
  '/login': 'The login page is ready when you want to sign in.',
  '/signup': 'The signup page is ready when you want to create an account.',
};

const normalize = (value = '') => value.toLowerCase().trim();

export const buildAssistantReply = async (input, context = {}) => {
  const query = normalize(input);
  const pathname = context.pathname || '/';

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

  if (query.includes('home') || query.includes('main page') || query.includes('start')) {
    return {
      text: 'I can bring you back to the home experience so you can browse featured titles again.',
      action: { type: 'navigate', to: '/' },
      suggestions: ['Go home', 'Show trending', 'Recommend something'],
    };
  }

  if (query.includes('login') || query.includes('sign in')) {
    return {
      text: 'I can open the sign-in screen for you right away.',
      action: { type: 'navigate', to: '/login' },
      suggestions: ['Open login', 'Create account', 'Show home'],
    };
  }

  if (query.includes('signup') || query.includes('sign up') || query.includes('register')) {
    return {
      text: 'I can take you to the account creation page so you can get started.',
      action: { type: 'navigate', to: '/signup' },
      suggestions: ['Open signup', 'Go to login', 'Go home'],
    };
  }

  if (query.includes('profile')) {
    return {
      text: 'Your profile page keeps your preferences and activity in one place.',
      action: { type: 'navigate', to: '/profile' },
      suggestions: ['Open profile', 'Show history', 'Recommend something for tonight'],
    };
  }

  if (query.includes('history')) {
    return {
      text: 'I can open your viewing history so you can jump back into what you watched earlier.',
      action: { type: 'navigate', to: '/history' },
      suggestions: ['Open history', 'Go to watchlist', 'Find a new movie'],
    };
  }

  if (query.includes('upload') || query.includes('add movie')) {
    return {
      text: 'You can upload a movie from the upload page. Just pick your file, add the details, and submit it to make it available in the library.',
      action: { type: 'navigate', to: '/upload' },
      suggestions: ['Open upload page', 'Show recommendations', 'Help me browse'],
    };
  }

  if (query.includes('recommend') || query.includes('suggest') || query.includes('movie for me')) {
    const movies = await getTrendingMovies();
    return {
      text: 'I can recommend something right now. I’m pulling a few strong picks from the current catalog for you.',
      movies: movies.slice(0, 6),
      suggestions: ['Action movies', 'Romantic movies', 'Sci-fi picks'],
    };
  }

  if (query.includes('trending') || query.includes('popular')) {
    const movies = await getTrendingMovies();
    return {
      text: 'These are the hottest picks on HarStream right now.',
      movies: movies.slice(0, 6),
      suggestions: ['Show action', 'Show romance', 'Show sci-fi'],
    };
  }

  if (query.includes('action')) {
    const movies = await searchMovies('action');
    return {
      text: 'Here are some action-heavy options to kick things up a notch.',
      movies: movies.slice(0, 6),
      suggestions: ['More comedy', 'More romance', 'Surprise me'],
    };
  }

  if (query.includes('comedy') || query.includes('funny')) {
    const movies = await searchMovies('comedy');
    return {
      text: 'A lighter mood is a great choice. These comedies should fit nicely.',
      movies: movies.slice(0, 6),
      suggestions: ['More action', 'Romance picks', 'Sci-fi picks'],
    };
  }

  if (query.includes('romance') || query.includes('love')) {
    const movies = await searchMovies('romance');
    return {
      text: 'I have a few warm, romantic options ready for you.',
      movies: movies.slice(0, 6),
      suggestions: ['Show trending', 'Show action', 'Show sci-fi'],
    };
  }

  if (query.includes('sci-fi') || query.includes('science fiction') || query.includes('space')) {
    const movies = await searchMovies('sci fi');
    return {
      text: 'These sci-fi picks are perfect if you want a more futuristic vibe.',
      movies: movies.slice(0, 6),
      suggestions: ['Show trending', 'Show action', 'Show romance'],
    };
  }

  if (query.includes('hello') || query.includes('hi') || query.includes('help')) {
    return {
      text: 'Hello! I can help you browse movies, recommend content, explain how the app works, and guide you to pages like your watchlist, history, profile, or upload area.',
      suggestions: ['Recommend me a movie', 'Show me trending', 'How do I upload a movie?'],
    };
  }

  if (query.includes('what can you do')) {
    return {
      text: 'I can recommend movies, show popular titles, explain the app, and help you jump to important pages like your watchlist, profile, history, and upload screen.',
      suggestions: ['Open my watchlist', 'Show trending', 'Explain the app'],
    };
  }

  const routeNote = ROUTE_HINTS[pathname];
  return {
    text: routeNote ? `${routeNote} I can also help you find something to watch right now.` : 'I’m tuned to help you browse HarStream more naturally. Try asking for a genre, a mood, or where to go in the app.',
    suggestions: ['Recommend something', 'Show trending', 'Open my watchlist'],
  };
};
