// routes/order.routes.js
import express from "express";
import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";
import {
  assignOrder,
  autoAssignOrder,
  cancelOrder,
  createOrder,
  getAllOrders,
  getOrderDetails,
  getUserOrders,
  submitFeedback,
  updateOrderStatus,
  verifyPayment,
} from "../controllers/order.controllers.js";

const router = express.Router();

// User routes
router.post("/create", verifyToken, authorize("user"), createOrder);
router.post("/verify-payment", verifyToken, authorize("user"), verifyPayment);
router.get("/my-orders", verifyToken, authorize("user"), getUserOrders);
router.post("/cancel", verifyToken, authorize("user"), cancelOrder);
router.post("/feedback", verifyToken, authorize("user"), submitFeedback);
router.get(
  "/:orderId",
  verifyToken,
  authorize("user", "admin"),
  getOrderDetails
);

// Admin routes
router.post(
  "/:orderId/assign-delivery-boy",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  assignOrder,
);
router.post(
  "/auto-assign",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  autoAssignOrder,
);
router.get(
  "/",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  getAllOrders,
);
router.patch(
  "/:orderId/status",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  updateOrderStatus,
);

export default router;
