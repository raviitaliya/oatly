import mongoose from "mongoose";
import { Review } from "../models/review.model.js";
import { Product } from "../models/addProduct.model.js";
import { Order } from "../models/order.model.js";

const updateProductReviewStats = async (productId) => {
  const [stats] = await Review.aggregate([
    {
      $match: {
        productId: new mongoose.Types.ObjectId(productId.toString()),
        isApproved: true,
        isPublished: true,
      },
    },
    {
      $group: {
        _id: null,
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  await Product.findByIdAndUpdate(productId, {
    $set: {
      ratingAverage: stats ? Math.round(stats.average * 100) / 100 : 0,
      reviewCount: stats?.count || 0,
    },
  });
};

export const listReviews = async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ success: false, message: "Invalid product ID" });
  }

  try {
    const reviews = await Review.find({
      productId,
      isPublished: true,
      isApproved: true,
    })
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.userId })
      .select("productId orderId isApproved isPublished")
      .sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listAdminReviews = async (_req, res) => {
  try {
    const reviews = await Review.find()
      .populate("userId", "name email")
      .populate("productId", "productname")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createReview = async (req, res) => {
  const { productId, orderId, rating, title, comment } = req.body;

  if (
    !mongoose.isValidObjectId(productId) ||
    !mongoose.isValidObjectId(orderId)
  ) {
    return res.status(400).json({
      success: false,
      message: "A valid product and order are required",
    });
  }

  const numericRating = Number(rating);
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  const trimmedComment = typeof comment === "string" ? comment.trim() : "";
  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5 ||
    trimmedTitle.length > 100 ||
    trimmedComment.length < 2 ||
    trimmedComment.length > 2000
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a 1-5 star rating and a review between 2 and 2000 characters",
    });
  }

  try {
    const order = await Order.findOne({
      _id: orderId,
      userId: req.userId,
      status: "Delivered",
      "items.productId": productId,
    });
    if (!order) {
      return res.status(400).json({
        success: false,
        message: "You can review a product from a delivered order only",
      });
    }

    const existingReview = await Review.exists({
      productId,
      orderId,
      userId: req.userId,
    });
    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product for that order",
      });
    }

    const review = await Review.create({
      productId,
      orderId,
      userId: req.userId,
      rating: numericRating,
      title: trimmedTitle,
      comment: trimmedComment,
      isApproved: false,
    });
    res.status(201).json({ success: true, review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product for that order",
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

export const moderateReview = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid review ID" });
  }

  const hasApproval = typeof req.body.isApproved === "boolean";
  const hasPublishState = typeof req.body.isPublished === "boolean";
  if (!hasApproval && !hasPublishState) {
    return res.status(400).json({
      success: false,
      message: "Set isApproved or isPublished to a boolean value",
    });
  }

  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res
        .status(404)
        .json({ success: false, message: "Review not found" });
    }

    if (hasApproval) review.isApproved = req.body.isApproved;
    if (hasPublishState) review.isPublished = req.body.isPublished;
    await review.save();
    await updateProductReviewStats(review.productId);
    res.json({ success: true, review });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};
