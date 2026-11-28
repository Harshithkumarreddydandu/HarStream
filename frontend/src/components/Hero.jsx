import "../styles/hero.css";

function Hero() {
  return (
    <section className="hero">

      <div className="overlay">

        <h1>Interstellar</h1>

        <p>
          A team of explorers travel beyond this galaxy
          to discover whether mankind has a future among the stars.
        </p>

        <div className="buttons">

          <button className="watch">
            ▶ Play
          </button>

          <button className="info">
            More Info
          </button>

        </div>

      </div>

    </section>
  );
}

export default Hero;