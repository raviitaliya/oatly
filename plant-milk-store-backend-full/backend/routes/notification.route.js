import express from "express";
import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  registerDeviceToken,
} from "../controllers/notification.controllers.js";
const r = express.Router();
r.use(
  verifyToken,
  authorize("user", "delivery_boy", "admin"),
  verifyActiveUser,
);
r.get("/", listNotifications);
r.patch("/read-all", markAllNotificationsRead);
r.patch("/:id/read", markNotificationRead);
r.post("/device-token", registerDeviceToken);
export default r;
