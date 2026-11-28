import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useNavigate } from "react-router-dom";
import { getCustomMovieDetails } from "../services/videoService";
import { getMovieDetails } from "../services/tmdbService";
import VideoPlayer from "../components/player/VideoPlayer";
import VideoAsk from "../components/player/VideoAsk";
import MainLayout from "../layouts/MainLayout";
import { getYouTubeTrailer } from "../utils/trailer";
import { useAuth } from "../hooks/useAuth";

function Watch() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { user } = useAuth();
  const mediaRef = useRef(null);
  const [screen, setScreen] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      let next;
      try {
        if (/^\d+$/.test(id)) {
          const movie = await getMovieDetails(id, undefined, { signal });
          const trailer = getYouTubeTrailer(movie);
          next = trailer
            ? { title: movie.title, key: trailer.key, type: "trailer" }
            : { title: movie.title, type: "notice", detail: "There’s no trailer available for this film." };
        } else {
          const movie = await getCustomMovieDetails(id, signal);
          next = movie.status === "ready" && movie.videoUrl
            ? { type: "upload", movie }
            : { title: movie.title, type: "notice", detail: "This upload isn’t ready for playback yet." };
        }
      } catch {
        next = { title: "Video unavailable", type: "notice", detail: "We couldn’t load this video. Open the film details or browse the library." };
      }
      if (!signal.aborted) setScreen({ ...next, id });
    }
    void load();
    return () => controller.abort();
  }, [id]);

  const handleClose = useCallback(() => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/movies", { replace: true });
  }, [navigate]);

  const current = screen?.id === id ? screen : null;
  if (current?.type === "upload") {
    return (
      <VideoPlayer
        key={id}
        videoUrl={current.movie.videoUrl}
        title={current.movie.title}
        movieId={id}
        posterPath={current.movie.poster_path}
        resumeSeconds={state?.resumeSeconds}
        onClose={handleClose}
        mediaRef={mediaRef}
        preferences={user?.preferences}
        headerAction={<VideoAsk movieId={id} mediaRef={mediaRef} />}
      />
    );
  }

  return (
    <MainLayout>
      <main className="screen-page screen-library">
        {!current ? <p role="status">Loading video…</p> : <>
          <h1>{current.title}</h1>
          {current.type === "trailer" ? (
            <div className="screen-trailer">
              <iframe src={`https://www.youtube-nocookie.com/embed/${current.key}?rel=0`}
                title={`${current.title} trailer`} allow="accelerometer; encrypted-media; picture-in-picture; web-share" allowFullScreen />
            </div>
          ) : <p className="screen-notice" role="status">{current.detail}</p>}
          <div className="screen-actions mt-3">
            <Link className="screen-button screen-button--glass" to={`/movie/${encodeURIComponent(id)}`}>Film details</Link>
            <Link className="screen-button screen-button--glass" to="/movies">Browse films</Link>
          </div>
        </>}
      </main>
    </MainLayout>
  );
}

export default Watch;
