function MovieOverview({ overview }) {
  return (
    <div style={{ marginTop: "10px", display: "grid", gap: "22px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        <span
          style={{
            width: "48px",
            height: "4px",
            borderRadius: "999px",
            background: "linear-gradient(90deg, #38BDF8, #A78BFA)",
            display: "inline-block",
          }}
        />
        <h2 style={{ margin: 0, fontSize: "1.9rem" }}>Overview</h2>
      </div>

      <p
        style={{
          margin: 0,
          color: "#CBD5E1",
          fontSize: "1rem",
          lineHeight: 1.8,
          maxWidth: "920px",
        }}
      >
        {overview || "No overview is available for this title."}
      </p>
    </div>
  );
}

export default MovieOverview;