import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaArrowRight, FaSearch, FaTimes } from "react-icons/fa";
import MainLayout from "../layouts/MainLayout";
import MovieCard from "../components/MovieCard";
import { getCustomMovies } from "../services/videoService";
import { getPreferredLanguage, LANGUAGE_OPTIONS, setPreferredLanguage } from "../utils/language";
import tmdbApi, { tmdbConfigured } from "../api/tmdbApi";

const collections = [
  { id: "uploaded", label: "HarStream uploads" },
  { id: "trending", label: "Trending", path: "/trending/movie/week" },
  { id: "top_rated", label: "Top rated", path: "/movie/top_rated" },
  { id: "now", label: "Now playing", path: "/movie/now_playing" },
  { id: "upcoming", label: "Coming soon", path: "/movie/upcoming" },
  { id: "action", label: "Action", genre: 28 },
  { id: "comedy", label: "Comedy", genre: 35 },
  { id: "romance", label: "Romance", genre: 10749 },
  { id: "scifi", label: "Science fiction", genre: 878 },
  { id: "horror", label: "Horror", genre: 27 },
  { id: "thriller", label: "Thriller", genre: 53 },
  { id: "animation", label: "Animation", genre: 16 },
  { id: "drama", label: "Drama", genre: 18 },
];
const sortChoices = [
  ["popularity.desc", "Most popular"],
  ["vote_average.desc", "Highest rated"],
  ["release_date.desc", "Newest first"],
];
const defaultCollection = collections[tmdbConfigured ? 1 : 0];

export default function Movies() {
  const [params, setParams] = useSearchParams();
  const collection = collections.find(({ id }) => id === params.get("genre")) ?? defaultCollection;
  const term = params.get("q") ?? "";
  const query = term.trim();
  const sort = sortChoices.some(([value]) => value === params.get("sort")) ? params.get("sort") : sortChoices[0][0];
  const page = Math.max(1, Math.min(500, Number.parseInt(params.get("page"), 10) || 1));
  const [language, setLanguage] = useState(getPreferredLanguage);
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(false);
  const [feed, setFeed] = useState(null);
  const external = collection.id !== "uploaded";
  const key = JSON.stringify([collection.id, query, sort, page, language]);

  useEffect(() => {
    const controller = new AbortController();
    getCustomMovies(controller.signal).then((movies) => {
      if (!controller.signal.aborted) {
        setCatalog(movies.filter(({ status, videoUrl }) => status === "ready" && videoUrl));
      }
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogError(true);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!external || !tmdbConfigured) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const path = query ? "/search/movie" : collection.path ?? "/discover/movie";
        const { data } = await tmdbApi.get(path, {
          signal: controller.signal,
          params: {
            page,
            language,
            ...(query ? { query, include_adult: false } : {}),
            ...(!query && collection.genre ? { with_genres: collection.genre, sort_by: sort, include_adult: false } : {}),
          },
        });
        if (!controller.signal.aborted) {
          setFeed({ key, films: data.results || [], more: page < Math.min(500, data.total_pages), error: false });
        }
      } catch {
        if (!controller.signal.aborted) setFeed({ key, films: [], more: false, error: true });
      }
    }, query ? 250 : 0);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [collection, external, key, language, page, query, sort]);

  function change(fields, replace = false) {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(fields)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setParams(next, { replace });
  }

  const currentFeed = feed?.key === key ? feed : null;
  const showLocal = !external || Boolean(query) || !tmdbConfigured || Boolean(currentFeed?.error);
  const local = (catalog ?? []).filter((movie) => {
    if (!query) return true;
    return [movie.title, movie.overview, ...(movie.genres || []), ...(movie.cast || [])]
      .some((entry) => typeof entry === "string" && entry.toLowerCase().includes(query.toLowerCase()));
  });

  return (
    <MainLayout>
      <main className="screen-page screen-library">
        <div className="screen-library__header">
          <div>
            <h1>Browse films</h1>
            <p>Stream HarStream uploads or discover films and trailers.</p>
          </div>
          <label className="screen-library__search">
            <FaSearch aria-hidden="true" />
            <input type="search" aria-label="Search films" placeholder="Search films…" value={term}
              onChange={(event) => change({ q: event.target.value.slice(0, 150), page: null }, true)} />
            {term && <button type="button" onClick={() => change({ q: null, page: null })} aria-label="Clear search"><FaTimes aria-hidden="true" /></button>}
          </label>
        </div>

        <nav className="screen-library__tabs" aria-label="Film collections">
          {collections.filter(({ id }) => id === "uploaded" || tmdbConfigured || id === collection.id)
            .map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={collection.id === id}
                onClick={() => change({ genre: id, page: null, q: null })}>{label}</button>
            ))}
        </nav>

        {external && tmdbConfigured && (
          <div className="screen-library__filters">
            <label>Language <select value={language} onChange={(event) => {
              setLanguage(setPreferredLanguage(event.target.value));
              if (page !== 1) change({ page: null });
            }}>
              {LANGUAGE_OPTIONS.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
            </select></label>
            {collection.genre && !query && <label>Sort <select value={sort} onChange={(event) => change({ sort: event.target.value, page: null })}>
              {sortChoices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>}
          </div>
        )}

        {external && (!tmdbConfigured || currentFeed?.error) &&
          <p className="screen-notice" role="status">Film discovery is unavailable. HarStream uploads and the <Link to="/demo">interactive demo</Link> are available here.</p>}
        {showLocal && (
          <section className="screen-section screen-library__group" aria-labelledby="uploads">
            <div className="screen-section__heading"><h2 id="uploads">HarStream uploads</h2>{catalog && <p>{local.length} {local.length === 1 ? "film" : "films"}</p>}</div>
            {catalogError ? <p className="screen-notice" role="alert">Couldn’t load HarStream uploads. <button type="button" onClick={() => window.location.reload()}>Reload</button></p>
              : !catalog ? <p role="status">Loading uploads…</p>
              : local.length ? <div className="screen-poster-grid">{local.map((movie) => <MovieCard movie={movie} key={movie.id} />)}</div>
              : <div className="screen-library__empty"><p>{query ? "No uploaded films match your search." : "There are no ready uploads yet."}</p><Link to="/demo">Play Night Crossing</Link></div>}
          </section>
        )}
        {external && tmdbConfigured && !currentFeed?.error && (
          <section className="screen-section screen-library__group" aria-labelledby="discovery">
            <div className="screen-section__heading"><h2 id="discovery">{query ? "Discovery results" : collection.label}</h2><p>Film details and trailers via TMDB</p></div>
            {!currentFeed ? <p role="status">Loading films…</p>
              : currentFeed.films.length ? <div className="screen-poster-grid">{currentFeed.films.map((movie) => <MovieCard movie={movie} key={movie.id} />)}</div>
              : <p className="screen-notice">No films found.</p>}
            {currentFeed && (page > 1 || currentFeed.more) && (
              <nav className="screen-library__pagination" aria-label="Results pages">
                <button type="button" disabled={page === 1} onClick={() => change({ page: page > 2 ? page - 1 : null })}><FaArrowLeft aria-hidden="true" /> Previous</button>
                <span>Page {page}</span>
                <button type="button" disabled={!currentFeed.more} onClick={() => change({ page: page + 1 })}>Next <FaArrowRight aria-hidden="true" /></button>
              </nav>
            )}
          </section>
        )}
      </main>
    </MainLayout>
  );
}
