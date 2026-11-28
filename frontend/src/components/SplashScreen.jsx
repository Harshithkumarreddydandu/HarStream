import { motion } from "framer-motion";

function SplashScreen() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "#000",
        overflow: "hidden",
        zIndex: 9999,
      }}
    >
      {/* Blue Laser */}
      <motion.div
        initial={{ x: "-120%" }}
        animate={{ x: "120%" }}
        transition={{
          duration: 1.2,
          ease: "easeInOut",
        }}
        style={{
          position: "absolute",
          top: "40%",
          width: "100%",
          height: "4px",
          background: "#2563EB",
          boxShadow: "0 0 30px #2563EB",
        }}
      />

      {/* Red Laser */}
      <motion.div
        initial={{ x: "120%" }}
        animate={{ x: "-120%" }}
        transition={{
          duration: 1.2,
          delay: 0.4,
          ease: "easeInOut",
        }}
        style={{
          position: "absolute",
          top: "60%",
          width: "100%",
          height: "4px",
          background: "#E50914",
          boxShadow: "0 0 30px #E50914",
        }}
      />

      {/* Glow */}
      <motion.div
        initial={{
          scale: 0,
          opacity: 0,
        }}
        animate={{
          scale: 1.5,
          opacity: 1,
        }}
        transition={{
          delay: 0.8,
          duration: 1.2,
        }}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "350px",
          height: "350px",
          transform: "translate(-50%,-50%)",
          borderRadius: "50%",
          background:
            "radial-gradient(circle,#2563EB,#E50914,transparent)",
          filter: "blur(90px)",
        }}
      />

      {/* Logo */}
      <motion.h1
        initial={{
          scale: 0,
          rotate: -180,
          opacity: 0,
        }}
        animate={{
          scale: 1,
          rotate: 0,
          opacity: 1,
        }}
        transition={{
          delay: 1,
          duration: 1,
          type: "spring",
        }}
        style={{
          position: "absolute",
          top: "45%",
          left: "50%",
          transform: "translate(-50%,-50%)",
          color: "white",
          fontSize: "140px",
          fontWeight: 900,
          letterSpacing: "8px",
          textShadow: "0 0 35px white",
        }}
      >
        H
      </motion.h1>

      {/* Brand */}
      <motion.h2
        initial={{
          opacity: 0,
          y: 50,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          delay: 2,
          duration: 0.8,
        }}
        style={{
          position: "absolute",
          width: "100%",
          textAlign: "center",
          top: "62%",
          color: "white",
          fontSize: "42px",
          letterSpacing: "14px",
          fontWeight: 700,
        }}
      >
        HARSTREAM
      </motion.h2>

      {/* Subtitle */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          delay: 2.5,
          duration: 0.8,
        }}
        style={{
          position: "absolute",
          width: "100%",
          textAlign: "center",
          top: "72%",
          color: "#60A5FA",
          fontSize: "18px",
          letterSpacing: "4px",
        }}
      >
        AI Powered Streaming Platform
      </motion.p>

      {/* Fade Out */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          delay: 3,
          duration: 0.5,
        }}
        style={{
          position: "absolute",
          inset: 0,
          background: "#000",
          pointerEvents: "none",
        }}
      />
    </motion.div>
  );
}

export default SplashScreen;