import express from "express";
import {
  signup,
  verifyEmail,
  login,
  logout,
  forgotPassword,
  resetPassword,
  checkAuth,
  upadatePassword,
  fetchAllUser,
  deleteUser,
  blockToggleUser,
  updateProfile,
} from "../controllers/auth.controllers.js";
import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";

const router = express.Router();

router.get("/check-auth", verifyToken, checkAuth);

router.get(
  "/users",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  fetchAllUser,
);

router.delete(
  "/users/:userId",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  deleteUser,
);

router.patch(
  "/users/:userId/block",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  blockToggleUser,
);

router.post("/signup", signup);

router.post("/login", login);

router.post("/verify-email", verifyEmail);

router.post("/logout", logout);

router.put("/profile", verifyToken, authorize("user"), updateProfile);

router.post("/forgot-password", forgotPassword);

router.post("/set-newPassword/:token", resetPassword);

router.post(
  "/update-password/",
  verifyToken,
  authorize("user"),
  upadatePassword,
);

export default router;
