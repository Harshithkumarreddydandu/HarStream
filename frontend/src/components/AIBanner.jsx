import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaRobot, FaArrowRight } from "react-icons/fa";

function AIBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
      style={{
        margin: "40px auto",
        width: "90%",
        borderRadius: "24px",
        overflow: "hidden",
        background:
          "linear-gradient(135deg,#2563EB,#0F172A,#E50914)",
        padding: "45px",
        color: "white",
        position: "relative",
        boxShadow: "0 20px 50px rgba(0,0,0,.4)",
      }}
    >
      {/* Glow */}
      <div
        style={{
          position: "absolute",
          right: "-100px",
          top: "-100px",
          width: "300px",
          height: "300px",
          background: "#3B82F6",
          filter: "blur(120px)",
          opacity: .5,
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "15px",
            marginBottom: "15px",
          }}
        >
          <FaRobot size={35} />
          <h2
            style={{
              margin: 0,
              fontSize: "34px",
            }}
          >
            HarStream AI
          </h2>
        </div>

        <p
          style={{
            maxWidth: "700px",
            color: "#E5E7EB",
            lineHeight: "30px",
            fontSize: "18px",
          }}
        >
          Describe your mood, favorite actor, genre or even a movie
          you enjoyed. HarStream AI will recommend the perfect movie
          just for you.
        </p>

        <Link
          to="/ai"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "10px",
            marginTop: "25px",
            padding: "15px 28px",
            borderRadius: "12px",
            background: "#fff",
            color: "#111827",
            fontWeight: "bold",
            textDecoration: "none",
          }}
        >
          Try HarStream AI
          <FaArrowRight />
        </Link>
      </div>
    </motion.div>
  );
}

export default AIBanner;