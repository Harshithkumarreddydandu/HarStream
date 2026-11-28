import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaRegCommentDots, FaTimes } from "react-icons/fa";
import { useAuth } from "../hooks/useAuth";
import useHarAIChat from "../hooks/useHarAIChat.js";
import "./HarAIButton.css";

function HarAIButton() {
  const { isAuthenticated } = useAuth();
  const panelId = useId();
  const end = useRef(null);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, pending, error, conversationId, send } = useHarAIChat();

  useEffect(() => {
    if (open && messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open, pending]);

  async function handleSend(event) {
    event.preventDefault();
    const message = input.trim();
    if (!message || pending) return;
    setInput("");
    if (!(await send(message))) setInput((current) => current || message);
  }

  return (
    <aside className="har-quick-chat" aria-label="HarAI quick chat">
      {open && (
        <section id={panelId} className="har-quick-chat__panel" aria-label="Ask HarAI">
          <header>
            <strong>HarAI</strong>
            <Link to={conversationId ? `/ai?conversation=${encodeURIComponent(conversationId)}` : "/ai"} onClick={() => setOpen(false)}>Open full chat</Link>
            <button type="button" aria-label="Close HarAI" onClick={() => setOpen(false)}><FaTimes aria-hidden="true" /></button>
          </header>
          {isAuthenticated ? <>
            <div className="har-quick-chat__log" role="log" aria-label="Chat messages">
              {!messages.length && <p>Ask for a recommendation, compare films, or follow up on a pick.</p>}
              {messages.map((message) => (
                <article key={message.id}>
                  <strong>{message.sender === "user" ? "You" : message.source === "catalog" ? "HarAI · Catalog" : "HarAI"}</strong>
                  <p>{message.text}</p>
                  {message.action?.type === "NAVIGATE" && <Link to={message.action.path} onClick={() => setOpen(false)}>Open in HarStream</Link>}
                  {message.recommendations?.length > 0 && <ul>
                    {message.recommendations.map((movie) => <li key={movie.id}>{movie.source === "reference" ? movie.title
                      : <Link to={`/movie/${encodeURIComponent(movie.id)}`} onClick={() => setOpen(false)}>{movie.title}</Link>}</li>)}
                  </ul>}
                  {message.id === messages.at(-1)?.id && message.suggestions?.length > 0 && (
                    <div className="har-quick-chat__suggestions">
                      {message.suggestions.map((suggestion) => <button type="button" key={suggestion} disabled={pending} onClick={() => send(suggestion)}>{suggestion}</button>)}
                    </div>
                  )}
                </article>
              ))}
              {pending && <p role="status">Checking the catalog…</p>}
              {error && <p role="alert">{error}</p>}
              <div ref={end} />
            </div>
            <form onSubmit={handleSend}>
              <input aria-label="Message HarAI" placeholder="Ask a question…" maxLength={2000} value={input} onChange={(event) => setInput(event.target.value)} />
              <button type="submit" disabled={pending || !input.trim()}>Send</button>
            </form>
          </> : <p><Link to="/login" state={{ returnTo: "/ai" }} onClick={() => setOpen(false)}>Sign in to chat with HarAI</Link></p>}
        </section>
      )}
      <button type="button" className="har-quick-chat__trigger" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(!open)}>
        <FaRegCommentDots aria-hidden="true" /> <span>HarAI</span>
      </button>
    </aside>
  );
}

export default HarAIButton;
