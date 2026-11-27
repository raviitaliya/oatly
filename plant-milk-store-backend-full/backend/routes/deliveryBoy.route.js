// routes/deliveryBoy.routes.js
import express from "express";

import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";
import {
  acceptOrder,
  blockToggleDeliveryBoy,
  createDeliveryBoyProfile,
  deleteDeliveryBoy,
  fetchAllDeliveryBoy,
  getAssignedOrders,
  getDeliveryBoyProfile,
  getEarnings,
  toggleAvailability,
  updateDeliveryBoyProfile,
  updateOrderStatus,
} from "../controllers/delivery.controllers.js";

const router = express.Router();

router.get(
  "/delivery-boys",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  fetchAllDeliveryBoy,
);
router.patch(
  "/:userId/block",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  blockToggleDeliveryBoy,
);
router.delete(
  "/:userId",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  deleteDeliveryBoy,
);

router.use(verifyToken, authorize("delivery_boy"), verifyActiveUser);

router.get("/profile", getDeliveryBoyProfile);
router.post("/create/:userId", createDeliveryBoyProfile);
router.put("/profile", updateDeliveryBoyProfile);
router.get("/orders", getAssignedOrders);
router.post("/accept-order", acceptOrder);
router.post("/update-status", updateOrderStatus);
router.get("/earnings", getEarnings);
router.post("/toggle-availability", toggleAvailability);

export default router;
