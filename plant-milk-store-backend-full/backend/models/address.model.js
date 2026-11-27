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
        message: "Location must contain valid [longitude, latitude] coordinates",
      },
    },
  },
  { _id: false },
);

const addressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    label: { type: String, enum: ["home", "office", "other"], default: "home" },
    fullName: String,
    mobile: String,
    address1: { type: String, required: true },
    address2: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, default: "India" },
    zipcode: { type: String, required: true },
    location: { type: locationSchema, default: undefined },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);
addressSchema.index({ location: "2dsphere" });
export const Address =
  mongoose.models.Address || mongoose.model("Address", addressSchema);
