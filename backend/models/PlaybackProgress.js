import mongoose from "mongoose";

const playbackProgressSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    movieId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    poster_path: { type: String },
    watchedSeconds: { type: Number, required: true, default: 0 },
    totalDuration: { type: Number, required: true, default: 0 },
    progressPercent: { type: Number, required: true, default: 0 },
    completed: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

playbackProgressSchema.index({ userId: 1, movieId: 1 }, { unique: true });

export const PlaybackProgress =
  mongoose.models.PlaybackProgress || mongoose.model("PlaybackProgress", playbackProgressSchema);
export default PlaybackProgress;
