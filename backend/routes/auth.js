import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { jwtSecret } from "../config/runtime.js";
import { readDB, writeDB } from "../utils/db.js";
import { sendOtpEmail } from "../utils/email.js";
import { addTokenToBlacklist, isTokenBlacklisted } from "../utils/tokenBlacklist.js";
import { createRefreshToken, consumeRefreshToken, revokeRefreshToken } from "../utils/refreshTokens.js";
import { storeOtp, verifyAndConsumeOtp, checkOtp, canSendOtp } from "../utils/otpStore.js";
import { validate } from "../middleware/validate.js";
import {
  registerSchema,
  loginSchema,
  sendOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  verifyResetCodeSchema,
  resetPasswordSchema,
} from "../schemas/authSchemas.js";

const router = express.Router();
const COOKIE_NAME = process.env.REFRESH_COOKIE_NAME || "harstream_refresh";
const REFRESH_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

const normalizeEmail = (value = "") => String(value).trim().toLowerCase();
const createOtp = () => String(crypto.randomInt(100000, 1000000));

const getUsers = () => readDB("users.json");
const saveUsers = (users) => writeDB("users.json", users);

const buildUserPayload = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber || "",
  role: user.role,
  emailVerified: Boolean(user.emailVerified),
  plan: user.plan || user.subscription?.plan || "Basic",
  avatar: user.avatar || "cinema-lion",
  subscription: user.subscription || { plan: "Basic", status: "active" },
  preferences: {
    language: user.preferences?.language || "en-US",
    appearance: user.preferences?.appearance || "dark",
    autoplayNext: user.preferences?.autoplayNext ?? true,
    autoplayPreviews: user.preferences?.autoplayPreviews ?? false,
    defaultQuality: user.preferences?.defaultQuality || "Auto",
    subtitlesEnabled: user.preferences?.subtitlesEnabled ?? true,
    playbackSpeed: user.preferences?.playbackSpeed || "1x",
    dataSaver: user.preferences?.dataSaver ?? false,
    reducedAnimations: user.preferences?.reducedAnimations ?? false,
    personalizedRecommendations: user.preferences?.personalizedRecommendations ?? true,
    aiPersonalization: user.preferences?.aiPersonalization ?? true,
    notifications: {
      newReleases: user.preferences?.notifications?.newReleases ?? true,
      recommendations: user.preferences?.notifications?.recommendations ?? true,
      security: user.preferences?.notifications?.security ?? true,
      marketing: user.preferences?.notifications?.marketing ?? false,
      watchlistUpdates: user.preferences?.notifications?.watchlistUpdates ?? true,
    },
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt || user.createdAt,
});

const createToken = (user) =>
  jwt.sign(
    {
      jti: crypto.randomUUID(),
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: Boolean(user.emailVerified),
    },
    jwtSecret,
    { expiresIn: "7d" }
  );


router.post("/register", validate(registerSchema), async (req, res) => {
  try {
    const { name, email, password, confirmPassword, plan, avatar } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const users = getUsers();
    let user = users.find((entry) => normalizeEmail(entry.email) === normalizedEmail);

    if (user && user.emailVerified) {
      return res.status(400).json({ error: "An account already exists with this email address." });
    }

    if (!user) {
      user = {
        id: crypto.randomUUID(),
        role: "user",
        createdAt: new Date().toISOString(),
      };
      users.push(user);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    user.name = String(name).trim() || "HarStream User";
    user.email = normalizedEmail;
    user.password = hashedPassword;
    user.plan = plan || user.plan || "Premium 4K";
    user.avatar = avatar || user.avatar || "cinema-lion";
    user.emailVerified = false;
    user.updatedAt = new Date().toISOString();

    saveUsers(users);

    const allowed = await canSendOtp(normalizedEmail, "signup");
    if (!allowed) {
      return res.status(429).json({ error: "Please wait a moment before requesting another verification code." });
    }

    const otp = createOtp();
    await storeOtp(normalizedEmail, "signup", otp);
    const emailResult = await sendOtpEmail(normalizedEmail, otp, "signup", { name: user.name });

    const resp = {
      message: "Verification code sent to your email. Please verify your account to continue.",
      email: normalizedEmail,
      requiresVerification: true,
    };

    if (process.env.NODE_ENV === "development" && emailResult?.previewUrl) {
      resp.previewUrl = emailResult.previewUrl;
    }

    res.status(201).json(resp);
  } catch (error) {
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

router.post("/login", validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const users = getUsers();
    const user = users.find((entry) => normalizeEmail(entry.email) === normalizedEmail);

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(String(password), user.password || "");
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        error: "Your email is not verified yet. Please verify your account before logging in.",
        requiresVerification: true,
        email: normalizedEmail,
      });
    }

    user.lastLoginAt = new Date().toISOString();
    user.updatedAt = new Date().toISOString();
    saveUsers(users);

    const token = createToken(user);

    // create refresh token and set cookie
    const { token: refreshToken, expiresAt } = await createRefreshToken(user.id, REFRESH_TTL_MS);
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(expiresAt),
    };
    res.cookie(COOKIE_NAME, refreshToken, cookieOptions);

    res.json({
      message: "Login successful.",
      token,
      user: buildUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ error: "Authentication failed. Please try again." });
  }
});

router.post("/send-otp", validate(sendOtpSchema), async (req, res) => {
  try {
    const { email, mode = "login", name = "" } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const users = getUsers();
    const existingUser = users.find((entry) => normalizeEmail(entry.email) === normalizedEmail);

    if (mode === "signup") {
      if (existingUser && existingUser.emailVerified) {
        return res.status(400).json({ error: "An account already exists with this email address." });
      }
    }

    if (mode === "login" && !existingUser) {
      return res.status(200).json({
        message: "If an account exists, a verification code has been sent to your email.",
        email: normalizedEmail,
      });
    }

    if (mode === "reset" && !existingUser) {
      return res.status(200).json({
        message: "If an account exists, a reset code has been sent to your email.",
        email: normalizedEmail,
      });
    }

    const allowed = await canSendOtp(normalizedEmail, mode);
    if (!allowed) {
      return res.status(429).json({ error: "Please wait before requesting another code." });
    }

    const otp = createOtp();
    await storeOtp(normalizedEmail, mode, otp);

    const emailResult = await sendOtpEmail(normalizedEmail, otp, mode, { name: existingUser?.name || name || "there" });

    const baseResponse = { message: mode === "reset" ? "Reset code sent to your email." : "Verification code sent to your email.", email: normalizedEmail, mode };

    if (process.env.NODE_ENV === "development" && emailResult?.previewUrl) {
      baseResponse.previewUrl = emailResult.previewUrl;
    }

    return res.json(baseResponse);
  } catch (error) {
    res.status(500).json({ error: "Failed to send verification code." });
  }
});

router.post("/verify-otp", validate(verifyOtpSchema), async (req, res) => {
  try {
    const { email, otp, mode = "login", name } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const verified = await verifyAndConsumeOtp(normalizedEmail, mode, otp);

    if (!verified) {
      return res.status(401).json({ error: "Invalid or expired verification code." });
    }

    const users = getUsers();
    const user = users.find((entry) => normalizeEmail(entry.email) === normalizedEmail);

    if (!user && mode !== "signup") {
      return res.status(401).json({ error: "Invalid or expired verification code." });
    }

    if (mode === "signup") {
      if (user && user.emailVerified) {
        return res.status(400).json({ error: "This email is already verified." });
      }

      const newUser = user || {
        id: crypto.randomUUID(),
        role: "user",
        createdAt: new Date().toISOString(),
      };

      newUser.name = String(name || newUser.name || "HarStream User").trim();
      newUser.email = normalizedEmail;
      newUser.emailVerified = true;
      newUser.updatedAt = new Date().toISOString();

      if (!user) {
        users.push(newUser);
      }

      saveUsers(users);
      return res.json({
        message: "Email verified successfully.",
        email: normalizedEmail,
        requiresVerification: false,
      });
    }

    if (!user.emailVerified) {
      user.emailVerified = true;
      user.updatedAt = new Date().toISOString();
      saveUsers(users);
    }

    const token = createToken(user);

    // issue refresh token on successful verification/login
    const { token: refreshToken, expiresAt } = await createRefreshToken(user.id, REFRESH_TTL_MS);
    res.cookie(COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(expiresAt),
    });

    res.json({
      message: "Verification successful.",
      token,
      user: buildUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to verify the code." });
  }
});

router.post("/forgot-password", validate(forgotPasswordSchema), async (req, res) => {
  try {
    const { email } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const users = getUsers();
    const user = users.find((entry) => normalizeEmail(entry.email) === normalizedEmail);

    if (!user) {
      return res.status(200).json({
        message: "If an account exists, a reset code has been sent to your email.",
        email: normalizedEmail,
      });
    }

    const allowed = await canSendOtp(normalizedEmail, "reset");
    if (!allowed) {
      return res.status(429).json({ error: "Please wait before requesting another reset code." });
    }

    const otp = createOtp();
    await storeOtp(normalizedEmail, "reset", otp);
    const emailResult = await sendOtpEmail(normalizedEmail, otp, "reset", { name: user.name });

    const resp = {
      message: "If an account exists, a reset code has been sent to your email.",
      email: normalizedEmail,
    };

    if (process.env.NODE_ENV === "development" && emailResult?.previewUrl) {
      resp.previewUrl = emailResult.previewUrl;
    }

    res.json(resp);
  } catch (error) {
    res.status(500).json({ error: "Failed to send reset code." });
  }
});

// Logout - blacklist current token
router.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(400).json({ error: 'No token provided' });

    try {
      const decoded = jwt.decode(token);
      const exp = decoded?.exp ? decoded.exp * 1000 : Date.now() + 1000 * 60 * 60 * 24;
      await addTokenToBlacklist(token, exp);
    } catch (e) {
      await addTokenToBlacklist(token, Date.now() + 1000 * 60 * 60 * 24);
    }

    // revoke refresh token cookie
    const refresh = req.cookies && req.cookies[COOKIE_NAME];
    if (refresh) await revokeRefreshToken(refresh);
    res.clearCookie(COOKIE_NAME);

    return res.json({ message: 'Logged out' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to logout' });
  }
});

router.post("/verify-reset-code", validate(verifyResetCodeSchema), async (req, res) => {
  try {
    const { email, otp } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const verified = await checkOtp(normalizedEmail, "reset", otp);

    if (!verified) {
      return res.status(401).json({ error: "Invalid or expired reset code." });
    }

    res.json({ message: "Reset code verified." });
  } catch (error) {
    res.status(500).json({ error: "Failed to verify reset code." });
  }
});

// Refresh access token endpoint
router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies && req.cookies[COOKIE_NAME];
    if (!refreshToken) return res.status(401).json({ error: 'No refresh token' });

    const userId = await consumeRefreshToken(refreshToken);
    if (!userId) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const users = getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return res.status(401).json({ error: 'User not found' });

    const token = createToken(user);

    const { token: newRefresh, expiresAt } = await createRefreshToken(user.id, REFRESH_TTL_MS);
    res.cookie(COOKIE_NAME, newRefresh, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(expiresAt),
    });

    res.json({ token, user: buildUserPayload(user) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

router.post("/reset-password", validate(resetPasswordSchema), async (req, res) => {
  try {
    const { email, otp, password } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const verified = await verifyAndConsumeOtp(normalizedEmail, "reset", otp);

    if (!verified) {
      return res.status(401).json({ error: "Invalid or expired reset code." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const users = getUsers();
    const user = users.find((entry) => normalizeEmail(entry.email) === normalizedEmail);

    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }

    user.password = passwordHash;
    user.updatedAt = new Date().toISOString();
    if (!saveUsers(users)) {
      return res.status(500).json({ error: "Failed to reset password." });
    }

    res.json({ message: "Password reset successfully. Please log in with your new password." });
  } catch (error) {
    res.status(500).json({ error: "Failed to reset password." });
  }
});

router.get("/me", async (req, res) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Not authenticated." });
  }

  try {
    const revoked = await isTokenBlacklisted(token);
    if (revoked) {
      return res.status(401).json({ error: "Token revoked" });
    }

    const verified = jwt.verify(token, jwtSecret);
    const users = getUsers();
    const user = users.find((entry) => entry.id === verified.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    res.json({ user: buildUserPayload(user) });
  } catch (error) {
    return res.status(401).json({ error: "Token expired or invalid." });
  }
});

export default router;
