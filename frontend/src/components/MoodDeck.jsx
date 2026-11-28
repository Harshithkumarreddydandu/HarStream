import { useState, useEffect } from "react";
import MovieCard from "./MovieCard";
import {
  getTrendingMovies,
  getActionMovies,
  getRomanceMovies,
  getSciFiMovies,
  searchMovies,
} from "../services/tmdbService";

const moodPresets = [
  {
    id: "cinematic",
    label: "Cinematic Chill",
    description: "Slow-burning stories with immersive visuals and polished atmosphere.",
    query: "drama",
  },
  {
    id: "thrill",
    label: "Thrill Ride",
    description: "Fast-paced action and heart-pounding suspense for an adrenaline boost.",
    query: "action",
  },
  {
    id: "heartfelt",
    label: "Heartfelt",
    description: "Emotional romances and powerful character-driven dramas.",
    query: "romance",
  },
  {
    id: "future",
    label: "Future Vision",
    description: "Bold science fiction and visually stunning speculative stories.",
    query: "sci-fi",
  },
  {
    id: "mystery",
    label: "Mystery Vault",
    description: "Dark, clever thrillers and unpredictable puzzle stories.",
    query: "mystery",
  },
];

function MoodDeck({ language }) {
  const [activeMood, setActiveMood] = useState(moodPresets[0]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Curating your HarStream mood deck...");

  useEffect(() => {
    async function loadMoodDeck() {
      setLoading(true);
      setStatus(`Building your ${activeMood.label} selection...`);

      try {
        let data = [];

        switch (activeMood.id) {
          case "thrill":
            data = await getActionMovies(language);
            break;
          case "heartfelt":
            data = await getRomanceMovies(language);
            break;
          case "future":
            data = await getSciFiMovies(language);
            break;
          case "cinematic":
            data = await getTrendingMovies(language);
            break;
          case "mystery":
            data = await searchMovies("mystery", language);
            break;
          default:
            data = await getTrendingMovies(language);
        }

        setMovies(data.slice(0, 8));
        setStatus(`This deck is ready — ${data.length} stories curated for ${activeMood.label.toLowerCase()}.`);
      } catch (error) {
        console.error("MoodDeck load error:", error);
        setMovies([]);
        setStatus("Unable to load your mood deck. Try again in a moment.");
      } finally {
        setLoading(false);
      }
    }

    loadMoodDeck();
  }, [activeMood, language]);

  return (
    <section className="mood-deck section-panel" id="mood-deck">
      <div className="section-heading">
        <div>
          <p className="eyebrow">HarStream Exclusive</p>
          <h2>Instant Mood Decks</h2>
          <p className="section-copy">
            Tap a mood and HarStream instantly assembles a tailored viewing deck unlike a regular movie row.
          </p>
        </div>
        <div className="section-action-text">{status}</div>
      </div>

      <div className="mood-chip-group">
        {moodPresets.map((mood) => (
          <button
            key={mood.id}
            className={`mood-chip ${mood.id === activeMood.id ? "active" : ""}`}
            onClick={() => setActiveMood(mood)}
          >
            <span>{mood.label}</span>
            <small>{mood.description}</small>
          </button>
        ))}
      </div>

      <div className="mood-deck-grid">
        {loading ? (
          <div className="mood-loading">Loading your curated deck…</div>
        ) : movies.length > 0 ? (
          movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))
        ) : (
          <div className="mood-loading">No titles found for this mood yet.</div>
        )}
      </div>
    </section>
  );
}

export default MoodDeck;
