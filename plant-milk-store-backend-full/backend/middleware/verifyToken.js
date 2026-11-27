// utils/jwt.js
import Jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

export const verifyToken = (req, res, next) => {
  const token =
    req.cookies.token || req.headers["authorization"]?.split(" ")[1];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - no token provided",
    });
  }

  try {
    const decoded = Jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    req.user = { id: decoded.userId, _id: decoded.userId, role: decoded.role };
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - invalid token",
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden - insufficient permissions",
      });
    }
    next();
  };
};

export const verifyActiveUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("role isBlocked");
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Account is no longer available" });
    }
    if (user.isBlocked) {
      return res
        .status(403)
        .json({ success: false, message: "Your account is blocked" });
    }
    if (user.role !== req.user.role) {
      return res
        .status(403)
        .json({ success: false, message: "Account permissions have changed" });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
