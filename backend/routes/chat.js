import express from "express";
import crypto from "crypto";
import { authenticateToken } from "../middleware/auth.js";
import { readDB, writeDB } from "../utils/db.js";
import { providerConfig } from "../utils/aiProvider.js";
import { generateChatReply } from "../utils/ai.js";

const router = express.Router();

const getConversationStore = () => readDB("chat-history.json");
const saveConversationStore = (data) => writeDB("chat-history.json", data);
const normalizeConversations = (list = []) => Array.isArray(list) ? list : [];
const findConversation = (conversations, userId, id) => conversations.find((item) => item.userId === userId && item.id === id);

router.get("/status", authenticateToken, async (_req, res) => {
  const config = providerConfig();
  if (!config) return res.json({ mode: "catalog" });
  if (!config.ollama) return res.json({ mode: "configured" });
  try {
    const response = await fetch(new URL("/api/tags", config.endpoint), { signal: AbortSignal.timeout(2000) });
    if (!response.ok) throw new Error("Unavailable");
    const { models = [] } = await response.json();
    return res.json({ mode: models.some(({ name }) => name === config.model) ? "ready" : "catalog" });
  } catch {
    return res.json({ mode: "catalog" });
  }
});

router.get("/history", authenticateToken, (req, res) => {
  try {
    const conversations = normalizeConversations(getConversationStore());
    const userConversations = conversations
      .filter((item) => item.userId === req.user.id)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    return res.json({ conversations: userConversations });
  } catch (error) {
    return res.status(500).json({ error: "Failed to load chat history." });
  }
});

router.post("/conversations", authenticateToken, (req, res) => {
  try {
    const conversations = normalizeConversations(getConversationStore());
    const conversation = {
      id: crypto.randomUUID(),
      userId: req.user.id,
      title: "New conversation",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };

    conversations.push(conversation);
    saveConversationStore(conversations);

    return res.status(201).json({ conversation });
  } catch (error) {
    return res.status(500).json({ error: "Failed to create conversation." });
  }
});

router.get("/conversations", authenticateToken, (req, res) => {
  try {
    const conversations = normalizeConversations(getConversationStore());
    const userConversations = conversations.filter((item) => item.userId === req.user.id);
    return res.json({ conversations: userConversations });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch conversations." });
  }
});

router.get("/conversations/:id", authenticateToken, (req, res) => {
  const conversation = findConversation(normalizeConversations(getConversationStore()), req.user.id, req.params.id);
  if (!conversation) return res.status(404).json({ error: "Conversation not found." });
  return res.json({ conversation });
});

router.delete("/conversations/:id", authenticateToken, (req, res) => {
  try {
    const conversations = normalizeConversations(getConversationStore());
    const filtered = conversations.filter(
      (item) => !(item.userId === req.user.id && item.id === req.params.id)
    );

    saveConversationStore(filtered);
    return res.json({ message: "Conversation deleted successfully." });
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete conversation." });
  }
});

router.post("/", authenticateToken, async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedMessage) {
      return res.status(400).json({ error: "Message cannot be empty." });
    }
    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ error: "Use 2,000 characters or fewer." });
    }

    const userId = req.user.id;
    const previousConversation = conversationId && findConversation(normalizeConversations(getConversationStore()), userId, conversationId);
    if (conversationId && !previousConversation) return res.status(404).json({ error: "Conversation not found." });

    const structuredReply = await generateChatReply(trimmedMessage, { userId, history: previousConversation?.messages ?? [] });
    const conversations = normalizeConversations(getConversationStore());
    let conversation = findConversation(conversations, userId, conversationId);
    if (conversationId && !conversation) return res.status(404).json({ error: "Conversation not found." });

    if (!conversation) {
      conversation = {
        id: crypto.randomUUID(),
        userId: userId,
        title: trimmedMessage.slice(0, 40) || "New conversation",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: []
      };
      conversations.push(conversation);
    }

    const userMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      text: trimmedMessage,
      createdAt: new Date().toISOString()
    };

    conversation.messages.push(userMessage);
    conversation.updatedAt = new Date().toISOString();

    const replyText = structuredReply.message;

    const replyMessage = {
      id: crypto.randomUUID(),
      sender: "ai",
      text: replyText,
      recommendations: structuredReply.recommendations,
      source: structuredReply.source,
      intent: structuredReply.intent,
      suggestions: structuredReply.suggestions,
      action: structuredReply.action,
      createdAt: new Date().toISOString()
    };

    conversation.messages.push(replyMessage);
    conversation.updatedAt = new Date().toISOString();
    conversation.title = conversation.title === "New conversation"
      ? trimmedMessage.slice(0, 40)
      : conversation.title;

    if (!saveConversationStore(conversations)) throw new Error("Could not save conversation.");

    return res.json({
      success: structuredReply.success !== false,
      reply: replyText,
      message: replyText,
      intent: structuredReply.intent || "HELP",
      source: structuredReply.source,
      recommendations: structuredReply.recommendations || [],
      movies: structuredReply.recommendations || [],
      suggestions: structuredReply.suggestions || [],
      action: structuredReply.action || null,
      conversationId: conversation.id,
      data: structuredReply,
      messageRecord: { ...replyMessage }
    });
  } catch {
    return res.status(500).json({ error: "HarAI couldn't save or complete that reply. Try again." });
  }
});

export default router;
