import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { getWatchHistory } from "../services/videoService";
import { formatWatchTime } from "../utils/watchWindow";

function History() {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getWatchHistory(controller.signal)
      .then((items) => setHistory(items))
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <MainLayout>
      <section className="container pb-5 text-light" style={{ paddingTop: 108 }}>
        <h1>Watch History</h1>
        {error && <p role="alert">Unable to load your watch history.</p>}
        {!error && !history && <p role="status">Loading your watch history…</p>}
        {history?.length === 0 && <p>Videos you watch will show up here.</p>}
        {history?.length > 0 && (
          <ul className="list-unstyled">
            {history.map((item) => (
              <li key={item.movieId} className="py-3 border-bottom border-secondary">
                <Link className="link-light fw-semibold" to={`/movie/${encodeURIComponent(item.movieId)}`}>{item.title || "Untitled video"}</Link>
                <span className="d-block text-light-emphasis">
                  {item.watchedSeconds >= item.totalDuration ? "Finished" : `${formatWatchTime(item.watchedSeconds)} watched`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MainLayout>
  );
}

export default History;
