import { DeliveryZone } from "../models/deliveryZone.model.js";
import { DeliverySlot } from "../models/deliverySlot.model.js";

const normalizeZonePayload = (input) => {
  const name = String(input.name || "").trim();
  if (!name) throw new Error("Delivery zone name is required");

  const rawPincodes = Array.isArray(input.pincodes)
    ? input.pincodes
    : String(input.pincodes || "").split(/[,\r\n;]+/);
  const pincodes = [...new Set(
    rawPincodes
      .map((pincode) => String(pincode).replace(/\s/g, ""))
      .filter(Boolean),
  )];
  if (pincodes.length === 0) {
    throw new Error("Add at least one six-digit delivery pincode");
  }
  if (pincodes.some((pincode) => !/^\d{6}$/.test(pincode))) {
    throw new Error("Every delivery pincode must contain exactly six digits");
  }

  const parseAmount = (value, label, fallback) => {
    if (value == null || value === "") return fallback;
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(`${label} must be zero or greater`);
    }
    return amount;
  };

  const estimatedMinutes =
    input.estimatedMinutes == null || input.estimatedMinutes === ""
      ? undefined
      : Number(input.estimatedMinutes);
  if (
    estimatedMinutes !== undefined &&
    (!Number.isSafeInteger(estimatedMinutes) || estimatedMinutes < 0)
  ) {
    throw new Error("Estimated delivery time must be a non-negative whole number");
  }

  return {
    name,
    pincodes,
    deliveryCharge: parseAmount(input.deliveryCharge, "Delivery charge", 0),
    minOrderAmount: parseAmount(input.minOrderAmount, "Minimum order amount", 0),
    freeDeliveryAbove: parseAmount(
      input.freeDeliveryAbove,
      "Free delivery threshold",
      undefined,
    ),
    estimatedMinutes,
    isActive:
      input.isActive == null
        ? true
        : input.isActive === true || input.isActive === "true",
  };
};

const findPincodeConflict = async (pincodes, excludingId) => {
  const filter = {
    isActive: true,
    pincodes: { $in: pincodes },
  };
  if (excludingId) filter._id = { $ne: excludingId };
  return DeliveryZone.findOne(filter).select("name pincodes");
};

export const listZones = async (req, res) => {
  try {
    res.json({
      success: true,
      zones: await DeliveryZone.find({ isActive: true }).sort({ name: 1 }),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

export const listManagedZones = async (req, res) => {
  try {
    res.json({
      success: true,
      zones: await DeliveryZone.find().sort({ name: 1 }),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

export const createZone = async (req, res) => {
  try {
    const zoneData = normalizeZonePayload(req.body);
    if (zoneData.isActive) {
      const conflict = await findPincodeConflict(zoneData.pincodes);
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Pincode ${zoneData.pincodes.find((pincode) =>
            conflict.pincodes.includes(pincode),
          )} is already covered by ${conflict.name}`,
        });
      }
    }
    return res
      .status(201)
      .json({ success: true, zone: await DeliveryZone.create(zoneData) });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
};

export const updateZone = async (req, res) => {
  try {
    const zoneData = normalizeZonePayload(req.body);
    const existingZone = await DeliveryZone.findById(req.params.id);
    if (!existingZone) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery zone not found" });
    }
    if (zoneData.isActive) {
      const conflict = await findPincodeConflict(
        zoneData.pincodes,
        existingZone._id,
      );
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Pincode ${zoneData.pincodes.find((pincode) =>
            conflict.pincodes.includes(pincode),
          )} is already covered by ${conflict.name}`,
        });
      }
    }
    Object.assign(existingZone, zoneData);
    await existingZone.save();
    return res.json({ success: true, zone: existingZone });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
};

export const listSlots = async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.date) {
      const d = new Date(req.query.date);
      filter.date = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lt: new Date(d.setHours(23, 59, 59, 999)),
      };
    }
    res.json({
      success: true,
      slots: await DeliverySlot.find(filter).sort({ date: 1, startTime: 1 }),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
export const createSlot = async (req, res) => {
  try {
    res
      .status(201)
      .json({ success: true, slot: await DeliverySlot.create(req.body) });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
