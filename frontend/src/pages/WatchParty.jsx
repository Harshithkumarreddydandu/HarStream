import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaCopy, FaUsers } from "react-icons/fa";
import PartyPlayer from "../components/party/PartyPlayer.jsx";
import useWatchParty from "../hooks/useWatchParty.js";
import { getCustomMovieDetails, getCustomMovies } from "../services/videoService.js";
import "./WatchParty.css";

const roomPattern = /^[a-f0-9]{16}$/i;

function getRoomCode(value) {
  const input = value.trim();
  if (roomPattern.test(input)) return input.toLowerCase();
  try {
    const code = new URL(input).searchParams.get("room") ?? "";
    if (roomPattern.test(code)) return code.toLowerCase();
  } catch {
    // An incomplete invite remains invalid.
  }
  return "";
}

export default function WatchParty() {
  const [params, setParams] = useSearchParams();
  const [initialRoom] = useState(() => getRoomCode(params.get("room") ?? ""));
  const [inviteInput, setInviteInput] = useState(initialRoom);
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState("");
  const [selection, setSelection] = useState(() => params.get("movie") ?? "");
  const [movie, setMovie] = useState(null);
  const [movieError, setMovieError] = useState("");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const chatLog = useRef(null);
  const { party, playback, messages, connected, error, request, publish, leave } = useWatchParty(initialRoom);
  const roomId = party?.id;
  const movieId = party?.movieId;
  const inviteUrl = roomId ? new URL(`/watch-party?room=${roomId}`, window.location.origin).href : "";

  useEffect(() => {
    const controller = new AbortController();
    getCustomMovies(controller.signal).then((data) => {
      setCatalog(data.filter((entry) => entry.status === "ready" && entry.videoUrl));
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogError("Could not load the video catalog. Reload to try again.");
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!roomId) return;
    setParams({ room: roomId }, { replace: true });
  }, [roomId, setParams]);

  useEffect(() => {
    if (!movieId) return;
    const controller = new AbortController();
    getCustomMovieDetails(movieId, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      if (data.status === "ready" && data.videoUrl) setMovie(data);
      else setMovieError("This party’s video is no longer available.");
    }).catch(() => {
      if (!controller.signal.aborted) setMovieError("Could not load this party’s video.");
    });
    return () => controller.abort();
  }, [movieId]);

  useEffect(() => {
    const log = chatLog.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  async function submit(event, action, input) {
    event.preventDefault();
    setFeedback("");
    if (!input) {
      setFeedback("Enter a valid invitation link or room code.");
      return;
    }
    setPending(true);
    const ok = await request(action, input);
    if (ok && action === "chat-message") setMessage("");
    setPending(false);
  }

  function leaveParty() {
    leave();
    setMovie(null);
    setMovieError("");
    setMessage("");
    setInviteInput("");
    setFeedback("");
    setParams({}, { replace: true });
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setFeedback("Invite copied.");
    } catch {
      setFeedback("Select the invite link to copy it.");
    }
  }

  const selectedMovie = catalog?.find((entry) => entry.id === selection);

  return (
    <main className="watch-party">
      <Link className="watch-party__back" to="/"><FaArrowLeft aria-hidden="true" /> Home</Link>
      <header className="watch-party__heading">
        <FaUsers aria-hidden="true" />
        <h1>Watch Party</h1>
      </header>
      <div className="watch-party__status" aria-live="polite">
        {feedback || error || (!connected ? "Connecting to the party server…" : "")}
      </div>

      {party ? (
        <div className="watch-party__room">
          <section aria-label="Party playback">
            <div className="watch-party__room-bar">
              <div>
                <strong>{party.isHost ? "You’re hosting" : "Following the host"}</strong>
                <span>{party.participantCount} {party.participantCount === 1 ? "viewer" : "viewers"}</span>
              </div>
              <button className="watch-party__secondary" type="button" onClick={leaveParty}>Leave party</button>
            </div>
            <div className="watch-party__screen">
              {movie?.id === movieId ? (
                <PartyPlayer
                  key={roomId}
                  movie={movie}
                  isHost={party.isHost}
                  connected={connected}
                  playback={playback}
                  publish={publish}
                />
              ) : <p role="status">{movieError || "Loading video…"}</p>}
            </div>
            <label className="watch-party__invite">
              Invite link
              <span>
                <input readOnly value={inviteUrl} onFocus={(event) => event.currentTarget.select()} />
                <button type="button" className="watch-party__secondary" onClick={copyInvite}>
                  <FaCopy aria-hidden="true" /> Copy link
                </button>
              </span>
            </label>
          </section>

          <aside className="watch-party__panel watch-party__chat" aria-labelledby="party-chat-title">
            <h2 id="party-chat-title">Party chat</h2>
            <div className="watch-party__chat-log" ref={chatLog} role="log" aria-label="Party messages" tabIndex={0}>
              {messages.length === 0 && <p>Say hello when your friends join.</p>}
              {messages.map((entry) => (
                <p key={entry.id}><strong>{entry.userName}</strong> {entry.message}</p>
              ))}
            </div>
            <form onSubmit={(event) => submit(event, "chat-message", message.trim())}>
              <label htmlFor="watch-party-message">Message</label>
              <div className="watch-party__message-row">
                <input id="watch-party-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} />
                <button type="submit" className="watch-party__button" disabled={!connected || pending || !message.trim()}>Send</button>
              </div>
            </form>
          </aside>
        </div>
      ) : (
        <div className="watch-party__lobby">
          <form className="watch-party__panel" onSubmit={(event) => submit(event, "create-party", selectedMovie?.id)}>
            <h2>Host a party</h2>
            <p>Pick a playable upload. You’ll control playback for the room.</p>
            <label htmlFor="watch-party-movie">Choose a video</label>
            <select id="watch-party-movie" value={selectedMovie?.id ?? ""} onChange={(event) => setSelection(event.target.value)} disabled={!catalog?.length}>
              <option value="">{catalog?.length ? "Select a video" : catalog ? "No playable uploads yet" : "Loading videos…"}</option>
              {catalog?.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
            </select>
            {catalogError && <p role="alert">{catalogError}</p>}
            <button className="watch-party__button" type="submit" disabled={!connected || pending || !selectedMovie}>Create party</button>
          </form>
          <form className="watch-party__panel" onSubmit={(event) => submit(event, "join-party", getRoomCode(inviteInput))}>
            <h2>Join a party</h2>
            <p>Paste the live invite from your host.</p>
            <label htmlFor="watch-party-invite">Invite link or room code</label>
            <input id="watch-party-invite" value={inviteInput} onChange={(event) => setInviteInput(event.target.value)} maxLength={250} spellCheck={false} />
            <button className="watch-party__button" type="submit" disabled={!connected || pending || !inviteInput.trim()}>Join party</button>
          </form>
        </div>
      )}
    </main>
  );
}
