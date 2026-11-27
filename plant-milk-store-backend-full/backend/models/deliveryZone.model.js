import mongoose from "mongoose";
const locationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], required: true },
    coordinates: {
      type: [Number],
      default: undefined,
      required: true,
      validate: {
        validator: (coordinates) =>
          coordinates.length === 2 &&
          Number.isFinite(coordinates[0]) &&
          Number.isFinite(coordinates[1]) &&
          coordinates[0] >= -180 &&
          coordinates[0] <= 180 &&
          coordinates[1] >= -90 &&
          coordinates[1] <= 90,
        message: "Center must contain valid [longitude, latitude] coordinates",
      },
    },
  },
  { _id: false },
);

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    pincodes: {
      type: [{ type: String, trim: true }],
      default: [],
      validate: {
        validator: (pincodes) =>
          pincodes.length > 0 &&
          pincodes.every((pincode) => /^\d{6}$/.test(pincode)),
        message: "At least one valid six-digit delivery pincode is required",
      },
    },
    center: { type: locationSchema, default: undefined },
    radiusKm: { type: Number, min: 0 },
    deliveryCharge: { type: Number, min: 0, default: 0 },
    minOrderAmount: { type: Number, min: 0, default: 0 },
    freeDeliveryAbove: { type: Number, min: 0 },
    estimatedMinutes: { type: Number, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
schema.index({ center: "2dsphere" });
schema.index({ pincodes: 1, isActive: 1 });
export const DeliveryZone =
  mongoose.models.DeliveryZone || mongoose.model("DeliveryZone", schema);
