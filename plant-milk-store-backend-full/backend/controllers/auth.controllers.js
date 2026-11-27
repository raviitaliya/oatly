import { User } from "../models/user.model.js";
import bcryptjs from "bcryptjs";
import { generateTokenAndSetCookie } from "../utils/generateTokenAndSetCookie.js";
import {
  sendVerificationEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendResetSuccessfullEmail,
} from "../email/email.js";
import Crypto from "crypto";
import { createNotification } from "../utils/createNotification.js";

const serializeUser = (user) => {
  const data = user.toObject();
  [
    "password",
    "verificationToken",
    "verificationTokenExpiresAt",
    "resetPasswordToken",
    "resetPasswordExpires",
    "fcmTokens",
    "__v",
  ].forEach((field) => delete data[field]);
  return data;
};

export const signup = async (req, res) => {
  const {
    name,
    username,
    email,
    mobile,
    password,
    confpassword,
    address1,
    address2,
    city,
    state,
    country,
    zipcode,
    primaryMobile,
  } = req.body;

  try {
    if (
      !name ||
      !username ||
      !email ||
      !mobile ||
      !password ||
      !confpassword ||
      !address1 ||
      !address2 ||
      !country ||
      !city ||
      !state ||
      !password ||
      !zipcode ||
      !primaryMobile
    ) {
      throw new Error("All fields are required");
    }

    if (password !== confpassword) {
      return res
        .status(404)
        .json({ success: false, message: "Password does not Match!!" });
    }

    const userAlreadyExists = await User.findOne({ email });

    // console.log("userAlreadyExists", userAlreadyExists);

    if (userAlreadyExists) {
      return res
        .status(404)
        .json({ success: false, message: "User already exists" });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    const verificationToken = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    const user = new User({
      name,
      username,
      email,
      mobile,
      password: hashedPassword,
      address1,
      address2,
      city,
      state,
      zipcode,
      country,
      primaryMobile,
      verificationToken,
      verificationTokenExpiresAt: Date.now() + 24 * 60 * 60 * 1000,
      role: "user",
    });

    await user.save();

    await sendVerificationEmail(user.email, verificationToken);

    res.status(200).json({
      success: true,
      message: "User created successfully",
      user: serializeUser(user),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyEmail = async (req, res) => {
  const { code, email } = req.body;
  try {
    const user = await User.findOne({
      email,
      verificationToken: code,
      verificationTokenExpiresAt: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code",
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiresAt = undefined;
    await user.save();

    await sendWelcomeEmail(user.email, user.name);
    res.status(200).json({
      success: true,
      message: "Email is sent Successfully",
      user: serializeUser(user),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, username, password } = req.body;

  try {
    const user = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid credentials" });
    }

    const isPasswordValid = await bcryptjs.compare(password, user.password);

    if (!isPasswordValid) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid credentials" });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before signing in",
      });
    }
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked",
      });
    }

    generateTokenAndSetCookie(res, user._id, user.role);

    user.lastLogin = new Date();
    await user.save();

    res.status(200).json({
      success: true,
      message: "Logged in Successfully",
      user: serializeUser(user),
    });
  } catch (error) {
    console.log("Error in login:", error);
    res.status(500).json({
      success: false,
      message: "Unable to sign in right now",
    });
  }
};

export const logout = async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Strict",
    path: "/",
  });
  res.status(200).json({ success: true, message: "Logged out successfully" });
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User is not exists",
      });
    }

    const resetToken = Crypto.randomBytes(20).toString("hex");
    const resetTokenExpireAt = Date.now() + 1 * 60 * 60 * 1000;

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = resetTokenExpireAt;

    await user.save();

    await sendPasswordResetEmail(
      user.email,
      `${process.env.CLIENT_URL}/set-newPassword/${resetToken}`
    );

    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email",
    });
  } catch (error) {
    console.log("Error is forgotPassword", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    console.log(token);
    console.log(password);

    const user = await User.findOne({
      resetPasswordToken: token,
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);

    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    await sendResetSuccessfullEmail(user.email, user.name);

    // console.log(user.password);

    res.status(200).json({
      success: true,
      message: "Password reset Successfully",
    });
  } catch (error) {
    console.log("Error is reset-Password", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

export const upadatePassword = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User is not exists",
      });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    user.password = hashedPassword;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email",
    });
  } catch (error) {
    console.log("Error is forgotPassword", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

export const checkAuth = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (!user.isVerified || user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: user.isBlocked
          ? "Your account is blocked"
          : "Please verify your email before signing in",
      });
    }

    res.status(200).json({
      success: true,
      message: "User authenticated successfully",
      user: serializeUser(user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "mobile",
      "address1",
      "address2",
      "city",
      "state",
      "country",
      "zipcode",
      "primaryMobile",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No profile fields supplied" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    void createNotification({
      io: req.io,
      userId: req.userId,
      title: "Profile updated",
      message: "Your account profile was updated successfully.",
      type: "account",
    });
    res.json({ success: true, user: serializeUser(user) });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
export const fetchAllUser = async (req, res) => {
  try {
    const users = await User.find({ role: "user" }).select(
      "name email role isBlocked"
    );
    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findOneAndDelete({ _id: userId, role: "user" });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    res
      .status(200)
      .json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Block/Unblock a user
export const blockToggleUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findOne({ _id: userId, role: "user" });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    user.isBlocked = !user.isBlocked;
    await user.save();
    res.status(200).json({
      success: true,
      message: `User ${user.isBlocked ? "blocked" : "unblocked"} successfully`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
