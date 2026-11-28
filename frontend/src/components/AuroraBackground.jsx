import { useEffect, useState } from "react";

function AuroraBackground() {
  const [mouse, setMouse] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  useEffect(() => {
    const move = (e) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <>
      <div
        className="aurora glow blue"
        style={{ left: mouse.x - 260, top: mouse.y - 240 }}
      />

      <div
        className="aurora glow red"
        style={{ left: mouse.x - 80, top: mouse.y - 360 }}
      />

      <div
        className="aurora ring cyan"
        style={{ left: window.innerWidth - mouse.x - 220, top: window.innerHeight - mouse.y - 180 }}
      />

      <style>{`
        .aurora {
          position: fixed;
          width: 460px;
          height: 460px;
          border-radius: 50%;
          filter: blur(170px);
          pointer-events: none;
          transition: left 0.45s linear, top 0.45s linear;
          z-index: -1;
          opacity: 0.18;
        }

        .aurora.glow {
          width: 520px;
          height: 520px;
          opacity: 0.14;
        }

        .aurora.ring {
          width: 340px;
          height: 340px;
          filter: blur(90px);
          opacity: 0.22;
          border: 1px solid rgba(0, 240, 255, 0.35);
          background: transparent;
        }

        .blue {
          background: rgba(37, 99, 235, 0.95);
        }

        .red {
          background: rgba(139, 92, 246, 0.92);
        }

        .cyan {
          box-shadow: 0 0 180px rgba(0, 240, 255, 0.48);
        }
      `}</style>
    </>
  );
}

export default AuroraBackground;
