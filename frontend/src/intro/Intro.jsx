import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Logo from "../components/Logo";
import ParticleBackground from "./ParticleBackground";
import "./Intro.css";

function Intro({ onSkip }) {
  const [stage, setStage] = useState("scanning"); // 'scanning' -> 'flash' -> 'reveal'

  useEffect(() => {
    // Stage 1: Lasers scanning (0 to 1.2s)
    const flashTimer = setTimeout(() => {
      setStage("flash");
    }, 1100);

    // Stage 2: Collision & Flash -> Stage 3: Logo and Brand Reveal (1.4s+)
    const revealTimer = setTimeout(() => {
      setStage("reveal");
    }, 1400);

    return () => {
      clearTimeout(flashTimer);
      clearTimeout(revealTimer);
    };
  }, []);

  const textLetters = Array.from("HARSTREAM");

  // Framer Motion variants
  const laserBlueVariants = {
    initial: { x: "-100%", opacity: 1 },
    animate: {
      x: "100%",
      opacity: [1, 1, 0.5, 0],
      transition: { duration: 1.2, ease: "easeInOut" }
    }
  };

  const laserRedVariants = {
    initial: { x: "100%", opacity: 1 },
    animate: {
      x: "-100%",
      opacity: [1, 1, 0.5, 0],
      transition: { duration: 1.2, ease: "easeInOut" }
    }
  };

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.3
      }
    }
  };

  const letterVariants = {
    hidden: {
      opacity: 0,
      y: 35,
      filter: "blur(12px)",
      scale: 1.4
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 90,
        damping: 13
      }
    }
  };

  return (
    <div className="intro-container">
      {/* Dynamic Stardust Particle Overlay */}
      <div className="particle-wrapper">
        <ParticleBackground />
      </div>

      {/* Ambient background glows */}
      <div className="glow-orb blue-orb"></div>
      <div className="glow-orb red-orb"></div>

      {/* Glassmorphic Skip Button */}
      <button className="skip-btn" onClick={onSkip}>
        <span>Skip Intro</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="13 17 18 12 13 7"></polyline>
          <polyline points="6 17 11 12 6 7"></polyline>
        </svg>
      </button>

      {/* Cinematic Animation Layer */}
      <AnimatePresence>
        {stage === "scanning" && (
          <div className="laser-layer">
            {/* Blue Laser */}
            <motion.div
              className="laser laser-blue"
              variants={laserBlueVariants}
              initial="initial"
              animate="animate"
            />
            {/* Red Laser */}
            <motion.div
              className="laser laser-red"
              variants={laserRedVariants}
              initial="initial"
              animate="animate"
            />
          </div>
        )}
      </AnimatePresence>

      {/* White Flash Effect on Collision */}
      <AnimatePresence>
        {stage === "flash" && (
          <motion.div
            className="collision-flash"
            initial={{ opacity: 0, scale: 0.1 }}
            animate={{ opacity: 1, scale: 50 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      {/* Main Logo & Brand Reveal */}
      {stage === "reveal" && (
        <div className="reveal-content">
          <div className="logo-glow-wrapper">
            <Logo size={160} glow={true} animated={true} />
          </div>

          <motion.h1
            className="brand-title"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {textLetters.map((char, index) => (
              <motion.span
                key={index}
                className="brand-char"
                variants={letterVariants}
              >
                {char}
              </motion.span>
            ))}
          </motion.h1>

          <motion.p
            className="brand-subtitle"
            initial={{ opacity: 0, y: 15, letterSpacing: "4px" }}
            animate={{ opacity: 1, y: 0, letterSpacing: "8px" }}
            transition={{ delay: 1.5, duration: 1 }}
          >
            AI ENTERTAINMENT PLATFORM
          </motion.p>
        </div>
      )}
    </div>
  );
}

export default Intro;