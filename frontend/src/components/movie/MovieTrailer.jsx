function MovieTrailer({ movie }) {
  const trailer = movie.videos?.results?.find(
    (video) =>
      video.site === "YouTube" &&
      (video.type === "Trailer" || video.type === "Teaser")
  );

  if (!trailer) {
    return (
      <div
        style={{
          marginTop: "60px",
          padding: "32px",
          borderRadius: "24px",
          background: "rgba(15, 23, 42, 0.92)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <h2 style={{ margin: 0 }}>Trailer Unavailable</h2>
        <p style={{ marginTop: "14px", color: "#94A3B8" }}>
          Official trailer assets are not available for this title yet.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        marginTop: "60px",
        padding: "32px",
        borderRadius: "24px",
        background: "rgba(15, 23, 42, 0.92)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "18px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Official Trailer</h2>
          <p style={{ marginTop: "10px", color: "#94A3B8" }}>
            Check out the official movie preview before you watch.
          </p>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          paddingTop: "56.25%",
          borderRadius: "20px",
          overflow: "hidden",
          boxShadow: "0 35px 80px rgba(0,0,0,0.35)",
        }}
      >
        <iframe
          src={`https://www.youtube.com/embed/${trailer.key}?autoplay=0&rel=0`}
          title="Official Trailer"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            border: "0",
          }}
        />
      </div>
    </div>
  );
}

export default MovieTrailer;