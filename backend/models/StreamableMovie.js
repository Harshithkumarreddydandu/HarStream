import mongoose from "mongoose";

const streamableMovieSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, index: true },
    overview: { type: String, required: true },
    releaseYear: { type: String },
    genres: [{ type: String }],
    cast: [{ type: String }],
    poster_path: { type: String },
    backdrop_path: { type: String },
    videoUrl: { type: String, default: "" },
    status: { type: String, enum: ["queued", "transcoding", "ready", "failed"], default: "queued", index: true },
    transcodeProgress: { type: Number, default: 0 },
    error: { type: String, default: null },
    externalMovieId: { type: String, index: true },
  },
  { timestamps: true }
);

export const StreamableMovie =
  mongoose.models.StreamableMovie || mongoose.model("StreamableMovie", streamableMovieSchema);
export default StreamableMovie;
