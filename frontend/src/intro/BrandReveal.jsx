import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import "./BrandReveal.css";

const video = `${import.meta.env.BASE_URL}brand/harstream-reveal.mp4`;
const poster = `${import.meta.env.BASE_URL}brand/harstream-reveal-poster.jpg`;
const seenKey = "harstream-brand-reveal-v1";

function shouldShow() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try { return !sessionStorage.getItem(seenKey); } catch { return false; }
}

export default function BrandReveal() {
  const { user } = useAuth();
  const [visible, setVisible] = useState(shouldShow);
  const dialog = useRef(null);
  const reduced = Boolean(user?.preferences?.reducedAnimations);
  useEffect(() => {
    if (!visible || reduced) return;
    const element = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    try { sessionStorage.setItem(seenKey, "1"); } catch { /* Intro remains skippable without storage. */ }
    element.showModal();
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => setVisible(false), 5500);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { if (media.matches) setVisible(false); };
    media.addEventListener("change", stop);
    return () => {
      clearTimeout(timer);
      media.removeEventListener("change", stop);
      element.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [visible, reduced]);

  if (!visible || reduced) return null;
  return (
    <dialog ref={dialog} className="brand-reveal" aria-label="Welcome to HarStream" onCancel={() => setVisible(false)}>
      <video autoPlay muted playsInline preload="auto" poster={poster} onEnded={() => setVisible(false)} onError={() => setVisible(false)}>
        <source src={video} type="video/mp4" />
      </video>
      <button type="button" autoFocus onClick={() => setVisible(false)}>Skip intro <span aria-hidden="true">→</span></button>
      <span className="brand-reveal__caption">HarStream · A little wonder. Every watch.</span>
    </dialog>
  );
}

export function BrandRevealPreview() {
  return (
    <main className="brand-preview">
      <Link className="brand-preview__back" to="/">← Back to HarStream</Link>
      <p className="brand-preview__eyebrow">The HarStream signature</p>
      <h1>A little wonder. Every watch.</h1>
      <p>A quiet beginning to your next movie night.</p>
      <video controls muted playsInline preload="metadata" poster={poster} aria-label="HarStream animated logo reveal">
        <source src={video} type="video/mp4" />
        Your browser does not support this video. Use the download link below.
      </video>
      <a className="brand-preview__download" href={video} download="HarStream-logo-reveal.mp4">Download logo reveal · MP4 ↓</a>
    </main>
  );
}
