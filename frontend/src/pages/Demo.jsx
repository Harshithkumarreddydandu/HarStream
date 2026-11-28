import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowUpRightFromSquare, FaClock, FaPlay } from "react-icons/fa6";
import { buildWatchWindow } from "../utils/watchWindow";
import "./Demo.css";

const VideoPlayer = lazy(() => import("../components/player/VideoPlayer"));
const assetPath = `${import.meta.env.BASE_URL}demo/night-crossing/`;
const sample = {
  id: "demo-night-crossing",
  title: "Night Crossing",
  status: "ready",
  durationSeconds: 24,
  videoUrl: `${assetPath}master.m3u8`,
  posterPath: `${assetPath}poster.jpg`,
};
const samplePosition = 12;
const bufferSeconds = 3;
const budgets = [10, 15, 25, 35];

const timestamp = (seconds) => `0:${String(Math.floor(seconds)).padStart(2, "0")}`;

export default function Demo() {
  const [budget, setBudget] = useState(15);
  const [keepBuffer, setKeepBuffer] = useState(true);
  const [saved, setSaved] = useState(samplePosition);
  const [playback, setPlayback] = useState(null);
  const [streamQuality, setStreamQuality] = useState(null);
  const viewerRef = useRef(null);
  const nextPlayback = useRef(0);
  const buffer = keepBuffer ? bufferSeconds : 0;
  const { fits, closest } = buildWatchWindow(
    [sample],
    [{ movieId: sample.id, watchedSeconds: saved, totalDuration: sample.durationSeconds }],
    budget / 60,
    buffer / 60,
  );
  const playable = fits[0];
  const minimumBudget = closest ? Math.ceil(closest.remainingSeconds + buffer) : null;

  const openStream = (position) => {
    nextPlayback.current += 1;
    setPlayback({ position, key: nextPlayback.current });
    setStreamQuality(null);
    viewerRef.current?.focus();
  };

  const closeStream = useCallback(() => {
    setPlayback(null);
    setStreamQuality(null);
    viewerRef.current?.focus({ preventScroll: true });
  }, []);

  const saveProgress = useCallback((seconds) => {
    setSaved(seconds >= sample.durationSeconds - 0.05 ? sample.durationSeconds : seconds);
  }, []);

  return (
    <div className="har-demo">
      <header className="har-demo__header">
        <Link to="/demo" className="har-demo__brand">
          <img src={`${import.meta.env.BASE_URL}harstream-mark.svg`} width="32" height="32" alt="" />
          HarStream
        </Link>
        <Link to="/" className="har-demo__app-link">Open full app <FaArrowUpRightFromSquare aria-hidden="true" /></Link>
      </header>

      <main className="har-demo__main">
        <div className="har-demo__hero">
          <h1>Streaming on your schedule</h1>
          <p>Try Watch Window on a real adaptive stream. No account required.</p>
        </div>

        <div className="har-demo__grid">
          <section className="har-demo__sample" aria-labelledby="demo-sample-title">
            <div className="har-demo__viewer" ref={viewerRef} tabIndex={-1} role="region" aria-label="Sample player">
              {playback ? (
                <Suspense fallback={<p className="har-demo__player-loading" role="status">Loading player…</p>}>
                  <VideoPlayer
                    key={playback.key}
                    title={sample.title}
                    movieId={sample.id}
                    videoUrl={sample.videoUrl}
                    posterPath={sample.posterPath}
                    resumeSeconds={playback.position}
                    onClose={closeStream}
                    onSaveProgress={saveProgress}
                    onStreamQuality={setStreamQuality}
                    embedded
                    autoPlay
                  />
                </Suspense>
              ) : (
                <button className="har-demo__poster" type="button" onClick={() => openStream(0)} aria-label="Play Night Crossing from the start">
                  <img src={sample.posterPath} alt="" width="1440" height="810" />
                  <span><FaPlay aria-hidden="true" /> Play sample</span>
                </button>
              )}
            </div>

            <div className="har-demo__caption">
              <div>
                <h2 id="demo-sample-title">{sample.title}</h2>
                <p>24-second silent sample · 480p / 720p / 1080p</p>
              </div>
              <div className="har-demo__stream-status" aria-live="polite">
                {streamQuality ? `Current quality · ${streamQuality}p` : null}
              </div>
            </div>
          </section>

          <section className="har-demo__window" aria-labelledby="demo-window-title">
            <header className="har-demo__window-header">
              <span><FaClock aria-hidden="true" /></span>
              <h2 id="demo-window-title">Watch Window</h2>
            </header>

            <fieldset>
              <legend>How much time do you have?</legend>
              <div className="har-demo__budgets">
                {budgets.map((option) => (
                  <button type="button" key={option} aria-pressed={option === budget} onClick={() => setBudget(option)}>
                    {option} sec
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="har-demo__buffer">
              <input type="checkbox" checked={keepBuffer} onChange={(event) => setKeepBuffer(event.target.checked)} />
              Leave 3 seconds spare
            </label>

            <div className="har-demo__saved">
              <div>
                <span>Saved progress</span>
                <strong>{timestamp(saved)} <small>/ 0:24</small></strong>
              </div>
              <progress aria-label="Saved playback progress" value={saved} max={sample.durationSeconds} />
            </div>

            <div className="har-demo__plan">
              <div role="status">
                {playable && (
                  <>
                    <strong>Fits your window</strong>
                    <p>{Math.ceil(playable.remainingSeconds)} sec to {saved > 0 ? "finish" : "watch"} · {Math.floor(playable.spareSeconds)} sec spare</p>
                  </>
                )}
                {closest && (
                  <>
                    <strong>Needs {minimumBudget - budget} more seconds</strong>
                    <p>{minimumBudget} sec total{keepBuffer ? " with your buffer" : ""}</p>
                  </>
                )}
                {!playable && !closest && <strong>Sample complete</strong>}
              </div>
              {playable && (
                <button className="har-demo__primary" type="button" onClick={() => openStream(playable.resumeSeconds)}>
                  <FaPlay aria-hidden="true" /> {saved > 0 ? `Resume at ${timestamp(saved)}` : "Play from start"}
                </button>
              )}
              {closest && (
                <button className="har-demo__secondary" type="button" onClick={() => setBudget(minimumBudget)}>
                  Use {minimumBudget} seconds
                </button>
              )}
              {!playable && !closest && (
                <button className="har-demo__secondary" type="button" onClick={() => {
                  closeStream();
                  setSaved(samplePosition);
                }}>Reset sample progress</button>
              )}
            </div>
          </section>
        </div>

        <details className="har-demo__details">
          <summary>How the stream works</summary>
          <p>FFmpeg packages the clip into two-second HLS segments at three resolutions. Use the player’s quality menu to pick a resolution or let HLS.js choose in Auto. Watch Window subtracts your saved position from the clip’s runtime before checking your time and buffer.</p>
        </details>
      </main>
    </div>
  );
}
