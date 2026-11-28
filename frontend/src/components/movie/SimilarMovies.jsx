import MovieCard from "../MovieCard";

function SimilarMovies({ movies }) {
  return (
    <div style={{ marginTop: "60px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Similar Movies</h2>
          <p
            style={{
              margin: "10px 0 0",
              color: "#94A3B8",
              fontSize: "0.95rem",
              maxWidth: "560px",
              lineHeight: 1.6,
            }}
          >
            Browse titles that share the same style, tone, or genre as the movie you're watching.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
          marginTop: "20px",
        }}
      >
        {movies.slice(0, 8).map((movie) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            compact
          />
        ))}
      </div>
    </div>
  );
}

export default SimilarMovies;