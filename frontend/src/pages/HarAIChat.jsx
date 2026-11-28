import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaPaperPlane, FaPlus, FaRobot } from "react-icons/fa";
import useHarAIChat from "../hooks/useHarAIChat.js";
import { getPosterUrl } from "../utils/imageFallback.js";
import api from "../services/authService.js";
import "./HarAIChat.css";

const samplePrompts = [
  { label: "Match my mood", detail: "A lighter end to a long day", text: "I’ve had a long day. Help me choose something uplifting. Ask me a question to narrow it down." },
  { label: "Help me decide", detail: "Compare two films, without spoilers", text: "Compare Arrival and Interstellar without spoilers. Which is better for a quiet movie night?" },
  { label: "Fit my evening", detail: "Your language, genre, and time limit", text: "Find a Korean thriller under two hours, with no horror." },
  { label: "Show me around", detail: "Understand what you can do here", text: "I’m new to HarStream. How do I find a film I can play and watch it with friends?" },
];

function MovieEvidence({ movie }) {
  const content = (
    <>
      <img src={getPosterUrl(movie.poster_path, "w185")} alt="" loading="lazy" />
      <div>
        <strong>{movie.title}</strong>
        <span>{[movie.release_date?.slice(0, 4), movie.runtime ? `${movie.runtime} min` : "", movie.streamable ? "Play on HarStream" : ""].filter(Boolean).join(" · ")}</span>
        {movie.reason && <p>{movie.reason}</p>}
      </div>
    </>
  );

  return movie.source === "reference" ? <div className="harai-chat__film">{content}</div>
    : <Link className="harai-chat__film" to={`/movie/${encodeURIComponent(movie.id)}`}>{content}</Link>;
}

export default function HarAIChat() {
  const [params, setParams] = useSearchParams();
  const [initialId] = useState(() => params.get("conversation"));
  const prompt = params.get("prompt")?.trim();
  const [draft, setDraft] = useState("");
  const { conversationId, messages, pending, error, send, reset, open } = useHarAIChat(initialId);
  const [chats, setChats] = useState([]);
  const [historyError, setHistoryError] = useState("");
  const [mode, setMode] = useState("checking");
  useEffect(() => {
    const controller = new AbortController();
    api.get("/chat/status", { signal: controller.signal }).then(({ data }) => setMode(data.mode)).catch(() => { if (!controller.signal.aborted) setMode("unknown"); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (pending) return;
    const controller = new AbortController();
    api.get("/chat/history", { signal: controller.signal }).then(({ data }) => {
      setChats(data.conversations);
      setHistoryError("");
    }).catch(() => { if (!controller.signal.aborted) setHistoryError("Saved chats couldn’t load. You can still start a new one."); });
    return () => controller.abort();
  }, [pending]);
  const lastPrompt = useRef("");
  const end = useRef(null);

  useEffect(() => {
    if (!prompt || prompt === lastPrompt.current || pending) return;
    const timer = setTimeout(() => {
      lastPrompt.current = prompt;
      if (prompt.length <= 2000) void send(prompt);
      else setDraft(prompt.slice(0, 2000));
    }, 0);
    return () => clearTimeout(timer);
  }, [pending, prompt, send]);

  useEffect(() => {
    if (conversationId && !pending && (params.get("conversation") !== conversationId || params.has("prompt"))) {
      setParams({ conversation: conversationId }, { replace: true });
    }
  }, [conversationId, params, pending, setParams]);

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, pending]);

  async function submit(event) {
    event.preventDefault();
    const text = draft;
    setDraft("");
    if (!(await send(text))) setDraft((current) => current || text);
  }

  function newConversation() {
    reset();
    lastPrompt.current = "";
    setDraft("");
    setParams({}, { replace: true });
  }

  return (
    <main className="harai-chat">
      <div className="harai-chat__shell">
        <Link className="harai-chat__back" to="/"><FaArrowLeft aria-hidden="true" /> Home</Link>
        <header className="harai-chat__header">
          <div><FaRobot aria-hidden="true" /><h1>HarAI</h1></div>
          <button className="harai-chat__new" type="button" disabled={pending} onClick={newConversation}><FaPlus aria-hidden="true" /> New chat</button>
        </header>

        <p className="harai-chat__intro">Your movie companion. Tell me what you like, and we’ll find your next watch together.</p>
        <div className="harai-chat__workspace">
        <aside className="harai-chat__history" aria-label="Saved conversations">
          <span className="harai-chat__eyebrow">Your conversations</span>
          {historyError && <p role="status">{historyError}</p>}
          {!chats.length && !historyError && <p>Your chats will appear here. Come back to keep exploring.</p>}
          {chats.slice(0, 12).map((chat) => <button key={chat.id} type="button" disabled={pending} aria-current={chat.id === conversationId ? "true" : undefined} onClick={async () => { if (await open(chat.id)) setParams({ conversation: chat.id }, { replace: true }); }}>{chat.title}<small>{new Date(chat.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small></button>)}
          <div className="harai-chat__guide"><strong>A good place to start</strong><p>Share your mood, preferred language, and how much time you have. You can change your mind as we go.</p><Link to="/demo">Try the player sample →</Link></div>
        </aside>
        <div className="harai-chat__main">
        <div className="harai-chat__connection" role="status"><span data-mode={mode} />{mode === "ready" ? "Local AI ready · Replies use your conversation" : mode === "configured" ? "AI configured · Catalog backup available" : mode === "catalog" ? "Catalog mode · Conversational AI is unavailable" : mode === "checking" ? "Checking AI connection…" : "Connection status unavailable"}</div>
        <div className="harai-chat__conversation" role="log" aria-label="HarAI conversation">
          {messages.length === 0 && !pending && (
            <section className="harai-chat__start" aria-label="Suggested questions">
              <h2>What are you in the mood for?</h2>
              <p>Talk naturally. I can help you choose, compare, or understand how HarStream works.</p>
              <div className="harai-chat__prompt-grid">{samplePrompts.map(({ label, detail, text }) => <button key={label} type="button" onClick={() => send(text)}><strong>{label}</strong><span>{detail}</span></button>)}</div>
            </section>
          )}
          {messages.map((turn) => (
            <article key={turn.id} className={`harai-chat__turn harai-chat__turn--${turn.sender}`}>
              <strong>{turn.sender === "user" ? "You" : turn.source === "catalog" ? "HarAI · Catalog reply" : "HarAI"}</strong>
              <p>{turn.text}</p>
              {turn.recommendations?.length > 0 && (
                <div className="harai-chat__films">{turn.recommendations.map((movie) => <MovieEvidence movie={movie} key={movie.id} />)}</div>
              )}
              {turn.action?.type === "NAVIGATE" && <Link to={turn.action.path}>Go to this page →</Link>}
              {turn.id === messages.at(-1)?.id && turn.suggestions?.length > 0 && (
                <div className="harai-chat__follow-ups">
                  {turn.suggestions.map((text) => <button type="button" key={text} disabled={pending} onClick={() => send(text)}>{text}</button>)}
                </div>
              )}
            </article>
          ))}
          {pending && <p className="harai-chat__status" role="status">{messages.length ? "Thinking about your request…" : "Opening your conversation…"}</p>}
          {error && <p className="harai-chat__error" role="alert">{error}</p>}
          <div ref={end} />
        </div>

        <form className="harai-chat__compose" onSubmit={submit}>
          <label htmlFor="harai-chat-input">Message HarAI</label>
          <div>
            <textarea id="harai-chat-input" rows={2} value={draft} onChange={(event) => setDraft(event.target.value)}
              maxLength={2000} placeholder="Tell me your mood, a film you loved, or ask a question…" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (!pending && draft.trim()) void submit(event); } }} />
            <button type="submit" disabled={pending || !draft.trim()}><FaPaperPlane aria-hidden="true" /> Send</button>
          </div>
        <small className="harai-chat__hint">Enter to send · Shift + Enter for a new line · {draft.length}/2000</small>
        <p className="harai-chat__note">AI can make mistakes. Movie cards show verified details; “Play on HarStream” means playback is available here.</p>
        </form>
        </div>
        </div>
      </div>
    </main>
  );
}
