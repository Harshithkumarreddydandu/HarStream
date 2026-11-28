import { useEffect, useMemo, useState } from "react";
import MovieCard from "../MovieCard";

function FeaturedMovies({ trending = [], topRated = [] }) {
  const slides = useMemo(
    () => [
      {
        id: "recent",
        title: "Recent & Trending",
        subtitle: "New arrivals and popular picks on rotation.",
        icon: "🔥",
        movies: trending.slice(0, 8),
      },
      {
        id: "topRated",
        title: "Top Rated",
        subtitle: "Critically acclaimed favorites that keep streaming.",
        icon: "⭐",
        movies: topRated.slice(0, 8),
      },
    ],
    [trending, topRated]
  );

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;

    const interval = setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 7000);

    return () => clearInterval(interval);
  }, [slides.length]);

  if (!slides.length) return null;

  return (
    <section className="featured-carousel">
      <div className="featured-carousel-top">
        <div>
          <p className="featured-carousel-label">Featured Collections</p>
          <h2>Recent and Top Movies</h2>
          <p>Auto-rotating curated movies, just like a modern streaming homepage.</p>
        </div>
        <div className="featured-carousel-pill">
          <span>{slides[activeSlide].icon}</span>
          <div>
            <strong>{slides[activeSlide].title}</strong>
            <small>{slides[activeSlide].subtitle}</small>
          </div>
        </div>
      </div>

      <div className="featured-carousel-stage">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`featured-carousel-panel ${index === activeSlide ? "active" : ""}`}
          >
            <div className="featured-carousel-panel-info">
              <span>{slide.icon}</span>
              <div>
                <h3>{slide.title}</h3>
                <p>{slide.subtitle}</p>
              </div>
            </div>

            <div className="featured-carousel-grid">
              {slide.movies.length > 0 ? (
                slide.movies.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} compact />
                ))
              ) : (
                <div className="featured-carousel-empty">
                  No featured movies are available right now.
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="featured-carousel-dots">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Show ${slide.title}`}
            className={index === activeSlide ? "active" : ""}
            onClick={() => setActiveSlide(index)}
          />
        ))}
      </div>

      <style>{`
        .featured-carousel {
          margin: 40px 0 20px;
          padding: 0 40px;
        }

        .featured-carousel-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }

        .featured-carousel-label {
          margin: 0;
          color: #94a3b8;
          font-size: 0.82rem;
          letter-spacing: 0.22em;
          text-transform: uppercase;
        }

        .featured-carousel-top h2 {
          margin: 8px 0 6px;
          font-size: clamp(2rem, 3.4vw, 2.5rem);
          color: #f8fafc;
          line-height: 1.05;
        }

        .featured-carousel-top p {
          margin: 0;
          color: #cbd5e1;
          max-width: 600px;
        }

        .featured-carousel-pill {
          display: inline-flex;
          align-items: center;
          gap: 16px;
          padding: 14px 20px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .featured-carousel-pill span {
          font-size: 1.7rem;
        }

        .featured-carousel-pill strong {
          display: block;
          font-size: 1rem;
          color: white;
        }

        .featured-carousel-pill small {
          color: #94a3b8;
          font-size: 0.84rem;
        }

        .featured-carousel-stage {
          position: relative;
          min-height: 420px;
          overflow: hidden;
          border-radius: 32px;
          background: rgba(6, 14, 28, 0.8);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.35);
          padding: 28px;
        }

        .featured-carousel-panel {
          position: absolute;
          inset: 0;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.8s ease;
        }

        .featured-carousel-panel.active {
          opacity: 1;
          pointer-events: auto;
        }

        .featured-carousel-panel-info {
          display: flex;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .featured-carousel-panel-info span {
          font-size: 2rem;
        }

        .featured-carousel-panel-info h3 {
          margin: 0;
          font-size: 1.75rem;
          color: white;
        }

        .featured-carousel-panel-info p {
          margin: 6px 0 0;
          color: #94a3b8;
          max-width: 700px;
        }

        .featured-carousel-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }

        .featured-carousel-empty {
          color: #94a3b8;
          padding: 40px;
          text-align: center;
          width: 100%;
        }

        .featured-carousel-dots {
          display: flex;
          gap: 10px;
          justify-content: center;
          padding: 24px 0 0;
        }

        .featured-carousel-dots button {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          border: none;
          background: rgba(255, 255, 255, 0.18);
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .featured-carousel-dots button.active {
          width: 16px;
          height: 16px;
          background: linear-gradient(90deg, #2563eb, #8b5cf6);
          transform: scale(1.05);
        }

        @media (max-width: 1080px) {
          .featured-carousel-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .featured-carousel {
            padding: 0 20px;
          }

          .featured-carousel-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .featured-carousel-panel-info {
            flex-direction: column;
            align-items: flex-start;
          }

          .featured-carousel-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </section>
  );
}

export default FeaturedMovies;
