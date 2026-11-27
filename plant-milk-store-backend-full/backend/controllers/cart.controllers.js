import { Cart } from "../models/cart.model.js";
import { Product } from "../models/addProduct.model.js";
import { ProductVariant } from "../models/productVariant.model.js";

const getStock = async (item) =>
  item.variantId
    ? ProductVariant.findById(item.variantId)
    : Product.findById(item.productId);
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.userId })
      .populate("items.productId")
      .populate("items.variantId");
    res.json({
      success: true,
      cart: cart || { userId: req.userId, items: [] },
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
export const syncCart = async (req, res) => {
  try {
    if (!Array.isArray(req.body.items)) {
      return res
        .status(400)
        .json({ success: false, message: "Cart items must be an array" });
    }

    const mergedItems = new Map();
    for (const item of req.body.items) {
      const productId = String(item.productId || "");
      const variantId = item.variantId ? String(item.variantId) : "";
      const quantity = Number(item.quantity);
      if (!productId || !Number.isSafeInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Each cart item needs a product and positive integer quantity",
        });
      }

      const key = `${productId}:${variantId}`;
      const previous = mergedItems.get(key);
      mergedItems.set(key, {
        productId,
        variantId,
        quantity: quantity + Number(previous?.quantity || 0),
      });
    }

    const items = [];
    for (const item of mergedItems.values()) {
      const stockItem = item.variantId
        ? await ProductVariant.findOne({
            _id: item.variantId,
            productId: item.productId,
          })
        : await Product.findById(item.productId);
      if (!stockItem || stockItem.isActive === false) {
        return res
          .status(404)
          .json({ success: false, message: "A cart product is unavailable" });
      }
      if (item.quantity > Number(stockItem.stock || 0)) {
        return res.status(400).json({
          success: false,
          message: `Only ${Number(stockItem.stock || 0)} items available`,
        });
      }
      items.push({
        productId: item.productId,
        ...(item.variantId ? { variantId: item.variantId } : {}),
        quantity: item.quantity,
      });
    }

    const cart = await Cart.findOneAndUpdate(
      { userId: req.userId },
      { $set: { items } },
      { new: true, upsert: true, runValidators: true },
    ).populate("items.productId items.variantId");

    res.json({ success: true, cart });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const addToCart = async (req, res) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    const requestedQuantity = Number(quantity);
    if (
      !productId ||
      !Number.isSafeInteger(requestedQuantity) ||
      requestedQuantity < 1
    )
      return res
        .status(400)
        .json({
          success: false,
          message: "productId and valid quantity are required",
        });
    const stockDoc = await getStock({ productId, variantId });
    if (!stockDoc || stockDoc.isActive === false)
      return res
        .status(404)
        .json({ success: false, message: "Product/variant not found" });
    const stock = Number(stockDoc.stock || 0);
    let cart = await Cart.findOne({ userId: req.userId });
    if (!cart) cart = await Cart.create({ userId: req.userId, items: [] });
    const existing = cart.items.find(
      (i) =>
        String(i.productId) === String(productId) &&
        String(i.variantId || "") === String(variantId || ""),
    );
    const next = (existing?.quantity || 0) + requestedQuantity;
    if (next > stock)
      return res
        .status(400)
        .json({ success: false, message: `Only ${stock} items available` });
    if (existing) existing.quantity = next;
    else cart.items.push({ productId, variantId, quantity: requestedQuantity });
    await cart.save();
    await cart.populate("items.productId items.variantId");
    res.json({ success: true, cart });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const updateCartItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.userId });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });
    const item = cart.items.id(req.params.itemId);
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Cart item not found" });
    const quantity = Number(req.body.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a non-negative whole number",
      });
    }
    if (quantity === 0) {
      item.deleteOne();
      await cart.save();
      await cart.populate("items.productId items.variantId");
      return res.json({ success: true, cart });
    }
    const stockDoc = await getStock(item);
    if (!stockDoc || stockDoc.isActive === false) {
      return res
        .status(404)
        .json({ success: false, message: "Product/variant not found" });
    }
    if (quantity > Number(stockDoc.stock || 0))
      return res
        .status(400)
        .json({ success: false, message: "Insufficient stock" });
    item.quantity = quantity;
    await cart.save();
    await cart.populate("items.productId items.variantId");
    res.json({ success: true, cart });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const removeCartItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.userId });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });
    cart.items.pull({ _id: req.params.itemId });
    await cart.save();
    await cart.populate("items.productId items.variantId");
    res.json({ success: true, cart });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
export const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate(
      { userId: req.userId },
      { $set: { items: [] } },
    );
    res.json({ success: true, message: "Cart cleared" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
export const cartSummary = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.userId });
    let subtotal = 0;
    const items = [];
    for (const i of cart?.items || []) {
      const p = await getStock(i);
      if (!p) continue;
      const price = Number(p.sellingPrice ?? p.price ?? 0);
      subtotal += price * i.quantity;
      items.push({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
        price,
        total: price * i.quantity,
        stock: p.stock,
      });
    }
    res.json({ success: true, subtotal, items });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};
