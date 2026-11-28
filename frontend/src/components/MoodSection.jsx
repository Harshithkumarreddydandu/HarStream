import { Link } from "react-router-dom";
import {
  FaFire,
  FaHeart,
  FaBrain,
  FaRocket,
  FaGhost,
  FaLaugh,
} from "react-icons/fa";

const moods = [
  {
    icon: <FaFire />,
    title: "Action",
    subtitle: "Explosive Adventures",
    color: "#2563EB",
    match: "98% Match"
  },
  {
    icon: <FaHeart />,
    title: "Romance",
    subtitle: "Feel Every Emotion",
    color: "#EF4444",
    match: "94% Match"
  },
  {
    icon: <FaBrain />,
    title: "Mind Bending",
    subtitle: "Twist Your Brain",
    color: "#7C3AED",
    match: "99% Match"
  },
  {
    icon: <FaRocket />,
    title: "Sci-Fi",
    subtitle: "Beyond Reality",
    color: "#0EA5E9",
    match: "97% Match"
  },
  {
    icon: <FaGhost />,
    title: "Horror",
    subtitle: "Don't Watch Alone",
    color: "#EA580C",
    match: "91% Match"
  },
  {
    icon: <FaLaugh />,
    title: "Comedy",
    subtitle: "Laugh Out Loud",
    color: "#F59E0B",
    match: "96% Match"
  },
];

function MoodSection() {
  return (
    <section className="mood-section">
      <div className="mood-container">
        <div className="mood-header">
          <div>
            <h2 className="mood-title">Discover by Mood</h2>
            <p className="mood-subtitle-text">
              HarAI matches your emotional state to live streaming content
            </p>
          </div>
          <div className="ai-mood-badge">
            <span className="pulse-dot"></span>
            <span>HarAI Recommendation Engine Active</span>
          </div>
        </div>

        <div className="mood-grid">
          {moods.map((mood) => (
            <Link
              key={mood.title}
              to={`/ai?prompt=${mood.title}`}
              className="mood-card"
              style={{
                "--clr": mood.color,
              }}
            >
              {/* Card Glow Corner */}
              <div className="card-glow"></div>

              {/* Match Rating Badge */}
              <div className="mood-match-badge" style={{ borderColor: mood.color, color: mood.color }}>
                {mood.match}
              </div>

              {/* Icon Wrapper */}
              <div className="mood-icon-wrapper" style={{ color: mood.color }}>
                {mood.icon}
              </div>

              <h3 className="card-title">{mood.title}</h3>
              <p className="card-subtitle">{mood.subtitle}</p>

              {/* Action Indicator */}
              <div className="card-action">
                <span>Explore Genre</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <style>{`
        .mood-section {
          padding: 60px 0;
          position: relative;
        }

        .mood-container {
          max-width: 1650px;
          margin: 0 auto;
          padding: 0 40px;
        }

        .mood-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 35px;
          flex-wrap: wrap;
          gap: 20px;
        }

        .mood-title {
          font-size: 36px;
          font-weight: 800;
          color: white;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }

        .mood-subtitle-text {
          color: #94a3b8;
          font-size: 16px;
          margin-bottom: 0;
        }

        .ai-mood-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(37, 99, 235, 0.08);
          border: 1px solid rgba(37, 99, 235, 0.15);
          border-radius: 20px;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 600;
          color: #60a5fa;
        }

        .pulse-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 8px #10b981;
          animation: dotBreathe 2s infinite;
        }

        @keyframes dotBreathe {
          0% { opacity: 0.3; }
          50% { opacity: 1; }
          100% { opacity: 0.3; }
        }

        /* Grid */
        .mood-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 25px;
        }

        /* Premium Card */
        .mood-card {
          text-decoration: none;
          padding: 35px 28px;
          border-radius: 24px;
          background: rgba(15, 23, 42, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.06);
          backdrop-filter: blur(15px);
          -webkit-backdrop-filter: blur(15px);
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .card-glow {
          position: absolute;
          top: -60px;
          right: -60px;
          width: 140px;
          height: 140px;
          background: var(--clr);
          border-radius: 50%;
          filter: blur(60px);
          opacity: 0.15;
          transition: all 0.4s;
          pointer-events: none;
        }

        .mood-match-badge {
          align-self: flex-start;
          font-size: 11px;
          font-weight: 700;
          border: 1px solid;
          padding: 4px 10px;
          border-radius: 12px;
          margin-bottom: 20px;
          background: rgba(0, 0, 0, 0.15);
        }

        .mood-icon-wrapper {
          font-size: 26px;
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 58px;
          height: 58px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 16px;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .card-title {
          color: white;
          font-size: 22px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .card-subtitle {
          color: #94a3b8;
          font-size: 14px;
          line-height: 1.5;
          margin-bottom: 20px;
          flex-grow: 1;
        }

        .card-action {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 700;
          color: var(--clr);
          opacity: 0.7;
          transition: all 0.3s;
          margin-top: auto;
        }

        /* Hover Styles */
        .mood-card:hover {
          transform: translateY(-8px);
          border-color: var(--clr);
          box-shadow: 0 15px 35px rgba(0, 0, 0, 0.35);
          background: rgba(15, 23, 42, 0.6);
        }

        .mood-card:hover .card-glow {
          opacity: 0.35;
          transform: scale(1.3);
        }

        .mood-card:hover .mood-icon-wrapper {
          transform: scale(1.15) rotate(10deg);
          background: var(--clr);
          color: white !important;
          box-shadow: 0 0 20px var(--clr);
          border-color: rgba(255, 255, 255, 0.15);
        }

        .mood-card:hover .card-action {
          opacity: 1;
          gap: 10px;
        }

        /* Sliding bottom indicator line */
        .mood-card::after {
          content: "";
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 4px;
          background: var(--clr);
          transform: scaleX(0);
          transform-origin: center;
          transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 0 10px var(--clr);
        }

        .mood-card:hover::after {
          transform: scaleX(1);
        }

        /* Responsiveness */
        @media (max-width: 900px) {
          .mood-container {
            padding: 0 20px;
          }
          .mood-title {
            font-size: 30px;
          }
          .mood-header {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>
    </section>
  );
}

export default MoodSection;