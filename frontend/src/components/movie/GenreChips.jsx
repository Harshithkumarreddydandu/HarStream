function GenreChips({ genres }) {
  if (!genres || !Array.isArray(genres)) return null;

  return (
    <div
      style={{
        display: "flex",
        gap: "10px",
        flexWrap: "wrap",
        marginTop: "20px",
      }}
    >
      {genres.map((genre, index) => {
        // Can be a string or an object { id, name }
        const name = typeof genre === "string" ? genre : genre.name;
        const key = typeof genre === "string" ? index : genre.id;
        
        return (
          <span
            key={key}
            style={{
              background: "rgba(229, 9, 20, 0.15)",
              color: "#FF4D4D",
              border: "1px solid rgba(229, 9, 20, 0.3)",
              padding: "6px 16px",
              borderRadius: "20px",
              fontSize: "14px",
              fontWeight: "500"
            }}
          >
            {name}
          </span>
        );
      })}
    </div>
  );
}

export default GenreChips;