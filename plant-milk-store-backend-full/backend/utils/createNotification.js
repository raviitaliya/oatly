import { Notification } from "../models/notification.model.js";

export const createNotification = async ({
  io,
  userId,
  title,
  message,
  type = "general",
  data = {},
}) => {
  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      data,
    });
    io?.to(`user:${userId}`).emit("notification", notification);
  } catch (error) {
    console.error(`Failed to create notification for user ${userId}:`, error);
  }
};
