const genres = [
  "Trending",
  "Action",
  "Comedy",
  "Romance",
  "Science Fiction",
  "Adventure",
  "Animation",
  "Crime",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Thriller",
];

function GenreSidebar({ selectedGenre, setSelectedGenre }) {
  return (
    <div
      style={{
        width: "240px",
        background: "#0F172A",
        padding: "20px",
        borderRadius: "15px",
        color: "white",
        height: "fit-content",
      }}
    >
      <h2 style={{ marginBottom: "20px" }}>Genres</h2>

      {genres.map((genre) => (
        <div
          key={genre}
          onClick={() => setSelectedGenre(genre)}
          style={{
            padding: "12px",
            marginBottom: "10px",
            borderRadius: "10px",
            cursor: "pointer",
            background:
              selectedGenre === genre ? "#2563EB" : "transparent",
            transition: ".3s",
          }}
        >
          {genre}
        </div>
      ))}
    </div>
  );
}

export default GenreSidebar;