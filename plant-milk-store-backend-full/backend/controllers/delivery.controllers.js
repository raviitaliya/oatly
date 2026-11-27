import { DeliveryBoy } from "../models/deliveryProfile.model.js";
import { Order } from "../models/order.model.js";
import { User } from "../models/user.model.js";
import { createNotification } from "../utils/createNotification.js";

// Get Delivery Boy Profile
export const getDeliveryBoyProfile = async (req, res) => {
  const userId = req.userId;

  try {
    const deliveryBoy = await DeliveryBoy.findOne({
      userId,
      status: "active",
    }).populate(
      "userId",
      "email username"
    );
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy profile not found" });
    }

    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully",
      profile: {
        fullName: deliveryBoy.fullName,
        mobile: deliveryBoy.mobile,
        vehicleDetails: deliveryBoy.vehicleDetails,
        isAvailable: deliveryBoy.isAvailable,
        location: deliveryBoy.location,
        totalDeliveries: deliveryBoy.totalDeliveries,
        earnings: deliveryBoy.earnings,
        status: deliveryBoy.status,
        email: deliveryBoy.userId.email,
        username: deliveryBoy.userId.username,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create Delivert Boy Profile
export const createDeliveryBoyProfile = async (req, res) => {
  const { fullName, mobile, vehicleDetails, latitude, longitude } = req.body;
  const { userId } = req.params;

  try {
    if (userId !== req.userId) {
      return res
        .status(403)
        .json({ success: false, message: "You can only create your own profile" });
    }

    const user = await User.findById(userId);
    // Check if the user is a delivery boy
    if (!user || user.role !== "delivery_boy") {
      return res
        .status(400)
        .json({ success: false, message: "Invalid user or role" });
    }

    const existingProfile = await DeliveryBoy.findOne({ userId });
    if (existingProfile) {
      return res.status(400).json({
        success: false,
        message: "Delivery boy profile already exists",
      });
    }

    const deliveryBoyData = {
      userId,
      fullName,
      mobile,
      vehicleDetails,
    };

    // Only add location if coordinates are provided
    if (latitude !== undefined && longitude !== undefined) {
      deliveryBoyData.location = {
        type: "Point",
        coordinates: [longitude, latitude], // GeoJSON order: [longitude, latitude]
      };
    }

    const deliveryBoy = new DeliveryBoy(deliveryBoyData);
    await deliveryBoy.save();

    res.status(201).json({
      success: true,
      message: "Delivery boy profile created successfully",
      profile: deliveryBoy,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Delivery Boy Profile
export const updateDeliveryBoyProfile = async (req, res) => {
  const userId = req.userId;
  const { fullName, mobile, vehicleDetails, location } = req.body;

  try {
    if (typeof req.body.isAvailable !== "undefined") {
      return res.status(400).json({
        success: false,
        message: "Use the availability action to change your availability",
      });
    }

    const deliveryBoy = await DeliveryBoy.findOne({
      userId,
      status: "active",
    });
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy profile not found" });
    }

    if (fullName) deliveryBoy.fullName = fullName;
    if (mobile) deliveryBoy.mobile = mobile;
    if (vehicleDetails) deliveryBoy.vehicleDetails = vehicleDetails;
    if (location !== undefined) {
      if (
        !Array.isArray(location) ||
        location.length !== 2 ||
        !location.every((coordinate) => Number.isFinite(Number(coordinate))) ||
        Number(location[0]) < -180 ||
        Number(location[0]) > 180 ||
        Number(location[1]) < -90 ||
        Number(location[1]) > 90
      ) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid delivery coordinates" });
      }
      deliveryBoy.location = {
        type: "Point",
        coordinates: location.map(Number),
      };
    }

    await deliveryBoy.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: deliveryBoy,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Assigned Orders
export const getAssignedOrders = async (req, res) => {
  try {
    const deliveryBoy = await DeliveryBoy.findOne({
      userId: req.userId,
      status: "active",
    });
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy profile not found" });
    }

    const orders = await Order.find({
      $or: [
        {
          status: "Pending",
          paymentStatus: "Paid",
          deliveryBoyId: null,
        },
        {
          deliveryBoyId: deliveryBoy._id,
          status: {
            $in: ["Assigned", "Out for Delivery", "Delivered"],
          },
        },
      ],
    })
      .sort({ createdAt: -1 })
      .populate("userId", "name mobile");

    res.status(200).json({
      success: true,
      orders: orders.map((order) => ({
        orderId: order._id,
        items: order.items,
        totalAmount: order.totalAmount,
        deliveryAddress: order.deliveryAddress,
        status: order.status,
        createdAt: order.createdAt,
        deliveredAt: order.deliveredAt,
        deliverySlot: order.deliverySlot,
        customerName:
          order.userId?.name || order.deliveryAddress.fullName || "Customer",
        customerMobile:
          order.userId?.mobile || order.deliveryAddress.mobile || "",
      })),
    });
  } catch (error) {
    console.error("Error fetching delivery orders:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Accept an Order
export const acceptOrder = async (req, res) => {
  const { orderId } = req.body;
  let reservedDeliveryBoyId;

  try {
    const deliveryBoy = await DeliveryBoy.findOneAndUpdate(
      {
        userId: req.userId,
        status: "active",
        isAvailable: true,
      },
      { $set: { isAvailable: false } },
      { new: true },
    );
    if (!deliveryBoy) {
      return res.status(409).json({
        success: false,
        message: "No available delivery profile found",
      });
    }
    reservedDeliveryBoyId = deliveryBoy._id;

    const assignedAt = new Date();
    const order = await Order.findOneAndUpdate(
      {
        _id: orderId,
        status: "Pending",
        paymentStatus: "Paid",
        deliveryBoyId: null,
      },
      {
        $set: {
          deliveryBoyId: deliveryBoy._id,
          status: "Assigned",
          assignedAt,
        },
        $push: {
          statusHistory: {
            status: "Assigned",
            changedBy: req.userId,
            changedAt: assignedAt,
          },
        },
      },
      { new: true },
    );
    if (!order) {
      await DeliveryBoy.updateOne(
        { _id: deliveryBoy._id, status: "active", isAvailable: false },
        { $set: { isAvailable: true } },
      );
      reservedDeliveryBoyId = null;
      return res.status(409).json({
        success: false,
        message: "Order is no longer available to accept",
      });
    }

    reservedDeliveryBoyId = null;
    void Promise.all([
      createNotification({
        io: req.io,
        userId: order.userId,
        title: "Delivery partner assigned",
        message: "A delivery partner has accepted your order.",
        type: "order",
        data: { orderId: String(order._id), status: order.status },
      }),
      createNotification({
        io: req.io,
        userId: req.userId,
        title: "Delivery accepted",
        message: `You accepted order ${order._id}.`,
        type: "delivery",
        data: { orderId: String(order._id), status: order.status },
      }),
    ]);
    res.status(200).json({ success: true, message: "Order accepted", order });
  } catch (error) {
    console.error("Error accepting order:", error);
    if (reservedDeliveryBoyId) {
      try {
        await DeliveryBoy.updateOne(
          {
            _id: reservedDeliveryBoyId,
            status: "active",
            isAvailable: false,
          },
          { $set: { isAvailable: true } },
        );
      } catch (availabilityError) {
        console.error(
          "Failed to restore delivery availability:",
          availabilityError,
        );
      }
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Order Status and Location
export const updateOrderStatus = async (req, res) => {
  const { orderId, status, coordinates } = req.body;

  try {
    const deliveryBoy = await DeliveryBoy.findOne({
      userId: req.userId,
      status: "active",
    });
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy profile not found" });
    }

    const order = await Order.findOne({
      _id: orderId,
      deliveryBoyId: deliveryBoy._id,
    });
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Assigned order not found" });
    }

    const validUpdate =
      (order.status === "Assigned" && status === "Out for Delivery") ||
      (order.status === "Out for Delivery" &&
        ["Out for Delivery", "Delivered"].includes(status));
    if (!validUpdate) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid order status transition" });
    }
    if (
      coordinates &&
      (!Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        coordinates.some((coordinate) => !Number.isFinite(Number(coordinate))))
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid delivery coordinates" });
    }

    const statusChanged = order.status !== status;
    order.status = status;
    if (coordinates) {
      order.location = { type: "Point", coordinates };
    }
    if (statusChanged) {
      const changedAt = new Date();
      order.statusHistory.push({
        status,
        changedBy: req.userId,
        changedAt,
      });
      if (status === "Delivered") order.deliveredAt = changedAt;
    }
    await order.save();

    if (status === "Delivered" && statusChanged) {
      deliveryBoy.isAvailable = true;
      deliveryBoy.totalDeliveries += 1;
      await deliveryBoy.save();
    }

    if (statusChanged) {
      void createNotification({
        io: req.io,
        userId: order.userId,
        title: status === "Delivered" ? "Order delivered" : "Order on its way",
        message:
          status === "Delivered"
            ? `Your order ${order._id} has been delivered.`
            : `Your order ${order._id} is now out for delivery.`,
        type: "order",
        data: { orderId: String(order._id), status },
      });
    }

    res.status(200).json({
      success: true,
      message: "Order status updated",
      order: {
        orderId: order._id,
        status: order.status,
        coordinates: order.location?.coordinates,
      },
    });
  } catch (error) {
    console.error("Error updating delivery status:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Earnings
export const getEarnings = async (req, res) => {
  const userId = req.userId;
  console.log(userId);

  try {
    const deliveryBoy = await DeliveryBoy.findOne({
      userId,
      status: "active",
    });
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy not found" });
    }

    res.status(200).json({
      success: true,
      data: {
        totalEarnings: deliveryBoy.earnings,
        totalDeliveries: deliveryBoy.totalDeliveries,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Toggle Availability
export const toggleAvailability = async (req, res) => {
  const userId = req.userId;
  
  try {
    const deliveryBoy = await DeliveryBoy.findOne({
      userId,
      status: "active",
    });
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy profile not found" });
    }

    if (!deliveryBoy.isAvailable) {
      const activeOrder = await Order.exists({
        deliveryBoyId: deliveryBoy._id,
        status: { $in: ["Assigned", "Out for Delivery"] },
      });
      if (activeOrder) {
        return res.status(409).json({
          success: false,
          message: "Complete your active delivery before becoming available",
        });
      }
    }

    deliveryBoy.isAvailable = !deliveryBoy.isAvailable;
    await deliveryBoy.save();

    res.status(200).json({
      success: true,
      message: `Availability set to ${
        deliveryBoy.isAvailable ? "online" : "offline"
      }`,
      isAvailable: deliveryBoy.isAvailable,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// fetch All Delivery Boys
export const fetchAllDeliveryBoy = async (req, res) => {
  try {
    const deliveryBoys = await DeliveryBoy.find({
      status: { $ne: "inactive" },
    }).populate("userId", "name email isBlocked");
    res.status(200).json({ success: true, deliveryBoys });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const blockToggleDeliveryBoy = async (req, res) => {
  try {
    const { userId } = req.params;
    const deliveryBoy = await DeliveryBoy.findOne({ userId }).populate(
      "userId"
    );
    if (!deliveryBoy || !deliveryBoy.userId) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy not found" });
    }
    const user = deliveryBoy.userId;
    if (!user.isBlocked) {
      const activeOrder = await Order.exists({
        deliveryBoyId: deliveryBoy._id,
        status: { $in: ["Assigned", "Out for Delivery"] },
      });
      if (activeOrder) {
        return res.status(409).json({
          success: false,
          message: "Reassign active orders before blocking this delivery boy",
        });
      }

      deliveryBoy.isAvailable = false;
      await deliveryBoy.save();
    }
    user.isBlocked = !user.isBlocked; // Toggle block status
    await user.save();
    res.status(200).json({
      success: true,
      message: `Delivery boy ${
        user.isBlocked ? "blocked" : "unblocked"
      } successfully`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteDeliveryBoy = async (req, res) => {
  try {
    const deliveryBoy = await DeliveryBoy.findOne({ userId: req.params.userId });
    if (!deliveryBoy) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy not found" });
    }

    const activeOrder = await Order.exists({
      deliveryBoyId: deliveryBoy._id,
      status: { $in: ["Assigned", "Out for Delivery"] },
    });
    if (activeOrder) {
      return res.status(409).json({
        success: false,
        message: "Reassign active orders before deactivating this delivery boy",
      });
    }

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Delivery boy account not found" });
    }

    user.isBlocked = true;
    await user.save();
    deliveryBoy.status = "inactive";
    deliveryBoy.isAvailable = false;
    await deliveryBoy.save();

    res.status(200).json({
      success: true,
      message: "Delivery boy deactivated successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
