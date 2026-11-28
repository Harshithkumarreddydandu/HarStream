import mongoose from "mongoose";

const watchlistItemSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    movieId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    poster_path: { type: String },
    type: { type: String, default: "custom" },
    addedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

watchlistItemSchema.index({ userId: 1, movieId: 1 }, { unique: true });

export const WatchlistItem =
  mongoose.models.WatchlistItem || mongoose.model("WatchlistItem", watchlistItemSchema);
export default WatchlistItem;
