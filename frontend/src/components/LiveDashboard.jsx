import {
  FaFire,
  FaRobot,
  FaCloud,
  FaClock,
} from "react-icons/fa";

const stats = [
  {
    icon: <FaFire />,
    title: "Trending Now",
    value: "18,642",
    sub: "+21% Today",
    color: "#2563EB",
    sparkline: "M 0 25 Q 15 10, 30 20 T 60 10 T 90 4 T 100 2"
  },
  {
    icon: <FaRobot />,
    title: "AI Accuracy",
    value: "97.8%",
    sub: "Recommendations",
    color: "#7C3AED",
    sparkline: "M 0 12 Q 25 15, 50 8 T 75 10 T 100 5"
  },
  {
    icon: <FaClock />,
    title: "Watch Time",
    value: "124 hrs",
    sub: "This Week",
    color: "#EF4444",
    sparkline: "M 0 28 Q 20 15, 40 22 T 80 5 T 100 1"
  },
  {
    icon: <FaCloud />,
    title: "Cloud Streams",
    value: "1.4TB",
    sub: "Available",
    color: "#0EA5E9",
    sparkline: "M 0 18 Q 20 28, 40 12 T 80 20 T 100 15"
  },
];

function LiveDashboard() {
  return (
    <section className="dashboard">
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div>
            <h2 className="dashboard-title">
              HarStream <span className="live-pill">LIVE</span>
            </h2>
            <p className="dashboard-subtitle">Real-time system telemetry and content metrics</p>
          </div>
          <div className="telemetry-timer">
            <span className="live-pulse"></span>
            <span>Metrics Sync: 1s interval</span>
          </div>
        </div>

        <div className="dashboard-grid">
          {stats.map((item, index) => (
            <div
              key={item.title}
              className="telemetry-card"
              style={{
                "--clr": item.color,
              }}
            >
              {/* Card Corner Glow */}
              <div className="telemetry-glow"></div>

              <div className="card-top">
                <div className="telemetry-icon">
                  {item.icon}
                </div>
                <div className="telemetry-sub-badge">
                  {item.sub}
                </div>
              </div>

              <div className="metrics-wrapper">
                <h3 className="telemetry-value">{item.value}</h3>
                <h4 className="telemetry-label">{item.title}</h4>
              </div>

              {/* Real-time SVG Sparkline Graph */}
              <div className="sparkline-wrapper">
                <svg className="sparkline-svg" viewBox="0 0 100 30" width="100%" height="32" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id={`sparkGrad-${index}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={item.color} stopOpacity="0.4" />
                      <stop offset="100%" stopColor={item.color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d={item.sparkline}
                    fill="none"
                    stroke={item.color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="spark-path"
                  />
                  <path
                    d={`${item.sparkline} L 100 30 L 0 30 Z`}
                    fill={`url(#sparkGrad-${index})`}
                  />
                </svg>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .dashboard {
          padding: 60px 0;
        }

        .dashboard-container {
          max-width: 1650px;
          margin: 0 auto;
          padding: 0 40px;
        }

        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 35px;
          flex-wrap: wrap;
          gap: 20px;
        }

        .dashboard-title {
          font-size: 36px;
          font-weight: 800;
          color: white;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .live-pill {
          background: #ef4444;
          font-size: 13px;
          font-weight: 900;
          padding: 4px 10px;
          border-radius: 8px;
          letter-spacing: 1px;
          box-shadow: 0 0 15px rgba(239, 68, 68, 0.45);
          animation: pillPulse 1.5s infinite alternate;
        }

        @keyframes pillPulse {
          from { opacity: 0.8; box-shadow: 0 0 8px rgba(239, 68, 68, 0.3); }
          to { opacity: 1; box-shadow: 0 0 18px rgba(239, 68, 68, 0.6); }
        }

        .dashboard-subtitle {
          color: #94a3b8;
          font-size: 16px;
          margin-bottom: 0;
        }

        .telemetry-timer {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 20px;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 600;
          color: #94a3b8;
        }

        .live-pulse {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #ef4444;
          box-shadow: 0 0 8px #ef4444;
          animation: dotBreathe 1.2s infinite;
        }

        @keyframes dotBreathe {
          0% { transform: scale(0.9); opacity: 0.4; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(0.9); opacity: 0.4; }
        }

        /* Grid */
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 24px;
        }

        /* Telemetry Card */
        .telemetry-card {
          position: relative;
          overflow: hidden;
          padding: 30px;
          border-radius: 24px;
          background: rgba(15, 23, 42, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.06);
          backdrop-filter: blur(15px);
          -webkit-backdrop-filter: blur(15px);
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          height: 220px;
        }

        .telemetry-glow {
          position: absolute;
          top: -80px;
          right: -80px;
          width: 160px;
          height: 160px;
          border-radius: 50%;
          background: var(--clr);
          filter: blur(70px);
          opacity: 0.15;
          transition: all 0.4s;
          pointer-events: none;
        }

        .card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .telemetry-icon {
          width: 50px;
          height: 50px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          background: var(--clr);
          color: white;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
          transition: transform 0.4s;
        }

        .telemetry-sub-badge {
          font-size: 11px;
          font-weight: 700;
          color: #94a3b8;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          padding: 4px 10px;
          border-radius: 10px;
        }

        .metrics-wrapper {
          margin-bottom: 12px;
        }

        .telemetry-value {
          font-size: 34px;
          color: white;
          margin: 0;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .telemetry-label {
          margin-top: 4px;
          font-size: 14px;
          color: #94a3b8;
          font-weight: 600;
        }

        /* Sparkline */
        .sparkline-wrapper {
          width: 100%;
          margin-top: auto;
          opacity: 0.65;
          transition: opacity 0.3s;
        }

        .sparkline-svg {
          overflow: visible;
        }

        .spark-path {
          stroke-dasharray: 400;
          stroke-dashoffset: 0;
          transition: stroke-dashoffset 2s ease-in-out;
        }

        /* Hover actions */
        .telemetry-card:hover {
          transform: translateY(-8px);
          border-color: var(--clr);
          box-shadow: 0 15px 35px rgba(0, 0, 0, 0.35);
          background: rgba(15, 23, 42, 0.6);
        }

        .telemetry-card:hover .telemetry-glow {
          opacity: 0.35;
          transform: scale(1.2);
        }

        .telemetry-card:hover .telemetry-icon {
          transform: scale(1.1) rotate(5deg);
        }

        .telemetry-card:hover .sparkline-wrapper {
          opacity: 1;
        }

        /* Responsiveness */
        @media (max-width: 900px) {
          .dashboard-container {
            padding: 0 20px;
          }
          .dashboard-title {
            font-size: 30px;
          }
          .dashboard-header {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>
    </section>
  );
}

export default LiveDashboard;