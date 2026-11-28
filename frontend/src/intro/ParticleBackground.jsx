import { useCallback } from "react";
import Particles from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

function ParticleBackground() {
  const particlesInit = useCallback(async (engine) => {
    await loadSlim(engine);
  }, []);

  return (
    <Particles
      id="particles"
      init={particlesInit}
      options={{
        fullScreen: {
          enable: false,
        },

        background: {
          color: {
            value: "#000000",
          },
        },

        fpsLimit: 120,

        particles: {
          number: {
            value: 140,
          },

          color: {
            value: ["#2563EB", "#E50914", "#ffffff"],
          },

          links: {
            enable: true,
            color: "#2563EB",
            opacity: 0.15,
            distance: 130,
          },

          move: {
            enable: true,
            speed: 1.2,
          },

          opacity: {
            value: 0.8,
          },

          size: {
            value: {
              min: 1,
              max: 4,
            },
          },
        },

        detectRetina: true,
      }}
      style={{
        position: "absolute",
        inset: 0,
      }}
    />
  );
}

export default ParticleBackground;