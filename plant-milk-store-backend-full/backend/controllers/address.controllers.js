import { Address } from "../models/address.model.js";

const normalizeAddress = (input) => {
  const address = { ...input };
  delete address.location;

  if (input.location == null) return address;

  const { type, coordinates } = input.location;
  if (
    (type != null && type !== "Point") ||
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    coordinates.some((coordinate) => !Number.isFinite(coordinate)) ||
    coordinates[0] < -180 ||
    coordinates[0] > 180 ||
    coordinates[1] < -90 ||
    coordinates[1] > 90
  ) {
    throw new Error("Location must contain valid [longitude, latitude] coordinates");
  }

  address.location = { type: "Point", coordinates };
  return address;
};

export const listAddresses = async (req, res) => {
  try {
    res.json({
      success: true,
      addresses: await Address.find({ userId: req.userId }).sort({
        isDefault: -1,
        createdAt: -1,
      }),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
export const createAddress = async (req, res) => {
  try {
    const addressData = normalizeAddress(req.body);
    if (addressData.isDefault)
      await Address.updateMany(
        { userId: req.userId },
        { $set: { isDefault: false } },
      );
    const address = await Address.create({
      ...addressData,
      userId: req.userId,
    });
    res.status(201).json({ success: true, address });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const updateAddress = async (req, res) => {
  try {
    const addressData = normalizeAddress(req.body);
    if (addressData.isDefault)
      await Address.updateMany(
        { userId: req.userId },
        { $set: { isDefault: false } },
      );
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      addressData,
      { new: true, runValidators: true },
    );
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    res.json({ success: true, address });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    res.json({ success: true, message: "Address deleted" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
