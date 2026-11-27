import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    images: [String],
    isApproved: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
schema.index({ productId: 1, isApproved: 1, isPublished: 1, createdAt: -1 });
schema.index({ productId: 1, userId: 1, orderId: 1 }, { unique: true });
export const Review =
  mongoose.models.Review || mongoose.model("Review", schema);
