import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { getMovieDetails } from "../services/tmdbService";
import { getCustomMovieDetails } from "../services/videoService";

import MovieHeader from "../components/movie/MovieHeader";
import MovieOverview from "../components/movie/MovieOverview";
import MovieTrailer from "../components/movie/MovieTrailer";
import MovieCast from "../components/movie/MovieCast";
import SimilarMovies from "../components/movie/SimilarMovies";
import BackButton from "../components/BackButton";

function MovieDetails() {
  const { id } = useParams();

  const [movie, setMovie] = useState(null);
  const [isCustom, setIsCustom] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMovie = async () => {
      try {
        setLoading(true);

        if (!/^\d+$/.test(id)) {
          const customMovie =
            await getCustomMovieDetails(id);

          if (customMovie) {
            setMovie(customMovie);
            setIsCustom(true);
            return;
          }
        }

        const tmdbMovie =
          await getMovieDetails(id);

        setMovie(tmdbMovie);
        setIsCustom(false);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadMovie();
  }, [id]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#08111F",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          color: "white",
        }}
      >
        <div
          style={{
            width: "70px",
            height: "70px",
            border: "6px solid #1E293B",
            borderTop: "6px solid #2563EB",
            borderRadius: "50%",
            animation:
              "spin 1s linear infinite",
          }}
        />

        <h2 style={{ marginTop: 25 }}>
          Loading Movie...
        </h2>

        <style>{`
          @keyframes spin {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  if (!movie) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#08111F",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          color: "white",
          fontSize: "28px",
        }}
      >
        Movie Not Found
      </div>
    );
  }

  const cast = isCustom
    ? movie.cast || []
    : movie.credits?.cast || [];

  const similar = isCustom
    ? []
    : movie.similar?.results || [];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#08111F",
        color: "white",
        fontFamily: "Outfit, sans-serif",
      }}
    >
      <BackButton />

      <MovieHeader
        key={movie.id}
        movie={movie}
      />

      <div
        style={{
          maxWidth: "1180px",
          margin: "0 auto",
          padding: "36px 24px 80px",
          display: "grid",
          gap: "36px",
        }}
      >
        <section
          style={{
            background: "rgba(10, 18, 34, 0.92)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "28px",
            padding: "32px",
            boxShadow: "0 45px 90px rgba(0,0,0,0.25)",
          }}
        >
          <MovieOverview overview={movie.overview} />
        </section>

        {!isCustom && (
          <MovieTrailer movie={movie} />
        )}

        {!isCustom && (
          <MovieCast cast={cast} />
        )}

        {!isCustom &&
          similar.length > 0 && (
            <SimilarMovies movies={similar} />
          )}
      </div>
    </div>
  );
}

export default MovieDetails;
