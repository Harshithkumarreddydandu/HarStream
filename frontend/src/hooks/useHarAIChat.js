import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/authService.js";

export default function useHarAIChat(initialId = null) {
  const conversation = useRef(initialId);
  const operation = useRef(null);
  const [conversationId, setConversationId] = useState(initialId);
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(Boolean(initialId));
  const [error, setError] = useState("");

  const open = useCallback(async (id) => {
    if (operation.current || !id) return false;
    const controller = new AbortController();
    operation.current = controller;
    setPending(true);
    setError("");
    try {
      const { data } = await api.get(`/chat/conversations/${encodeURIComponent(id)}`, { signal: controller.signal });
      if (controller.signal.aborted) return false;
      conversation.current = id;
      setConversationId(id);
      setMessages(data.conversation.messages);
      return true;
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.response?.status === 404 ? "That conversation couldn’t be found." : "Couldn’t load the conversation. Try again.");
      return false;
    } finally {
      if (!controller.signal.aborted) {
        operation.current = null;
        setPending(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = initialId ? setTimeout(() => { void open(initialId); }, 0) : null;
    return () => { clearTimeout(timer); operation.current?.abort(); operation.current = null; };
  }, [initialId, open]);

  const send = useCallback(async (input) => {
    const message = input.trim();
    if (!message || message.length > 2000 || operation.current) return false;

    const controller = new AbortController();
    operation.current = controller;
    const userMessage = { id: crypto.randomUUID?.() ?? `pending-${Date.now()}`, sender: "user", text: message };
    setMessages((current) => [...current, userMessage]);
    setError("");
    setPending(true);
    try {
      const { data } = await api.post("/chat", { message, conversationId: conversation.current }, { signal: controller.signal });
      if (controller.signal.aborted) return false;
      conversation.current = data.conversationId;
      setConversationId(data.conversationId);
      setMessages((current) => [...current, data.messageRecord]);
      return true;
    } catch (failure) {
      if (controller.signal.aborted) return false;
      setMessages((current) => current.filter((turn) => turn.id !== userMessage.id));
      if (failure.response?.status === 401) setError("Your session has expired. Sign in again to continue.");
      else if (failure.response?.status === 404) setError("That conversation ended. Start a new chat to continue.");
      else setError("HarAI couldn’t complete that reply. Try sending it again.");
      return false;
    } finally {
      if (!controller.signal.aborted) {
        operation.current = null;
        setPending(false);
      }
    }
  }, []);

  const reset = () => {
    if (operation.current) return;
    conversation.current = null;
    setConversationId(null);
    setMessages([]);
    setError("");
  };

  return { conversationId, messages, pending, error, send, reset, open };
}
