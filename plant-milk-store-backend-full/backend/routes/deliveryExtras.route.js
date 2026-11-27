import express from "express";
import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";
import {
  listZones,
  listManagedZones,
  createZone,
  updateZone,
  listSlots,
  createSlot,
} from "../controllers/deliveryExtras.controllers.js";
const r = express.Router();
r.get("/zones", listZones);
r.get("/slots", listSlots);
r.get(
  "/zones/admin",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  listManagedZones,
);
r.post(
  "/zones",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  createZone,
);
r.put(
  "/zones/:id",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  updateZone,
);
r.post(
  "/slots",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  createSlot,
);
export default r;
