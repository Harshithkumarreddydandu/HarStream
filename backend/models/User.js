import mongoose from "mongoose";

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

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    phoneNumber: { type: String, default: "" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    emailVerified: { type: Boolean, default: false },
    plan: { type: String, default: "Basic" },
    avatar: { type: String, default: "cinema-lion" },
    lastLoginAt: { type: Date },
    pendingEmail: { type: String, default: null },
    currentSessionId: { type: String, default: null },
    subscription: {
      plan: { type: String, default: "Basic" },
      status: { type: String, default: "active" },
      startedAt: { type: Date, default: Date.now },
      expiresAt: { type: Date, default: null },
      autoRenew: { type: Boolean, default: true },
    },
    preferences: {
      type: Object,
      default: () => ({ ...defaultPreferences }),
    },
    sessions: {
      type: Array,
      default: [],
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
export default User;
