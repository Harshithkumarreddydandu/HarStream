import express from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { readDB, writeDB } from "../utils/db.js";
import { authenticateToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { sendOtpEmail } from "../utils/email.js";
import { canSendOtp, storeOtp, verifyAndConsumeOtp } from "../utils/otpStore.js";
import { revokeAllForUser } from "../utils/refreshTokens.js";
import {
  settingsProfileSchema,
  changePasswordSchema,
  changeEmailRequestSchema,
  changeEmailVerifySchema,
  phoneSchema,
  preferencesSchema,
  subscriptionSchema,
} from "../schemas/authSchemas.js";

const router = express.Router();
const normalizeEmail = (value = "") => String(value).trim().toLowerCase();
const defaultPreferences = {
  language: "en-US",
  appearance: "dark",
  autoplayNext: true,
  autoplayPreviews: false,
  defaultQuality: "Auto",
  subtitlesEnabled: true,
  playbackSpeed: "1x",
  dataSaver: false,
  personalizedRecommendations: true,
  aiPersonalization: true,
  reducedAnimations: false,
  notifications: {
    newReleases: true,
    recommendations: true,
    security: true,
    marketing: false,
    watchlistUpdates: true,
  },
};

const getUsers = () => readDB("users.json");
const saveUsers = (users) => writeDB("users.json", users);

const normalizePreferences = (prefs = {}) => ({
  ...defaultPreferences,
  ...prefs,
  notifications: {
    ...defaultPreferences.notifications,
    ...(prefs.notifications || {}),
  },
});

const normalizeSubscription = (sub = {}) => ({
  plan: sub.plan || "Basic",
  status: sub.status || "active",
  startedAt: sub.startedAt || new Date().toISOString(),
  expiresAt: sub.expiresAt || null,
  autoRenew: Boolean(sub.autoRenew ?? true),
});

const normalizeUser = (user) => {
  const subscription = normalizeSubscription(user.subscription || {});
  const preferences = normalizePreferences(user.preferences || {});

  return {
    ...user,
    plan: user.plan || subscription.plan || "Basic",
    phoneNumber: user.phoneNumber || "",
    avatar: user.avatar || "cinema-lion",
    emailVerified: Boolean(user.emailVerified),
    subscription,
    preferences,
    sessions: user.sessions || [],
    pendingEmail: user.pendingEmail || null,
  };
};

const buildUserPayload = (user) => {
  const normalized = normalizeUser(user);

  return {
    id: normalized.id,
    name: normalized.name,
    email: normalized.email,
    phoneNumber: normalized.phoneNumber,
    role: normalized.role,
    emailVerified: normalized.emailVerified,
    plan: normalized.plan || normalized.subscription.plan,
    avatar: normalized.avatar,
    subscription: normalized.subscription,
    preferences: normalized.preferences,
    sessions: normalized.sessions,
    createdAt: normalized.createdAt,
    updatedAt: normalized.updatedAt || normalized.createdAt,
    lastLoginAt: normalized.lastLoginAt,
  };
};

const ensureCurrentUser = (user) => {
  const normalized = normalizeUser(user);
  if (!normalized.subscription || !normalized.subscription.plan) {
    normalized.subscription = normalizeSubscription({ plan: user.plan || "Basic" });
  }
  if (!normalized.preferences || Object.keys(normalized.preferences).length === 0) {
    normalized.preferences = normalizePreferences({});
  }
  return normalized;
};

const createSessionRecord = (userId, sessionId = crypto.randomUUID()) => ({
  id: sessionId,
  userId,
  device: "Current device",
  browser: "Browser",
  createdAt: new Date().toISOString(),
  lastActiveAt: new Date().toISOString(),
  current: true,
});

const getCurrentUser = (userId) => {
  const users = getUsers();
  const user = users.find((entry) => entry.id === userId);
  if (!user) return null;
  return ensureCurrentUser(user);
};

const saveCurrentUser = (user) => {
  const users = getUsers();
  const index = users.findIndex((entry) => entry.id === user.id);
  if (index === -1) return false;
  users[index] = ensureCurrentUser(user);
  saveUsers(users);
  return true;
};

router.get("/settings", authenticateToken, async (req, res) => {
  try {
    const user = getCurrentUser(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      user: buildUserPayload(user),
      settings: {
        account: {
          name: user.name,
          email: user.email,
          phoneNumber: user.phoneNumber || "",
          avatar: user.avatar,
          createdAt: user.createdAt,
          plan: user.plan || user.subscription?.plan || "Basic",
          subscription: user.subscription || { plan: "Basic", status: "active" },
        },
        preferences: normalizePreferences(user.preferences || {}),
        subscription: normalizeSubscription(user.subscription || {}),
        sessions: Array.isArray(user.sessions) ? user.sessions : [],
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to load settings." });
  }
});

router.get("/watchlist", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const watchlist = readDB("watchlist.json");
    const userWatchlist = watchlist.filter((w) => w.userId === userId);
    res.json(userWatchlist);
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve watchlist" });
  }
});

router.post("/watchlist", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const { movieId, title, poster_path, type } = req.body;

    if (!movieId) {
      return res.status(400).json({ error: "Movie ID is required" });
    }

    const watchlist = readDB("watchlist.json");
    const itemIndex = watchlist.findIndex((w) => w.userId === userId && w.movieId === String(movieId));

    if (itemIndex > -1) {
      watchlist.splice(itemIndex, 1);
      if (!writeDB("watchlist.json", watchlist)) throw new Error("Could not save the updated watchlist.");
      return res.json({ message: "Removed from watchlist", added: false });
    }

    const newItem = {
      userId,
      movieId: String(movieId),
      title: title || "Unknown Movie",
      poster_path: poster_path || "",
      type: type || "custom",
      addedAt: new Date().toISOString(),
    };

    watchlist.push(newItem);
    if (!writeDB("watchlist.json", watchlist)) throw new Error("Could not save the updated watchlist.");
    return res.json({ message: "Added to watchlist", added: true, item: newItem });
  } catch (error) {
    res.status(500).json({ error: "Failed to update watchlist" });
  }
});

router.get("/history", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const history = readDB("history.json");
    const userHistory = history.filter((h) => h.userId === userId);
    res.json(userHistory);
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve watch history" });
  }
});

router.post("/history", authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    const { movieId, title, poster_path, watchedSeconds, totalDuration } = req.body;

    if (!movieId || !Number.isFinite(watchedSeconds) || watchedSeconds < 0 || !Number.isFinite(totalDuration) || totalDuration <= 0) {
      return res.status(400).json({ error: "Provide a movie ID, a valid playback position, and a positive duration." });
    }

    const history = readDB("history.json");
    const itemIndex = history.findIndex((h) => h.userId === userId && h.movieId === String(movieId));

    const savedSeconds = Math.min(watchedSeconds, totalDuration);
    const progressPercent = Math.round((savedSeconds / totalDuration) * 100);

    const historyData = {
      userId,
      movieId: String(movieId),
      title: title || "Unknown Movie",
      poster_path: poster_path || "",
      watchedSeconds: savedSeconds,
      totalDuration,
      progressPercent,
      updatedAt: new Date().toISOString(),
    };

    if (itemIndex > -1) {
      history[itemIndex] = historyData;
    } else {
      history.push(historyData);
    }

    writeDB("history.json", history);
    res.json({ message: "Watch progress updated successfully", progress: historyData });
  } catch (error) {
    console.error("History Save Error:", error);
    res.status(500).json({ error: "Failed to save watch progress" });
  }
});

router.patch("/profile", authenticateToken, validate(settingsProfileSchema), async (req, res) => {
  try {
    const users = getUsers();
    const userIndex = users.findIndex((entry) => entry.id === req.user.id);

    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found." });
    }

    const user = users[userIndex];
    const { name, avatar, phoneNumber } = req.body;

    if (name && String(name).trim()) {
      user.name = String(name).trim();
    }

    if (avatar !== undefined) {
      user.avatar = String(avatar || "cinema-lion");
    }

    if (phoneNumber !== undefined) {
      const nextPhone = String(phoneNumber || "").trim();
      if (nextPhone && !/^\+?[1-9]\d{1,14}(?:[\s-]?\d{1,14})*$/.test(nextPhone)) {
        return res.status(400).json({ error: "Phone number format is invalid." });
      }
      user.phoneNumber = nextPhone;
    }

    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    res.json({ message: "Profile updated successfully.", user: buildUserPayload(user) });
  } catch (error) {
    res.status(500).json({ error: "Unable to update profile." });
  }
});

router.post("/change-password", authenticateToken, validate(changePasswordSchema), async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const users = getUsers();
    const user = users.find((entry) => entry.id === req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const isCurrentPasswordValid = await bcrypt.compare(String(currentPassword), user.password || "");
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    const isSamePassword = await bcrypt.compare(String(newPassword), user.password || "");
    if (isSamePassword) {
      return res.status(400).json({ error: "New password must differ from the current password." });
    }

    user.password = await bcrypt.hash(String(newPassword), 12);
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    res.json({ message: "Password updated successfully. Current session remains valid; sign out other devices from Settings if needed." });
  } catch (error) {
    res.status(500).json({ error: "Unable to change password." });
  }
});

router.post("/change-email/request", authenticateToken, validate(changeEmailRequestSchema), async (req, res) => {
  try {
    const { newEmail, currentPassword } = req.body;
    const normalizedEmail = normalizeEmail(newEmail);
    const users = getUsers();
    const user = users.find((entry) => entry.id === req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const isCurrentPasswordValid = await bcrypt.compare(String(currentPassword), user.password || "");
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    if (normalizeEmail(user.email) === normalizedEmail) {
      return res.status(400).json({ error: "This is already your current email address." });
    }

    if (users.some((entry) => normalizeEmail(entry.email) === normalizedEmail && entry.id !== user.id)) {
      return res.status(400).json({ error: "This email address is already in use." });
    }

    const allowed = await canSendOtp(normalizedEmail, "change-email");
    if (!allowed) {
      return res.status(429).json({ error: "Please wait before requesting another email verification code." });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    await storeOtp(normalizedEmail, "change-email", otp);
    user.pendingEmail = normalizedEmail;
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    await sendOtpEmail(normalizedEmail, otp, "email-change", { name: user.name || "there" });

    res.json({ message: "Verification code sent to your new email address.", email: normalizedEmail });
  } catch (error) {
    res.status(500).json({ error: "Unable to request email change." });
  }
});

router.post("/change-email/verify", authenticateToken, validate(changeEmailVerifySchema), async (req, res) => {
  try {
    const { newEmail, otp } = req.body;
    const normalizedEmail = normalizeEmail(newEmail);
    const users = getUsers();
    const user = users.find((entry) => entry.id === req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    if (user.pendingEmail !== normalizedEmail) {
      return res.status(400).json({ error: "Email change request not found for this address." });
    }

    const verified = await verifyAndConsumeOtp(normalizedEmail, "change-email", otp);
    if (!verified) {
      return res.status(401).json({ error: "Invalid or expired verification code." });
    }

    if (users.some((entry) => normalizeEmail(entry.email) === normalizedEmail && entry.id !== user.id)) {
      return res.status(400).json({ error: "This email address is already in use." });
    }

    user.email = normalizedEmail;
    user.emailVerified = true;
    user.pendingEmail = null;
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    res.json({ message: "Email updated successfully.", user: buildUserPayload(user) });
  } catch (error) {
    res.status(500).json({ error: "Unable to verify email change." });
  }
});

router.patch("/phone", authenticateToken, validate(phoneSchema), async (req, res) => {
  try {
    const { phoneNumber, remove } = req.body;
    const users = getUsers();
    const user = users.find((entry) => entry.id === req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    if (remove === true || !phoneNumber) {
      user.phoneNumber = "";
      user.updatedAt = new Date().toISOString();
      saveUsers(users);
      return res.json({ message: "Phone number removed.", user: buildUserPayload(user) });
    }

    const nextPhone = String(phoneNumber).trim();
    if (!/^\+?[1-9]\d{1,14}(?:[\s-]?\d{1,14})*$/.test(nextPhone)) {
      return res.status(400).json({ error: "Use an international-friendly phone number such as +91 98765 43210." });
    }

    user.phoneNumber = nextPhone;
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    res.json({ message: "Phone number updated successfully.", user: buildUserPayload(user) });
  } catch (error) {
    res.status(500).json({ error: "Unable to update phone number." });
  }
});

router.patch("/preferences", authenticateToken, validate(preferencesSchema), async (req, res) => {
  try {
    const users = getUsers();
    const user = users.find((entry) => entry.id === req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const nextPreferences = normalizePreferences({
      ...user.preferences,
      ...req.body,
      notifications: {
        ...(user.preferences?.notifications || defaultPreferences.notifications),
        ...(req.body.notifications || {}),
      },
    });

    user.preferences = nextPreferences;
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    res.json({ message: "Preferences saved.", preferences: user.preferences });
  } catch (error) {
    res.status(500).json({ error: "Unable to save preferences." });
  }
});

router.patch("/subscription", authenticateToken, validate(subscriptionSchema), async (req, res) => {
  try {
    const users = getUsers();
    const user = users.find((entry) => entry.id === req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    user.subscription = normalizeSubscription({
      ...(user.subscription || {}),
      ...req.body,
    });
    user.plan = user.subscription.plan;
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    res.json({ message: "Subscription updated.", user: buildUserPayload(user) });
  } catch (error) {
    res.status(500).json({ error: "Unable to update subscription." });
  }
});

router.get("/sessions", authenticateToken, async (req, res) => {
  try {
    const user = getCurrentUser(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found." });

    res.json({ sessions: Array.isArray(user.sessions) ? user.sessions : [] });
  } catch (error) {
    res.status(500).json({ error: "Unable to load sessions." });
  }
});

router.post("/sessions/logout-others", authenticateToken, async (req, res) => {
  try {
    const users = getUsers();
    const userIndex = users.findIndex((entry) => entry.id === req.user.id);
    if (userIndex === -1) return res.status(404).json({ error: "User not found." });

    const user = users[userIndex];
    const sessionId = req.user.sessionId || user.currentSessionId;

    user.sessions = Array.isArray(user.sessions)
      ? user.sessions.filter((entry) => entry.id === sessionId)
      : [];

    if (sessionId) {
      user.currentSessionId = sessionId;
      if (!user.sessions.some((entry) => entry.id === sessionId)) {
        user.sessions.push(createSessionRecord(user.id, sessionId));
      }
    }

    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    await revokeAllForUser(user.id);
    res.json({ message: "Other sessions were signed out. Current session remains active." });
  } catch (error) {
    res.status(500).json({ error: "Unable to sign out other sessions." });
  }
});

router.delete("/history", authenticateToken, async (req, res) => {
  try {
    const history = readDB("history.json");
    const cleared = history.filter((entry) => entry.userId !== req.user.id);
    writeDB("history.json", cleared);
    res.json({ message: "Watch history cleared." });
  } catch (error) {
    res.status(500).json({ error: "Unable to clear watch history." });
  }
});

router.delete("/ai-history", authenticateToken, async (req, res) => {
  try {
    const history = readDB("chat-history.json");
    if (Array.isArray(history)) {
      const filtered = history.filter((entry) => entry.userId !== req.user.id);
      writeDB("chat-history.json", filtered);
    } else {
      writeDB("chat-history.json", []);
    }

    res.json({ message: "AI conversation history cleared." });
  } catch (error) {
    res.status(500).json({ error: "Unable to clear AI history." });
  }
});

export default router;
