import { motion } from "framer-motion";
import { FaPlay, FaPlus, FaCheck } from "react-icons/fa";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useAuth } from "../../hooks/useAuth";
import { getBackdropUrl } from "../../utils/imageFallback";
import { formatWatchTime } from "../../utils/watchWindow";
import { getYouTubeTrailer } from "../../utils/trailer";

import { getWatchlist, toggleWatchlist } from "../../utils/watchlist";

function MovieHeader({ movie }) {
  const genres = movie.genres?.map((genre) => typeof genre === "string" ? genre : genre.name).join(" • ");
  const canPlay = (movie.status === "ready" && Boolean(movie.videoUrl)) || Boolean(getYouTubeTrailer(movie));
  const releaseYear = movie.releaseYear || movie.release_date?.slice(0, 4);
  const duration = movie.durationSeconds > 0 ? formatWatchTime(Math.ceil(movie.durationSeconds)) : movie.runtime ? `${movie.runtime} min` : "";

  const navigate = useNavigate();
  const { user } = useAuth();
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getWatchlist(controller.signal).then((items) => {
      if (!controller.signal.aborted) setSaved(items.some((item) => item.id === String(movie.id)));
    }).catch(() => {
      if (!controller.signal.aborted) {
        setSaved(false);
        toast.error("Could not load your watchlist status.");
      }
    });
    return () => controller.abort();
  }, [movie.id, user?.id]);

  const handleWatchlist = async () => {
    setSaving(true);
    try {
      setSaved(await toggleWatchlist(movie));
    } catch {
      toast.error("Could not update your watchlist.");
    } finally {
      setSaving(false);
    }
  };

  const handlePlayTrailer = () => {
    navigate(`/watch/${movie.id}`);
  };

  return (
    <div
      style={{
        position: "relative",
        minHeight: "85vh",
        backgroundImage: `url("${getBackdropUrl(movie.backdrop_path)}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to right, rgba(8,17,31,0.96), rgba(8,17,31,0.75), rgba(8,17,31,0.35))",
        }}
      />

      <motion.div
        initial={{ opacity: 0, x: -80 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8 }}
        style={{
          position: "relative",
          zIndex: 10,
          maxWidth: "720px",
          padding: "clamp(20px, 7vw, 80px)",
          color: "white",
        }}
      >
        <h1
          style={{
            fontSize: "clamp(2.1rem, 6vw, 4.4rem)",
            marginBottom: "15px",
            fontWeight: "400",
            fontFamily: "Georgia, serif",
          }}
        >
          {movie.title}
        </h1>

        <div
          style={{
            display: "flex",
            gap: "25px",
            flexWrap: "wrap",
            marginBottom: "20px",
            fontSize: "17px",
            color: "#E2E8F0",
          }}
        >
          {Number.isFinite(movie.vote_average) && <span>⭐ {movie.vote_average.toFixed(1)}</span>}
          {releaseYear && <span>📅 {releaseYear}</span>}
          {duration && <span>⏱ {duration}</span>}
        </div>

        <div
          style={{
            color: "#60A5FA",
            marginBottom: "25px",
            fontWeight: "600",
          }}
        >
          {genres}
        </div>

        <p
          style={{
            lineHeight: "32px",
            color: "#E5E7EB",
            fontSize: "17px",
            marginBottom: "40px",
          }}
        >
          {movie.overview}
        </p>

        <div
          style={{
            display: "flex",
            gap: "15px",
            flexWrap: "wrap",
          }}
        >
          {canPlay && <button
            onClick={handlePlayTrailer}
            style={{
              background: "#efd1aa",
              color: "#211b16",
              padding: "15px 35px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontWeight: "600",
              fontSize: "16px",
            }}
          >
            <FaPlay />
            {movie.videoUrl ? "Watch Full Movie" : "Watch Trailer"}
          </button>}

          <button
            onClick={handleWatchlist}
            disabled={saved === null || saving}
            aria-pressed={Boolean(saved)}
            style={{
              background: saved ? "#59432e" : "#292420",
              color: "white",
              padding: "15px 30px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontWeight: "600",
              fontSize: "16px",
            }}
          >
            {saved ? <FaCheck /> : <FaPlus />}
            {saved ? "Added" : "My List"}
          </button>

        </div>
      </motion.div>
    </div>
  );
}

export default MovieHeader;
