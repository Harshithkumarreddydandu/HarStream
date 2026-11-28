import { useEffect, useId, useRef, useState } from "react";
import { FaRegCommentDots } from "react-icons/fa";
import { askVideo, getVideoAiStatus } from "../../services/videoService";
import "./VideoAsk.css";

function timestamp(seconds) {
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const rest = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

export default function VideoAsk({ movieId, mediaRef }) {
  const titleId = useId();
  const fieldId = useId();
  const dialog = useRef(null);
  const input = useRef(null);
  const request = useRef(null);
  const [status, setStatus] = useState(null);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [position, setPosition] = useState(0);
  const [limitQuestions, setLimitQuestions] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function check() {
      try {
        const { status: current } = await getVideoAiStatus(movieId, controller.signal);
        if (controller.signal.aborted) return;
        setStatus(current);
        if (["queued", "indexing"].includes(current)) timer = setTimeout(check, 5000);
      } catch {
        // Playback is independent of transcript status.
      }
    }
    void check();
    return () => {
      controller.abort();
      clearTimeout(timer);
      request.current?.abort();
    };
  }, [movieId]);

  async function submit(payload) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setResult(null);
    setError("");
    setPending(true);
    try {
      const answer = await askVideo(movieId, payload, controller.signal);
      if (!controller.signal.aborted) setResult(answer);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.response?.data?.error || "HarAI couldn’t answer. Try again.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  function open() {
    const video = mediaRef.current;
    const cutoff = Math.max(0, Math.min(10_800, video?.currentTime || 0));
    setPosition(cutoff);
    video?.pause();
    dialog.current?.showModal();
    input.current?.focus();
  }

  function close() {
    request.current?.abort();
    request.current = null;
    setPending(false);
  }

  function seek(seconds) {
    const video = mediaRef.current;
    if (!video) return;
    const jump = () => {
      video.currentTime = Number.isFinite(video.duration) ? Math.min(seconds, video.duration) : seconds;
    };
    if (video.readyState === 0) video.addEventListener("loadedmetadata", jump, { once: true });
    else jump();
    dialog.current?.close();
    void video.play().catch(() => {});
  }

  if (status !== "ready") return <span className="video-ask-spacer" />;

  return (
    <>
      <button type="button" className="video-ask-trigger" onClick={open}>
        <FaRegCommentDots aria-hidden="true" /> Ask this video
      </button>
      <dialog ref={dialog} className="video-ask" aria-labelledby={titleId} onClose={close}>
        <header className="video-ask__header">
          <h2 id={titleId}>Ask this video</h2>
          <button type="button" className="video-ask__close" onClick={() => dialog.current?.close()} aria-label="Close video questions">×</button>
        </header>
        <div className="video-ask__recap">
          <div><strong>Spoiler-safe recap</strong><small>Uses dialogue you’ve reached in the video.</small></div>
          <button type="button" disabled={pending || position < 1}
            onClick={() => submit({ mode: "recap", beforeSeconds: position })}>Recap to {timestamp(position)}</button>
        </div>
        <form onSubmit={(event) => {
          event.preventDefault();
          const text = question.trim();
          if (text.length >= 3) submit({ question: text, ...(limitQuestions && { beforeSeconds: position }) });
        }}>
          <label htmlFor={fieldId}>Question about the dialogue</label>
          <textarea ref={input} id={fieldId} rows="2" maxLength="500" placeholder="What time does the meeting start?"
            value={question} onChange={(event) => setQuestion(event.target.value)} />
          <label className="video-ask__limit"><input type="checkbox" checked={limitQuestions} onChange={(event) => setLimitQuestions(event.target.checked)} /> Limit answers to {timestamp(position)}</label>
          <button type="submit" disabled={pending || question.trim().length < 3}>Ask HarAI</button>
        </form>

        <div aria-live="polite" className="video-ask__result">
          {pending && <p role="status">Searching the transcript and checking the answer…</p>}
          {error && <p role="alert" className="video-ask__error">{error}</p>}
          {result?.beforeSeconds !== undefined && <small className="video-ask__scope">Through {timestamp(result.beforeSeconds)}</small>}
          {result && <p>{result.answer || (result.beforeSeconds === undefined
            ? "I couldn’t find an answer in this video’s dialogue." : "There’s no supporting dialogue up to that point.")}</p>}
        </div>
        {result?.citations.length > 0 && (
          <section className="video-ask__sources" aria-label="Transcript citations">
            <h3>From the transcript</h3>
            <ul>
              {result.citations.map(({ seconds, quote }) => (
                <li key={JSON.stringify([seconds, quote])}>
                  <button type="button" aria-label={`Jump to ${timestamp(seconds)}`} onClick={() => seek(seconds)}>{timestamp(seconds)}</button>
                  <q>{quote}</q>
                </li>
              ))}
            </ul>
            <p>Answered by {result.model}</p>
          </section>
        )}
      </dialog>
    </>
  );
}
