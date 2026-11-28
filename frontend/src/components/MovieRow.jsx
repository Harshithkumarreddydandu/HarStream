import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import MovieCard from "./MovieCard";

function MovieRow({ title, subtitle, movies, seeAllLink = "/movies", resume = false }) {
  if (!movies?.length) return null;

  return (
    <section className="screen-section">
      <div className="screen-section__heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <Link className="screen-section__link" to={seeAllLink}>View all <FaArrowRight aria-hidden="true" /></Link>
      </div>
      <div className="screen-poster-grid">
        {movies.slice(0, 5).map((movie) => <MovieCard key={movie.id} movie={movie} resume={resume} />)}
      </div>
    </section>
  );
}

export default MovieRow;
