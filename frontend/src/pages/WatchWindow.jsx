import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaClock, FaFilm, FaPlay } from "react-icons/fa";
import MainLayout from "../layouts/MainLayout";
import { useAuth } from "../hooks/useAuth";
import { getCustomMovies, getWatchHistory } from "../services/videoService";
import { buildWatchWindow, formatWatchTime } from "../utils/watchWindow";
import "./WatchWindow.css";

const presets = [15, 30, 45, 60, 90];
const bufferMinutes = 5;

function WatchWindow() {
  const { user, isAdmin } = useAuth();
  const [budget, setBudget] = useState("45");
  const [leaveBuffer, setLeaveBuffer] = useState(true);
  const [library, setLibrary] = useState({ movies: null, history: [], historyUnavailable: false, error: false });
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.allSettled([
      getCustomMovies(signal),
      userId ? getWatchHistory(signal) : Promise.resolve([]),
    ]).then(([catalog, progress]) => {
      if (signal.aborted) return;
      setLibrary({
        movies: catalog.status === "fulfilled" ? catalog.value : [],
        history: progress.status === "fulfilled" ? progress.value : [],
        historyUnavailable: progress.status === "rejected",
        error: catalog.status === "rejected",
      });
    });

    return () => controller.abort();
  }, [attempt, userId]);

  const minutes = Number(budget);
  const validBudget = Number.isInteger(minutes) && minutes >= 1 && minutes <= 360;
  const reserve = leaveBuffer ? bufferMinutes : 0;
  const { fits, closest } = validBudget && library.movies
    ? buildWatchWindow(library.movies, library.history, minutes, reserve)
    : { fits: [], closest: null };
  const closestBudget = closest && Math.ceil(closest.remainingSeconds / 60) + reserve;

  return (
    <MainLayout>
      <section className="watch-window" aria-labelledby="watch-window-title">
        <header className="watch-window__hero">
          <span className="watch-window__hero-icon" aria-hidden="true"><FaClock /></span>
          <div>
            <h1 id="watch-window-title">Watch Window</h1>
            <p>See what you can finish before you have to go. Pick the time you have and we’ll count only the minutes you have left to watch.</p>
          </div>
        </header>

        <fieldset className="watch-window__controls">
          <legend>How much time do you have?</legend>
          <div className="watch-window__budget">
            {presets.map((option) => (
              <button key={option} type="button" aria-pressed={minutes === option} onClick={() => setBudget(String(option))}>
                {option} min
              </button>
            ))}
            <label className="watch-window__custom">
              Minutes
              <input
                type="number"
                min="1"
                max="360"
                step="1"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                aria-invalid={!validBudget}
              />
            </label>
          </div>
          <label className="watch-window__buffer">
            <input type="checkbox" checked={leaveBuffer} onChange={(event) => setLeaveBuffer(event.target.checked)} />
            Leave 5 minutes spare
          </label>
        </fieldset>

        <div className="watch-window__results">
          <div className="watch-window__results-heading">
            <h2>Fits your window</h2>
            <span role="status">
              {library.movies && validBudget && !library.error ? `${fits.length} ${fits.length === 1 ? "title" : "titles"}` : ""}
            </span>
          </div>

          {library.historyUnavailable && <p role="status">Watch history is unavailable. Times are based on starting each title from the beginning.</p>}
          {!library.movies && <p role="status">Loading the streaming library…</p>}
          {library.error && (
            <p role="alert">The streaming library is unavailable.{" "}
              <button type="button" className="watch-window__text-button" onClick={() => {
                setLibrary({ movies: null, history: [], historyUnavailable: false, error: false });
                setAttempt((value) => value + 1);
              }}>Try again</button>
            </p>
          )}
          {!validBudget && <p role="status">Enter a whole number from 1 to 360 minutes.</p>}
          {library.movies && validBudget && !library.error && fits.length === 0 && (
            <div className="watch-window__empty">
              {closest ? (
                <>
                  <p><strong>{closest.movie.title}</strong> is the closest fit. It needs a {closestBudget}-minute window{leaveBuffer ? " with your buffer" : ""}.</p>
                  {closestBudget <= 360 && <button type="button" className="watch-window__text-button" onClick={() => setBudget(String(closestBudget))}>Use {closestBudget} minutes</button>}
                </>
              ) : (
                <>
                  <p>No playable titles with watch times are available right now.</p>
                  <Link to="/demo">Try the sample stream</Link>
                  {isAdmin && <Link to="/upload">Upload a video</Link>}
                </>
              )}
            </div>
          )}

          {fits.length > 0 && (
            <ul className="watch-window__list">
              {fits.map(({ movie, resumeSeconds, remainingSeconds, spareSeconds }) => (
                <li key={movie.id}>
                  <span className="watch-window__poster" aria-hidden="true">
                    <FaFilm />
                    {movie.poster_path && <img src={movie.poster_path} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />}
                  </span>
                  <div className="watch-window__pick">
                    <h3>{movie.title}</h3>
                    <p>{formatWatchTime(Math.ceil(remainingSeconds))} to {resumeSeconds > 0 ? "finish" : "watch"} · {formatWatchTime(spareSeconds)} spare</p>
                    {resumeSeconds > 0 && <div
                      className="watch-window__progress"
                      role="progressbar"
                      aria-label={`${movie.title} watch progress`}
                      aria-valuenow={Math.round(resumeSeconds / (resumeSeconds + remainingSeconds) * 100)}
                    >
                      <span style={{ width: `${resumeSeconds / (resumeSeconds + remainingSeconds) * 100}%` }} />
                    </div>}
                  </div>
                  <Link
                    className="watch-window__play"
                    to={user ? `/watch/${encodeURIComponent(movie.id)}` : "/login"}
                    state={user ? { resumeSeconds } : { watchMovieId: String(movie.id) }}
                    aria-label={`${user ? (resumeSeconds > 0 ? "Resume" : "Watch") : "Sign in to watch"} ${movie.title}`}
                  >
                    <FaPlay aria-hidden="true" /> {user ? (resumeSeconds > 0 ? "Resume" : "Watch") : "Sign in"}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </MainLayout>
  );
}

export default WatchWindow;
