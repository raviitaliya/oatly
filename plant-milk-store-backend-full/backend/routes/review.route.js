import express from "express";
import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";
import {
  listReviews,
  listMyReviews,
  listAdminReviews,
  createReview,
  moderateReview,
} from "../controllers/review.controllers.js";
const r = express.Router();
r.get("/product/:productId", listReviews);
r.get(
  "/my",
  verifyToken,
  authorize("user"),
  verifyActiveUser,
  listMyReviews,
);
r.get(
  "/admin",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  listAdminReviews,
);
r.post(
  "/",
  verifyToken,
  authorize("user"),
  verifyActiveUser,
  createReview,
);
r.patch(
  "/:id",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  moderateReview,
);
export default r;
