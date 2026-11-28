import { Link } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import { getPosterUrl } from "../utils/imageFallback";
import "./MovieCard.css";

const fallback = `${import.meta.env.BASE_URL}demo/night-crossing/poster.jpg`;

function MovieCard({ movie, resume = false }) {
  const id = encodeURIComponent(movie.id);
  const title = movie.title || movie.name || movie.original_title || movie.original_name || "Untitled film";
  const poster = movie.poster_path ? getPosterUrl(movie.poster_path) : movie.poster || fallback;
  const year = movie.releaseYear || (movie.release_date || movie.first_air_date)?.slice(0, 4);
  const uploaded = movie.videoUrl || movie.type === "custom";
  const rating = Number(movie.vote_average ?? movie.rating);
  const metadata = [year, uploaded ? "HarStream upload" : rating > 0 ? rating.toFixed(1) + " / 10" : "Film details"];

  return (
    <Link to={resume ? `/watch/${id}` : `/movie/${id}`} state={resume ? { resumeSeconds: movie.resumeSeconds } : undefined}
      className="screen-film" aria-label={resume ? `Resume ${title}` : `View ${title}`}>
      <div className="screen-film__poster">
        <img src={poster} alt="" loading="lazy" onError={(event) => {
          if (!event.currentTarget.src.endsWith(fallback)) event.currentTarget.src = fallback;
        }} />
        {resume && <>
          <span className="screen-film__play"><FaPlay aria-hidden="true" /></span>
          <progress className="screen-film__progress" value={movie.progress} max={1} aria-label="Playback progress" />
        </>}
      </div>
      <h3>{title}</h3>
      <p>{metadata.filter(Boolean).join(" · ")}</p>
    </Link>
  );
}

export default MovieCard;
