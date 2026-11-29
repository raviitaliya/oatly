import dotenv from "dotenv";
dotenv.config({ path: "./.env" });
import Razorpay from "razorpay";

export const getRazorpayCredentials = () => {
  const key_id = process.env.RAZORPAY_API_KEY || process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_API_SECRET;
  if (!key_id || !key_secret) {
    const error = new Error(
      "Razorpay is not configured. Set RAZORPAY_API_KEY and RAZORPAY_API_SECRET.",
    );
    error.status = 503;
    throw error;
  }
  return { key_id, key_secret };
};

export const getRazorpayClient = () =>
  new Razorpay(getRazorpayCredentials());
