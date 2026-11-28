import { useState } from "react";
import { Link } from "react-router-dom";
import { getContinueWatching } from "../utils/continueWatching";
import MovieCard from "./MovieCard";

function ContinueWatching() {
  const [movies] = useState(() => getContinueWatching());

  if (movies.length === 0) return null;

  const visibleMovies = movies.slice(0, 5);
  const hasMore = movies.length > visibleMovies.length;

  return (
    <section
      style={{
        marginTop: "60px",
        padding: "0 40px",
      }}
    >
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        gap: "18px",
        marginBottom: "25px",
        flexWrap: "wrap",
      }}>
        <div>
          <h2
            style={{
              color: "#fff",
              fontSize: "34px",
              fontWeight: "700",
              marginBottom: "6px",
              letterSpacing: "0.5px",
            }}
          >
            Continue Watching
          </h2>

          <p
            style={{
              color: "#9CA3AF",
              fontSize: "15px",
              margin: 0,
            }}
          >
            Keep the story going with your recent picks.
          </p>
        </div>

        <Link
          to="/history"
          style={{
            color: "#A5B4FC",
            fontWeight: 700,
            letterSpacing: "0.06em",
            textDecoration: "none",
            padding: "12px 18px",
            borderRadius: "999px",
            background: "rgba(99, 102, 241, 0.08)",
          }}
        >
          View More
        </Link>
      </div>

      <div
        style={{
          display: "flex",
          gap: "18px",
          overflowX: "auto",
          paddingBottom: "18px",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          scrollSnapType: "x mandatory",
        }}
        className="continue-row"
      >
        {visibleMovies.map((movie) => (
          <div
            key={movie.id}
            style={{
              flex: "0 0 280px",
              scrollSnapAlign: "start",
            }}
          >
            <MovieCard movie={movie} compact />
          </div>
        ))}

        {hasMore && (
          <Link
            to="/history"
            style={{
              flex: "0 0 280px",
              scrollSnapAlign: "start",
              minHeight: "500px",
              borderRadius: "28px",
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(15, 23, 42, 0.95)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              padding: "24px",
              textDecoration: "none",
              color: "white",
              gap: "20px",
            }}
          >
            <div style={{
              width: "84px",
              height: "84px",
              borderRadius: "28px",
              display: "grid",
              placeItems: "center",
              background: "rgba(255,255,255,0.08)",
            }}>
              <span style={{ fontSize: "2rem" }}>+</span>
            </div>
            <h3 style={{
              fontSize: "1.5rem",
              margin: 0,
              textAlign: "center",
            }}>
              View More
            </h3>
            <p style={{
              color: "#94A3B8",
              fontSize: "0.95rem",
              textAlign: "center",
              lineHeight: 1.6,
            }}>
              Browse all your saved progress and continue the next movie.
            </p>
          </Link>
        )}
      </div>

      <style>{`
        .continue-row::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}

export default ContinueWatching;
