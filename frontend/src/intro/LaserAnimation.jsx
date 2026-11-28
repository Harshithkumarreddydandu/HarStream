import { motion } from "framer-motion";

function LaserAnimation() {
  return (
    <>
      <motion.div
        initial={{ x: "-120%" }}
        animate={{ x: "120%" }}
        transition={{
          duration: 1,
          ease: "easeInOut",
        }}
        style={{
          position: "absolute",
          top: "38%",
          width: "100%",
          height: "5px",
          background: "#2563EB",
          boxShadow: "0 0 40px #2563EB",
        }}
      />

      <motion.div
        initial={{ x: "120%" }}
        animate={{ x: "-120%" }}
        transition={{
          delay: 0.25,
          duration: 1,
          ease: "easeInOut",
        }}
        style={{
          position: "absolute",
          top: "62%",
          width: "100%",
          height: "5px",
          background: "#E50914",
          boxShadow: "0 0 40px #E50914",
        }}
      />
    </>
  );
}

export default LaserAnimation;