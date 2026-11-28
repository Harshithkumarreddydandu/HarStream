import { useEffect, useState } from "react";
import { FaPlay, FaInfoCircle, FaPlus } from "react-icons/fa";
import { getTrendingMovies } from "../../services/tmdbService";

function HeroBanner() {
  const [movie, setMovie] = useState(null);

  const loadHero = async () => {
    const movies = await getTrendingMovies();

    setMovie(
      movies[Math.floor(Math.random() * movies.length)]
    );
  };

  useEffect(() => {
    (async () => { await loadHero(); })();
  }, []);

  if (!movie) return null;

  return (
    <div
      style={{
        position: "relative",
        height: "90vh",
        width: "100%",
        backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        display: "flex",
        alignItems: "center",
        padding: "0 80px",
      }}
    >
      {/* Dark Gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to right, rgba(5,10,20,.95) 30%, rgba(5,10,20,.45) 70%, rgba(5,10,20,.15) 100%)",
        }}
      />

      {/* Bottom Gradient */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          width: "100%",
          height: "220px",
          background:
            "linear-gradient(transparent, #08111F)",
        }}
      />

      {/* Content */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          maxWidth: "650px",
          color: "white",
        }}
      >
        <p
          style={{
            color: "#E50914",
            fontWeight: "bold",
            letterSpacing: "2px",
            marginBottom: "10px",
          }}
        >
          HARSTREAM ORIGINALS
        </p>

        <h1
          style={{
            fontSize: "68px",
            marginBottom: "20px",
            fontWeight: "800",
          }}
        >
          {movie.title}
        </h1>

        <div
          style={{
            display: "flex",
            gap: "20px",
            marginBottom: "20px",
            fontSize: "18px",
          }}
        >
          <span>⭐ {movie.vote_average.toFixed(1)}</span>

          <span>📅 {movie.release_date}</span>

          <span>🔥 Trending</span>
        </div>

        <p
          style={{
            fontSize: "18px",
            lineHeight: "32px",
            color: "#E5E7EB",
            marginBottom: "30px",
          }}
        >
          {movie.overview.length > 220
            ? movie.overview.substring(0, 220) + "..."
            : movie.overview}
        </p>

        <div
          style={{
            display: "flex",
            gap: "20px",
          }}
        >
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "#E50914",
              color: "white",
              border: "none",
              padding: "14px 28px",
              borderRadius: "10px",
              cursor: "pointer",
              fontSize: "17px",
              fontWeight: "bold",
            }}
          >
            <FaPlay />
            Play
          </button>

          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "rgba(255,255,255,.15)",
              color: "white",
              border: "1px solid rgba(255,255,255,.2)",
              padding: "14px 28px",
              borderRadius: "10px",
              cursor: "pointer",
              fontSize: "17px",
            }}
          >
            <FaPlus />
            My List
          </button>

          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "transparent",
              color: "white",
              border: "1px solid white",
              padding: "14px 28px",
              borderRadius: "10px",
              cursor: "pointer",
              fontSize: "17px",
            }}
          >
            <FaInfoCircle />
            Details
          </button>
        </div>
      </div>
    </div>
  );
}

export default HeroBanner;