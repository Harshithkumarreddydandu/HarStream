function MovieCast({ cast }) {
  return (
    <div style={{ marginTop: "50px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Cast</h2>
          <p style={{ margin: "10px 0 0", color: "#94A3B8", fontSize: "0.95rem" }}>
            Meet the key performers and characters for this title.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "18px",
        }}
      >
        {cast.slice(0, 10).map((actor) => (
          <div
            key={actor.id}
            style={{
              background: "rgba(15, 23, 42, 0.9)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "24px",
              overflow: "hidden",
              textAlign: "center",
            }}
          >
            <img
              src={
                actor.profile_path
                  ? `https://image.tmdb.org/t/p/w300${actor.profile_path}`
                  : "https://placehold.co/300x420/0A1324/FFFFFF?text=No+Image"
              }
              alt={actor.name}
              style={{
                width: "100%",
                height: "250px",
                objectFit: "cover",
              }}
            />

            <div style={{ padding: "18px" }}>
              <h4 style={{ margin: 0, color: "white", fontSize: "1rem" }}>
                {actor.name}
              </h4>
              <p style={{ margin: "10px 0 0", color: "#94A3B8", fontSize: "0.9rem", lineHeight: 1.5 }}>
                {actor.character}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MovieCast;