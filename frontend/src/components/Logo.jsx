import { motion } from "framer-motion";

function Logo({ size = 48, glow = true, animated = false, className = "" }) {
  const blueGrad = "url(#blueGradient)";
  const redGrad = "url(#redGradient)";
  const glowFilter = glow ? "url(#glowEffect)" : undefined;

  const pathVariants = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: {
      pathLength: 1,
      opacity: 1,
      transition: { duration: 1.8, ease: "easeInOut" },
    },
  };

  const playVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: { delay: 1.3, duration: 0.6, type: "spring", stiffness: 100 },
    },
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      style={{ overflow: "visible" }}
    >
      <defs>
        {/* Blue/Cyan gradient */}
        <linearGradient id="blueGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00F0FF" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>

        {/* Red/Magenta gradient */}
        <linearGradient id="redGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF007A" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>

        {/* Glow filter */}
        <filter id="glowEffect" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur2" />
          <feMerge>
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Decorative Outer Rings for high-tech look */}
      {glow && (
        <motion.circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="rgba(37, 99, 235, 0.12)"
          strokeWidth="1"
          strokeDasharray="15 8"
          animate={{ rotate: 360 }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "50px 50px" }}
        />
      )}

      {/* Left ribbon of the 'H' */}
      <motion.path
        d="M 32 20 C 32 20, 24 45, 42 50 C 54 53, 40 80, 40 80"
        fill="none"
        stroke={blueGrad}
        strokeWidth="11"
        strokeLinecap="round"
        filter={glowFilter}
        variants={animated ? pathVariants : undefined}
        initial={animated ? "hidden" : undefined}
        animate={animated ? "visible" : undefined}
      />

      {/* Right ribbon of the 'H' */}
      <motion.path
        d="M 68 20 C 68 20, 76 45, 58 50 C 46 53, 60 80, 60 80"
        fill="none"
        stroke={redGrad}
        strokeWidth="11"
        strokeLinecap="round"
        filter={glowFilter}
        variants={animated ? pathVariants : undefined}
        initial={animated ? "hidden" : undefined}
        animate={animated ? "visible" : undefined}
      />

      {/* Center glowing connection - Play Triangle */}
      <motion.polygon
        points="45,41 62,50 45,59"
        fill="white"
        filter={glowFilter}
        variants={animated ? playVariants : undefined}
        initial={animated ? "hidden" : undefined}
        animate={animated ? "visible" : undefined}
        style={{ transformOrigin: "50px 50px" }}
      />
    </svg>
  );
}

export default Logo;
