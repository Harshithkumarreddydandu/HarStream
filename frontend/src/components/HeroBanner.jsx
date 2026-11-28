import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FaPlay, FaInfoCircle, FaStar, FaPlus, FaVolumeUp, FaVolumeMute } from "react-icons/fa";

/* Genre ID → Label mapping */
const GENRE_MAP = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
  80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
  14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
  9648: "Mystery", 10749: "Romance", 878: "Sci-Fi", 10770: "TV Movie",
  53: "Thriller", 10752: "War", 37: "Western",
};

function HeroBanner({ movie }) {
  const [muted, setMuted] = useState(true);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!movie) return;

    let isMounted = true;
    const backdropUrl = movie.backdrop_path
      ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
      : movie.backdrop || movie.poster || "";

    if (!backdropUrl) {
      const t = setTimeout(() => setLoaded(true), 0);
      return () => clearTimeout(t);
    }

    const img = new Image();
    img.onload = () => {
      if (isMounted) setLoaded(true);
    };
    img.src = backdropUrl;

    return () => {
      isMounted = false;
    };
  }, [movie]);

  if (!movie) return null;

  const backdrop = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
    : movie.backdrop || movie.poster;

  const genres = movie.genre_ids
    ? movie.genre_ids.slice(0, 3).map(id => GENRE_MAP[id]).filter(Boolean)
    : movie.genres
      ? movie.genres.slice(0, 3).map(g => g.name)
      : [];

  const year = movie.release_date
    ? new Date(movie.release_date).getFullYear()
    : movie.year || null;

  const overview = movie.overview
    ? movie.overview.slice(0, 220) + (movie.overview.length > 220 ? "…" : "")
    : "";

  return (
    <section className="hs-hero">
      <div
        className={`hs-hero-bg ${loaded ? "hs-hero-bg--loaded" : ""}`}
        style={{ backgroundImage: `url(${backdrop})` }}
      />

      <div className="hs-hero-overlay-left" />
      <div className="hs-hero-overlay-bottom" />
      <div className="hs-hero-overlay-vignette" />
      <div className="hs-hero-glow hs-hero-glow--blue" />
      <div className="hs-hero-glow hs-hero-glow--red" />

      <div className={`hs-hero-content ${loaded ? "hs-hero-content--visible" : ""}`}>
        <div className="hs-hero-badge">
          <span className="hs-hero-badge-dot" />
          FEATURED TODAY
        </div>

        {genres.length > 0 && (
          <div className="hs-hero-genres">
            {genres.map(g => (
              <span key={g} className="hs-hero-genre-chip">{g}</span>
            ))}
          </div>
        )}

        <h1 className="hs-hero-title">{movie.title}</h1>

        <div className="hs-hero-info-row">
          {movie.vote_average > 0 && (
            <div className="hs-hero-stat hs-hero-stat--gold">
              <FaStar />
              <strong>{movie.vote_average?.toFixed(1)}</strong>
              <span>IMDb</span>
            </div>
          )}
          {year && (
            <div className="hs-hero-stat">
              <span>{year}</span>
            </div>
          )}
          {movie.runtime && (
            <div className="hs-hero-stat">
              <span>{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>
            </div>
          )}
          <div className="hs-hero-stat hs-hero-stat--hd">4K HD</div>
        </div>

        <p className="hs-hero-overview">{overview}</p>

        <div className="hs-hero-buttons">
          <Link to={`/movie/${movie.id}`} className="hs-btn-watch">
            <FaPlay />
            Watch Now
          </Link>
          <Link to={`/movie/${movie.id}`} className="hs-btn-details">
            <FaInfoCircle />
            More Info
          </Link>
          <button className="hs-btn-add" title="Add to Watchlist">
            <FaPlus />
          </button>
        </div>
      </div>

      <button
        className="hs-hero-mute"
        onClick={() => setMuted(v => !v)}
        title={muted ? "Unmute" : "Mute"}
      >
        {muted ? <FaVolumeMute /> : <FaVolumeUp />}
      </button>

      {!loaded && (
        <div className="hs-hero-skeleton">
          <div className="hs-hero-skeleton-badge shimmer" />
          <div className="hs-hero-skeleton-title shimmer" />
          <div className="hs-hero-skeleton-title hs-hero-skeleton-title--sm shimmer" />
          <div className="hs-hero-skeleton-text shimmer" />
          <div className="hs-hero-skeleton-text hs-hero-skeleton-text--short shimmer" />
          <div className="hs-hero-skeleton-btns">
            <div className="shimmer" style={{ height: "54px", width: "160px", borderRadius: "16px" }} />
            <div className="shimmer" style={{ height: "54px", width: "130px", borderRadius: "16px" }} />
          </div>
        </div>
      )}

      <style>{`
        .hs-hero {
          position: relative;
          height: 92vh;
          min-height: 600px;
          display: flex;
          align-items: flex-end;
          padding: 0 8% 7%;
          overflow: hidden;
        }
        .hs-hero-bg {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center 20%;
          transform: scale(1.06);
          transition: opacity 1s ease, transform 0.8s ease;
          opacity: 0;
        }
        .hs-hero-bg--loaded {
          opacity: 1;
          transform: scale(1);
        }
        .hs-hero-overlay-left {
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg, rgba(2, 8, 16, 0.97) 0%, rgba(2, 8, 16, 0.75) 45%, rgba(2, 8, 16, 0.25) 75%, transparent 100%);
        }
        .hs-hero-overlay-bottom {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, transparent 40%, rgba(2, 8, 16, 0.65) 75%, rgba(2, 8, 16, 0.95) 100%);
        }
        .hs-hero-overlay-vignette {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at center, transparent 50%, rgba(2, 8, 16, 0.35) 100%);
        }
        .hs-hero-glow {
          position: absolute;
          width: 500px;
          height: 500px;
          border-radius: 50%;
          filter: blur(130px);
          opacity: 0.14;
          pointer-events: none;
        }
        .hs-hero-glow--blue {
          background: #2563EB;
          top: -100px;
          left: -80px;
        }
        .hs-hero-glow--red {
          background: #8B5CF6;
          bottom: -150px;
          right: 5%;
        }
        .hs-hero-content {
          position: relative;
          z-index: 5;
          max-width: 750px;
          opacity: 0;
          transform: translateY(20px);
          transition: opacity 0.8s ease 0.3s, transform 0.8s ease 0.3s;
        }
        .hs-hero-content--visible {
          opacity: 1;
          transform: translateY(0);
        }
        .hs-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          color: #38BDF8;
          font-size: 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.28em;
          font-weight: 700;
          margin-bottom: 18px;
        }
        .hs-hero-badge-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: linear-gradient(135deg, #38BDF8, #A78BFA);
          box-shadow: 0 0 25px rgba(56, 189, 248, 0.45);
        }
        .hs-hero-genres {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 26px;
        }
        .hs-hero-genre-chip {
          color: white;
          background: rgba(15, 23, 42, 0.88);
          border: 1px solid rgba(255,255,255,0.08);
          padding: 10px 16px;
          border-radius: 999px;
          font-size: 0.88rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          box-shadow: 0 14px 40px rgba(0,0,0,0.18);
        }
        .hs-hero-title {
          margin: 0 0 22px;
          font-size: clamp(3rem, 5vw, 5.2rem);
          line-height: 0.95;
          max-width: 95%;
          letter-spacing: -0.05em;
          text-shadow: 0 24px 80px rgba(0, 0, 0, 0.35);
        }
        .hs-hero-info-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 28px;
        }
        .hs-hero-stat {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 14px 18px;
          border-radius: 18px;
          background: rgba(255,255,255,0.05);
          color: #CBD5E1;
          font-weight: 700;
          min-width: 100px;
        }
        .hs-hero-stat--gold {
          background: rgba(255,215,0,0.12);
          color: #FBBF24;
        }
        .hs-hero-stat--hd {
          background: rgba(56, 189, 248, 0.15);
          color: #38BDF8;
        }
        .hs-hero-overview {
          max-width: 700px;
          margin: 0 0 36px;
          color: rgba(226, 232, 240, 0.92);
          font-size: 1.05rem;
          line-height: 1.75;
          letter-spacing: 0.01em;
        }
        .hs-hero-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
        }
        .hs-btn-watch,
        .hs-btn-details,
        .hs-btn-add {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          border-radius: 999px;
          font-weight: 700;
          letter-spacing: 0.01em;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .hs-btn-watch {
          padding: 16px 28px;
          background: linear-gradient(135deg, #2563EB, #8B5CF6);
          color: white;
          box-shadow: 0 20px 40px rgba(37, 99, 235, 0.35);
        }
        .hs-btn-details {
          padding: 16px 28px;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(255,255,255,0.06);
          color: white;
        }
        .hs-btn-add {
          padding: 16px 22px;
          border: 1px solid rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.05);
          color: #CBD5E1;
        }
        .hs-btn-watch:hover,
        .hs-btn-details:hover,
        .hs-btn-add:hover {
          transform: translateY(-3px);
        }
        .hs-hero-mute {
          position: absolute;
          right: 8%;
          top: 52px;
          width: 58px;
          height: 58px;
          border-radius: 18px;
          border: 1px solid rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.05);
          color: white;
          display: grid;
          place-items: center;
          z-index: 6;
          backdrop-filter: blur(18px);
        }
        .hs-hero-mute:hover { transform: translateY(-2px); }
        .hs-hero-skeleton {
          position: absolute;
          inset: 0;
          padding: 72px 0 0 8%;
          z-index: 6;
          display: flex;
          flex-direction: column;
          gap: 22px;
        }
        .hs-hero-skeleton-badge,
        .hs-hero-skeleton-title,
        .hs-hero-skeleton-text,
        .hs-hero-skeleton-btns > div {
          background: linear-gradient(90deg, rgba(255,255,255,0.08), rgba(255,255,255,0.16), rgba(255,255,255,0.08));
          background-size: 200% 100%;
        }
        .hs-hero-skeleton-badge {
          width: 160px;
          height: 14px;
          border-radius: 999px;
        }
        .hs-hero-skeleton-title {
          width: 70%;
          height: 48px;
          border-radius: 18px;
        }
        .hs-hero-skeleton-title--sm {
          width: 40%;
          height: 38px;
        }
        .hs-hero-skeleton-text {
          width: 100%;
          height: 18px;
          border-radius: 12px;
        }
        .hs-hero-skeleton-text--short { width: 80%; }
        .hs-hero-skeleton-btns {
          display: flex;
          gap: 16px;
          margin-top: 12px;
        }
        .shimmer {
          animation: shimmer 1.8s infinite;
          background: linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.04) 100%);
          background-size: 200% 100%;
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @media (max-width: 1080px) {
          .hs-hero { min-height: 72vh; padding: 0 6% 6%; }
        }
        @media (max-width: 780px) {
          .hs-hero { min-height: 78vh; padding: 0 5% 5%; }
          .hs-hero-title { font-size: clamp(2.6rem, 10vw, 3.4rem); }
          .hs-hero-stat { min-width: auto; padding: 12px 14px; }
          .hs-hero-buttons { flex-direction: column; align-items: stretch; }
          .hs-hero-mute { top: 18px; right: 5%; }
        }
      `}</style>
    </section>
  );
}

export default HeroBanner;
