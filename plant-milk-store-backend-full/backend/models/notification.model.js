import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, default: "general" },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
    readAt: Date,
  },
  { timestamps: true },
);
schema.index({ userId: 1, createdAt: -1 });
schema.index({ userId: 1, isRead: 1, createdAt: -1 });
export const Notification =
  mongoose.models.Notification || mongoose.model("Notification", schema);
