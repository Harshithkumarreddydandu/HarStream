import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    sender: { type: String, enum: ["user", "ai"], required: true },
    text: { type: String, required: true },
    recommendations: [{ type: Object }],
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, default: "New conversation" },
    messages: [messageSchema],
  },
  { timestamps: true }
);

export const AIConversation =
  mongoose.models.AIConversation || mongoose.model("AIConversation", aiConversationSchema);
export default AIConversation;
