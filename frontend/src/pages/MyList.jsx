import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import MainLayout from "../layouts/MainLayout";
import { useAuth } from "../hooks/useAuth";
import { getWatchlist } from "../utils/watchlist";

function MyList() {
  const { user } = useAuth();
  const [movies, setMovies] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getWatchlist(controller.signal).then((items) => {
      if (controller.signal.aborted) return;
      setMovies(items);
      setError(false);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, [user?.id]);

  return (
    <MainLayout>
      <main className="screen-page screen-library">
        <div className="screen-library__header">
          <div><h1>My List</h1><p>Your saved films in one place.</p></div>
          <Link className="screen-button screen-button--glass" to="/movies">Browse films</Link>
        </div>
        {error ? <p className="screen-notice" role="alert">Couldn’t load your watchlist. Reload the page to try again.</p>
          : !movies ? <p className="screen-notice" role="status">Loading your watchlist…</p>
          : movies.length === 0 ? <p className="screen-notice">No movies in your watchlist.</p>
          : <div className="screen-poster-grid mt-4">{movies.map((movie) => <MovieCard movie={movie} key={movie.id} />)}</div>}
      </main>
    </MainLayout>
  );
}

export default MyList;
