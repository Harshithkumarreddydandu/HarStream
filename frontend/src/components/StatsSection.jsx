import { motion } from "framer-motion";
import {
  FaFilm,
  FaUsers,
  FaStar,
  FaCloud,
  FaRobot,
  FaBolt,
} from "react-icons/fa";

const stats = [
  {
    icon: <FaFilm size={30} />,
    value: "24K+",
    label: "Movies",
    color: "#E50914",
  },
  {
    icon: <FaUsers size={30} />,
    value: "18K+",
    label: "Users",
    color: "#2563EB",
  },
  {
    icon: <FaStar size={30} />,
    value: "9.2",
    label: "Average Rating",
    color: "#FACC15",
  },
  {
    icon: <FaCloud size={30} />,
    value: "AWS",
    label: "Cloud Powered",
    color: "#38BDF8",
  },
  {
    icon: <FaRobot size={30} />,
    value: "AI",
    label: "Recommendations",
    color: "#22C55E",
  },
  {
    icon: <FaBolt size={30} />,
    value: "4K",
    label: "Ultra Streaming",
    color: "#A855F7",
  },
];

function StatsSection() {
  return (
    <div
      style={{
        padding: "70px 6%",
        background: "#08111F",
      }}
    >
      <h2
        style={{
          color: "white",
          marginBottom: "40px",
          fontWeight: 700,
        }}
      >
        Why Choose HARSTREAM?
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
          gap: "25px",
        }}
      >
        {stats.map((item, index) => (
          <motion.div
            key={index}
            whileHover={{
              y: -10,
              scale: 1.05,
            }}
            transition={{
              duration: 0.3,
            }}
            style={{
              background: "rgba(255,255,255,.05)",
              border: "1px solid rgba(255,255,255,.08)",
              borderRadius: "20px",
              padding: "35px",
              backdropFilter: "blur(20px)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                color: item.color,
                marginBottom: "20px",
              }}
            >
              {item.icon}
            </div>

            <h2
              style={{
                color: "white",
                fontSize: "34px",
                marginBottom: "10px",
              }}
            >
              {item.value}
            </h2>

            <p
              style={{
                color: "#CBD5E1",
              }}
            >
              {item.label}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default StatsSection;