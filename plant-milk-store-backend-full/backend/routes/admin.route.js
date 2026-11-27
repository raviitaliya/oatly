import { upload } from "../middleware/multer.js";
import express from "express";
import {
  AddProudct,
  getAllProducts,
  OatDrink,
  ChilledOatDrinks,
  Cooking,
  getOneProduct,
  Spread,
  Oatgurt,
  IceCream,
  SoftServe,
  randomProducts,
  getAnalytics,
  manageInventory,
  getFeedback,
  generateReport,
  deleteProduct,
} from "../controllers/admin.controllers.js";
import {
  authorize,
  verifyActiveUser,
  verifyToken,
} from "../middleware/verifyToken.js";

import {
  getDashboardStats,
  getRealtimeStats,
  getInventoryAnalytics
} from '../controllers/admin.controllers.js';

const router = express.Router();

router.route("/addProduct").post(
  verifyToken,
  authorize("admin"),
verifyActiveUser,
  upload.fields([
    {
      name: "image",
      maxCount: 1,
    },
    {
      name: "gallery",
      maxCount: 10,
    },
  ]),
  AddProudct
);

router.get("/getAllProduct", getAllProducts);

router.delete(
  "/products/:productId",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  deleteProduct,
);

router.get("/oatDrink", OatDrink);
router.get("/oatdrink", OatDrink);
router.get("/chilledoatdrinks", ChilledOatDrinks);
router.get("/cooking", Cooking);
router.get("/spread", Spread);
router.get("/oatgurt", Oatgurt);
router.get("/ice-cream", IceCream);
router.get("/soft-serve", SoftServe);
router.get("/random-products", randomProducts);

router.get(
  "/analytics",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  getAnalytics,
);
router.post(
  "/inventory",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  manageInventory,
);
router.get(
  "/feedback",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  getFeedback,
);
router.get(
  "/report",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  generateReport,
);

router.get("/:id", getOneProduct);


router.get(
  "/dashboard/stats",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  getDashboardStats,
);
router.get(
  "/dashboard/realtime",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  getRealtimeStats,
);
router.get(
  "/dashboard/inventory",
  verifyToken,
  authorize("admin"),
  verifyActiveUser,
  getInventoryAnalytics,
);

export default router;
