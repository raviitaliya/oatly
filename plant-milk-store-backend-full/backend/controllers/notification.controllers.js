import mongoose from "mongoose";
import { Notification } from "../models/notification.model.js";
import { User } from "../models/user.model.js";

export const listNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.userId })
        .sort({ createdAt: -1 })
        .limit(100),
      Notification.countDocuments({ userId: req.userId, isRead: false }),
    ]);
    res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const markNotificationRead = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid notification ID" });
  }

  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true },
    );
    if (!notification) {
      return res
        .status(404)
        .json({ success: false, message: "Notification not found" });
    }
    res.json({ success: true, notification });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } },
    );
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const registerDeviceToken = async (req, res) => {
  const token = typeof req.body.token === "string" ? req.body.token.trim() : "";
  if (!token || token.length > 4096) {
    return res.status(400).json({ success: false, message: "Valid token required" });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $addToSet: { fcmTokens: token } },
      { new: false },
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, message: "Device token registered" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
