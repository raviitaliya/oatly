import express from "express";
import {
  createOrder,
  paymentVerification,
} from "../controllers/payment.controllers.js";
import { getRazorpayCredentials } from "../config/razorpay.config.js";

const router = express.Router();

router.post("/create-order", createOrder);

router.post("/payment-verification", paymentVerification);

router.get("/getkey", (req, res) => {
  try {
    const { key_id } = getRazorpayCredentials();
    res.status(200).json({ key: key_id });
  } catch (error) {
    res
      .status(error.status || 500)
      .json({ success: false, message: error.message });
  }
});

export default router;
