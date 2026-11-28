import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaClock, FaPlay, FaRegCommentDots, FaUsers } from "react-icons/fa";
import BrandReveal from "../intro/BrandReveal.jsx";
import MainLayout from "../layouts/MainLayout";
import MovieRow from "../components/MovieRow";
import { useAuth } from "../hooks/useAuth";
import { getCustomMovies, getWatchHistory } from "../services/videoService";
import { getTrendingMovies } from "../services/tmdbService";
import { tmdbConfigured } from "../api/tmdbApi";
import { getWatchlist } from "../utils/watchlist";
import { getPreferredLanguage } from "../utils/language";

const poster = `${import.meta.env.BASE_URL}demo/night-crossing/poster.jpg`;
const tools = [
  { title: "Watch Window", icon: FaClock, href: "/watch-window", detail: "Find something you can finish in the time you have." },
  { title: "Ask HarAI", icon: FaRegCommentDots, href: "/ai", detail: "Compare films, narrow down a mood, or ask a follow-up." },
  { title: "Watch Party", icon: FaUsers, href: "/watch-party", detail: "Share a room with friends and keep everyone in sync." },
];

function Home() {
  const { user } = useAuth();
  const [streams, setStreams] = useState([]);
  const [trending, setTrending] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getCustomMovies(signal).then((items) => {
      if (!signal.aborted) setStreams(items.filter(({ status, videoUrl }) => status === "ready" && videoUrl));
    }).catch(() => {});
    if (tmdbConfigured) {
      getTrendingMovies(getPreferredLanguage(), { signal }).then((items) => {
        if (!signal.aborted) setTrending(items);
      }).catch(() => {
        if (!signal.aborted) setTrending([]);
      });
    }
    return () => controller.abort();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getWatchlist(signal).then((items) => {
      if (!signal.aborted) setWatchlist(items);
    }).catch(() => {
      if (!signal.aborted) setWatchlist([]);
    });
    const activity = userId ? getWatchHistory(signal) : Promise.resolve([]);
    activity.then((items) => {
      if (!signal.aborted) setHistory(items);
    }).catch(() => {
      if (!signal.aborted) setHistory([]);
    });
    return () => controller.abort();
  }, [userId]);

  const readyById = new Map(streams.map((movie) => [String(movie.id), movie]));
  const resume = history.flatMap((entry) => {
    const movie = readyById.get(String(entry.movieId));
    const progress = entry.watchedSeconds / entry.totalDuration;
    return movie && progress > 0 && progress < 0.95
      ? [{ ...movie, progress, resumeSeconds: entry.watchedSeconds }] : [];
  });

  return (
    <MainLayout>
      <BrandReveal />
      <main className="screen-page screen-home">
        <section className="screen-feature" aria-labelledby="featured-title">
          <img className="screen-feature__image" src={poster} alt="" fetchPriority="high" />
          <div className="screen-feature__content">
            <p className="screen-kicker"><span /> Featured short</p>
            <h1 id="featured-title">Night <em>Crossing</em></h1>
            <p className="screen-feature__meta">24 sec <span aria-hidden="true">·</span> Adaptive streaming sample</p>
            <p className="screen-feature__description">A ferry crosses a quiet inlet at blue hour. Try the player, switch quality, or pick up where you left off.</p>
            <div className="screen-actions">
              <Link to="/demo" className="screen-button screen-button--primary"><FaPlay aria-hidden="true" /> Play sample</Link>
              <Link to="/movies" className="screen-button screen-button--glass">Browse films <FaArrowRight aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        <MovieRow title="Continue watching" movies={resume} seeAllLink="/history" resume />
        <MovieRow title="Available to stream" movies={streams} seeAllLink="/movies?genre=uploaded" />
        <MovieRow title="Trending films" subtitle="Discover titles and trailers" movies={trending} seeAllLink="/movies?genre=trending" />

        <section className="screen-section screen-tools" aria-labelledby="watch-tools">
          <h2 id="watch-tools">Make it a movie night</h2>
          <div className="screen-tools__grid">
            {tools.map(({ title, icon: Icon, href, detail }) => (
              <Link key={href} to={href} className="screen-tool">
                <span className="screen-tool__icon"><Icon aria-hidden="true" /></span>
                <span><strong>{title}</strong><small>{detail}</small></span>
                <FaArrowRight className="screen-tool__arrow" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {userId && <MovieRow title="My List" movies={watchlist} seeAllLink="/my-list" />}
      </main>
    </MainLayout>
  );
}

export default Home;
