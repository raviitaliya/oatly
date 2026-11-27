import { create } from "zustand";
import api, { API_BASE_URL } from "../api/api";
import { io } from "socket.io-client";
import { toast } from "react-hot-toast";

const socket = io(new URL(API_BASE_URL, window.location.origin).origin, {
  withCredentials: true,
});

socket.on("orderUpdate", (data) => {
  console.log("Received orderUpdate:", data);
  useProductStore.setState((state) => {
    if (state.trackingOrderId === data.orderId) {
      const updatedOrders = state.orders.map((order) =>
        order.orderId === data.orderId
          ? { ...order, status: data.status, location: data.coordinates }
          : order
      );
      return {
        orders: updatedOrders,
        location: data.status === "Delivered" ? null : data.coordinates,
        trackingOrderId:
          data.status === "Delivered" ? null : state.trackingOrderId,
      };
    }
    return state;
  });
  if (data.status === "Delivered") {
    console.log("Tracking stopped for Order:", data.orderId);
  }
});

socket.on("notification", (notification) => {
  useProductStore.setState((state) => {
    if (
      !state.user ||
      String(state.user._id) !== String(notification.userId) ||
      state.notifications.some((item) => item._id === notification._id)
    ) {
      return state;
    }

    return {
      notifications: [notification, ...state.notifications],
      unreadNotificationCount:
        state.unreadNotificationCount + (notification.isRead ? 0 : 1),
    };
  });
});
const loadCartFromLocalStorage = () => {
  try {
    const cartData = localStorage.getItem("cart");
    return cartData ? JSON.parse(cartData) : [];
  } catch (error) {
    console.error("Error loading cart from localStorage:", error);
    return [];
  }
};

const saveCartToLocalStorage = (cart) => {
  try {
    localStorage.setItem("cart", JSON.stringify(cart));
  } catch (error) {
    console.error("Error saving cart to localStorage:", error);
  }
};

const normalizeServerCart = (serverCart) =>
  (serverCart?.items || []).map((item) => {
    const product =
      item.productId && typeof item.productId === "object"
        ? item.productId
        : null;
    const variant =
      item.variantId && typeof item.variantId === "object"
        ? item.variantId
        : null;
    const productId = String(product?._id || item.productId || "");
    const quantity = Number(item.quantity || 0);
    const price = Number(
      variant?.price ?? product?.sellingPrice ?? product?.price ?? 0
    );

    return {
      id: productId,
      productId,
      cartItemId: String(item._id || ""),
      variantId: variant?._id || item.variantId || null,
      name:
        variant?.name ||
        product?.productname ||
        product?.name ||
        "Product",
      image:
        variant?.images?.[0] ||
        product?.image ||
        product?.gallery?.[0] ||
        "",
      stock: Number(variant?.stock ?? product?.stock ?? 0),
      price,
      quantity,
      totalPrice: price * quantity,
    };
  });

export const useProductStore = create((set, get) => ({
  products: [],
  oatDrinkProducts: [],
  chilledoatdrinks: [],
  cooking: [],
  spread: [],
  oatgurt: [],
  IceCream: [],
  SoftServe: [],
  random: [],
  cart: loadCartFromLocalStorage(),
  orders: [],
  assignedOrders: [],
  earnings: null,
  currentOrder: null,
  location: null,
  analytics: null,
  inventory: [],
  feedback: [],
  productReviews: [],
  myReviews: [],
  productReviewsLoading: false,
  productReviewsError: null,
  notifications: [],
  unreadNotificationCount: 0,
  notificationsLoading: false,

  oneProduct: null,
  selectedProduct: null,
  loading: false,
  authLoading: true,
  error: null,
  user: null,
  otp: null,
  pendingVerificationEmail: null,
  wishlist: [],
  addresses: [],
  deliveryZones: [],
  selectedAddressId: null,

  isSignUpOpen: false,
  isSingInOpen: false,
  isOtpOpen: false,
  isResetOpen: false,
  isAddToCartOpen: false,

  deliveryProfile: null,

  setProducts: (products) => set({ products }),
  setoatDrinkProducts: (oatDrinkProducts) => set({ oatDrinkProducts }),
  setchilledoatdrinks: (chilledoatdrinks) => set({ chilledoatdrinks }),
  setcooking: (cooking) => set({ cooking }),
  setspread: (spread) => set({ spread }),
  setoatgurt: (oatgurt) => set({ oatgurt }),
  seticeCream: (IceCream) => set({ IceCream }),
  setsoftServe: (SoftServe) => set({ SoftServe }),
  setoneProduct: (oneProduct) => set({ oneProduct }),
  setrandom: (random) => set({ random }),
  setverificatonToken: (otp) => set({ otp }),
  setUser: (user) => set({ user }),

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  setClearState: () => set({ oneProduct: null, error: null, loading: false }),

  openSignUp: () =>
    set({ isSignUpOpen: true, isOtpOpen: false, isSignInOpen: false }),
  closeSignUp: () => set({ isSignUpOpen: false }),

  openOtp: () =>
    set({ isOtpOpen: true, isSignUpOpen: false, isSignInOpen: false }),
  closeOtp: () => set({ isOtpOpen: false }),

  openSignIn: () =>
    set({ isSignInOpen: true, isSignUpOpen: false, isOtpOpen: false }),
  closeSignIn: () => set({ isSignInOpen: false }),

  openReset: () =>
    set((state) => ({ ...state, isResetOpen: true, isSignInOpen: false })),
  closeReset: () => set((state) => ({ ...state, isResetOpen: false })),

  openAddToCart: () => set({ isAddToCartOpen: true }),
  closeAddToCart: () => set({ isAddToCartOpen: false }),

  fetchProducts: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/getAllProduct");
      set({ products: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getOatDrink: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/oatdrink");

      set({ oatDrinkProducts: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getchilledoatdrinks: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/chilledoatdrinks");

      set({ chilledoatdrinks: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getcooking: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/cooking");

      set({ cooking: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getspread: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/spread");

      set({ spread: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getoatgurt: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/oatgurt");

      set({ oatgurt: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getIceCream: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/Ice-cream");

      set({ IceCream: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getSoftServe: async () => {
    if (get().loading) return;

    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/soft-serve");

      set({ SoftServe: response.data.products, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  getOneProduct: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/admin/${id}`);

      if (response.status === 200) {
        set({ oneProduct: response.data.product, loading: false });
      } else {
        set({ oneProduct: null, loading: false, error: response.data.message });
      }
    } catch (error) {
      set({
        oneProduct: null,
        loading: false,
        error: error.message,
      });
    }
  },

  randomProduct: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const response = await api.get("/admin/random-products");
      set({ random: response.data.randomProducts, loading: false });
    } catch (error) {
      console.error("Error:", error.message);
      set({
        error: error.response?.data?.message || "Failed to fetch products",
        loading: false,
      });
    }
  },

  signUpUser: async (formData) => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/signup", formData);

      if (response.status === 200) {
        set({
          user: null,
          otp: null,
          pendingVerificationEmail: response.data.user.email,
          loading: false,
          isSignUpOpen: false,
          isOtpOpen: true,
        });
        return response;
      } else {
        set({ user: null, loading: false, error: response.data.message });
        return response;
      }
    } catch (error) {
      set({
        user: null,
        loading: false,
        error: error.response?.data?.message || "Failed to sign up",
      });
      console.error("Signup Error:", error);
      return error.response;
    }
  },

  verifyEmail: async (otp) => {
    set({ loading: true, error: null });
    try {
      const { pendingVerificationEmail } = get();
      const response = await api.post("/auth/verify-email", {
        email: pendingVerificationEmail,
        code: otp,
      });

      if (response.status === 200) {
        set({
          loading: false,
          user: null,
          otp: null,
          pendingVerificationEmail: null,
          isOtpOpen: false,
          isSignInOpen: true,
        });
        return { success: true };
      } else {
        set({ loading: false, error: response.data.message });
        return { success: false, message: response.data.message };
      }
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to verify email",
      });
      console.error("Error during email verification:", error);
      return {
        success: false,
        message: error.response?.data?.message || "Failed to verify email",
      };
    }
  },

  signInUser: async (formData) => {
    set({ loading: true, error: null });

    try {
      const response = await api.post("/auth/login", formData);
      if (response.status === 200) {
        localStorage.removeItem("token");
        set({
          user: response.data.user,
          loading: false,
          authLoading: false,
          notifications: [],
          unreadNotificationCount: 0,
          notificationsLoading: false,
        });
        socket.disconnect();
        socket.connect();
        if (response.data.user?.role === "user") {
          await get().syncGuestCart();
        }
        return response;
      }
    } catch (error) {
      set({
        user: null,
        loading: false,
        authLoading: false,
        error: error.response?.data?.message || "Failed to sign in",
      });
      throw error;
    }
  },

  forgotPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/forgot-password", { email });

      if (response.status === 200) {
        set({ loading: false });
        return { success: true };
      } else {
        set({ loading: false, error: response.data.message });
        return { success: false, message: response.data.message };
      }
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to send reset link",
      });
      console.error("Error sending reset link:", error);
      return {
        success: false,
        message: error.response?.data?.message || "Failed to send reset link",
      };
    }
  },

  resetPassword: async (token, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post(`/auth/set-newPassword/${token}`, {
        password,
      });
      set({ message: response.data.message, loading: false });
      return response.data;
    } catch (error) {
      set({
        loading: false,
        error:
          error.response?.data?.message || "Error resetting password",
      });
      throw error;
    }
  },

  fetchUser: async () => {
    set({ loading: true, authLoading: true, error: null });
    try {
      const response = await api.get("/auth/check-auth", {
        withCredentials: true,
      });
      set({
        user: response.data.user,
        loading: false,
        authLoading: false,
      });
      socket.disconnect();
      socket.connect();
      if (response.data.user?.role === "user") {
        await get().syncGuestCart();
      }
    } catch (error) {
      socket.disconnect();
      socket.connect();
      const message =
        error.response?.data?.message || "Failed to fetch user";
      set({
        user: null,
        loading: false,
        authLoading: false,
        error: null,
        cart: loadCartFromLocalStorage(),
        notifications: [],
        unreadNotificationCount: 0,
        notificationsLoading: false,
      });
      if (error.response?.status !== 401) toast.error(message);
    }
  },

  updateUser: async (profileData) => {
    try {
      const response = await api.put("/auth/profile", profileData);
      set({ user: response.data.user, error: null });
      return response.data.user;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to update profile";
      set({ error: message });
      toast.error(message);
      return null;
    }
  },

  fetchCart: async () => {
    if (!get().user) return;
    try {
      const response = await api.get("/cart");
      set({ cart: normalizeServerCart(response.data.cart) });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch cart",
      });
      throw error;
    }
  },

  syncGuestCart: async () => {
    const guestCart = loadCartFromLocalStorage();
    let serverCart = null;
    try {
      const response = await api.get("/cart");
      serverCart = normalizeServerCart(response.data.cart);
      if (guestCart.length === 0) {
        set({ cart: serverCart, error: null });
        return true;
      }

      const mergedItems = new Map();
      [...serverCart, ...guestCart].forEach((item) => {
        const productId = String(item.productId || item.id || "");
        const variantId = String(item.variantId || "");
        const key = `${productId}:${variantId}`;
        const previous = mergedItems.get(key);
        mergedItems.set(key, {
          productId,
          variantId: variantId || undefined,
          quantity: Number(item.quantity) + Number(previous?.quantity || 0),
        });
      });

      const merged = await api.put("/cart/sync", {
        items: Array.from(mergedItems.values()),
      });
      localStorage.removeItem("cart");
      set({ cart: normalizeServerCart(merged.data.cart), error: null });
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to sync your cart";
      set({
        cart: serverCart || guestCart,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },

  logOut: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/logout");

      if (response.data.success) {
        localStorage.removeItem("token");
        set({
          user: null,
          deliveryProfile: null,
          assignedOrders: [],
          earnings: null,
          cart: loadCartFromLocalStorage(),
          wishlist: [],
          addresses: [],
          selectedAddressId: null,
          notifications: [],
          unreadNotificationCount: 0,
          notificationsLoading: false,
          loading: false,
        });
        socket.disconnect();
        socket.connect();
      } else {
        set({ loading: false, error: "Failed to log out" });
      }
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to log out",
      });
      console.error("Error during logout:", error);
    }
  },

  addToCart: async (product) => {
    const productId = String(product.productId || product.id || product._id || "");
    const variantId = product.variantId || undefined;
    const existing = get().cart.find(
      (item) =>
        String(item.id) === productId &&
        String(item.variantId || "") === String(variantId || "")
    );
    const quantity = Number(product.quantity ?? 1);
    const stock = Number(product.stock ?? existing?.stock ?? 0);
    if (
      !productId ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      stock < Number(existing?.quantity || 0) + quantity
    ) {
      const message = stock < 1 ? "This product is out of stock" : "Stock limit reached";
      set({ error: message });
      toast.error(message);
      return false;
    }

    try {
      if (get().user) {
        const response = await api.post("/cart/items", {
          productId,
          variantId,
          quantity,
        });
        set({ cart: normalizeServerCart(response.data.cart), error: null });
        return true;
      }

      const updatedCart = existing
        ? get().cart.map((item) =>
            item.id === productId &&
            String(item.variantId || "") === String(variantId || "")
              ? {
                  ...item,
                  quantity: item.quantity + quantity,
                  totalPrice: (item.quantity + quantity) * Number(item.price),
                }
              : item
          )
        : [
            ...get().cart,
            {
              ...product,
              id: productId,
              productId,
              quantity,
              totalPrice: Number(product.price) * quantity,
            },
          ];
      saveCartToLocalStorage(updatedCart);
      set({ cart: updatedCart, error: null });
      return true;
    } catch (error) {
      const message = error.response?.data?.message || "Failed to add product to cart";
      set({ error: message });
      toast.error(message);
      return false;
    }
  },

  increaseQuantity: async (id) => {
    const item = get().cart.find((cartItem) => cartItem.id === id);
    if (!item) return;
    if (item.quantity >= Number(item.stock || 0)) {
      const message = "Stock limit reached";
      set({ error: message });
      toast.error(message);
      return;
    }

    try {
      if (get().user && item.cartItemId) {
        const response = await api.patch(`/cart/items/${item.cartItemId}`, {
          quantity: item.quantity + 1,
        });
        set({ cart: normalizeServerCart(response.data.cart), error: null });
        return;
      }
      const updatedCart = get().cart.map((cartItem) =>
        cartItem.id === id
          ? {
              ...cartItem,
              quantity: cartItem.quantity + 1,
              totalPrice:
                (cartItem.quantity + 1) * Number(cartItem.price),
            }
          : cartItem
      );
      saveCartToLocalStorage(updatedCart);
      set({ cart: updatedCart, error: null });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to update cart";
      set({ error: message });
      toast.error(message);
    }
  },

  decreaseQuantity: async (id) => {
    const item = get().cart.find((cartItem) => cartItem.id === id);
    if (!item || item.quantity <= 1) return;
    try {
      if (get().user && item.cartItemId) {
        const response = await api.patch(`/cart/items/${item.cartItemId}`, {
          quantity: item.quantity - 1,
        });
        set({ cart: normalizeServerCart(response.data.cart), error: null });
        return;
      }
      const updatedCart = get().cart.map((cartItem) =>
        cartItem.id === id
          ? {
              ...cartItem,
              quantity: cartItem.quantity - 1,
              totalPrice:
                (cartItem.quantity - 1) * Number(cartItem.price),
            }
          : cartItem
      );
      saveCartToLocalStorage(updatedCart);
      set({ cart: updatedCart, error: null });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to update cart";
      set({ error: message });
      toast.error(message);
    }
  },

  removeFromCart: async (id) => {
    const item = get().cart.find((cartItem) => cartItem.id === id);
    if (!item) return;
    try {
      if (get().user && item.cartItemId) {
        const response = await api.delete(`/cart/items/${item.cartItemId}`);
        set({ cart: normalizeServerCart(response.data.cart), error: null });
        return;
      }
      const updatedCart = get().cart.filter((cartItem) => cartItem.id !== id);
      saveCartToLocalStorage(updatedCart);
      set({ cart: updatedCart, error: null });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to remove product";
      set({ error: message });
      toast.error(message);
    }
  },

  clearCart: async () => {
    try {
      if (get().user) await api.delete("/cart");
      localStorage.removeItem("cart");
      set({ cart: [], error: null });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to clear cart";
      set({ error: message });
      toast.error(message);
    }
  },

  fetchProductReviews: async (productId) => {
    set({ productReviewsLoading: true, productReviewsError: null });
    try {
      const response = await api.get(`/reviews/product/${productId}`);
      set({
        productReviews: response.data.reviews || [],
        productReviewsLoading: false,
      });
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to fetch product reviews";
      set({
        productReviews: [],
        productReviewsLoading: false,
        productReviewsError: message,
      });
      return false;
    }
  },

  fetchMyReviews: async () => {
    try {
      const response = await api.get("/reviews/my");
      set({ myReviews: response.data.reviews || [] });
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to fetch your reviews";
      set({ error: message });
      return false;
    }
  },

  fetchNotifications: async () => {
    const requestedUserId = get().user?._id;
    if (!requestedUserId) return false;
    set({ notificationsLoading: true });
    try {
      const response = await api.get("/notifications");
      if (String(get().user?._id) !== String(requestedUserId)) return false;
      set({
        notifications: response.data.notifications || [],
        unreadNotificationCount: Number(response.data.unreadCount || 0),
        notificationsLoading: false,
      });
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to fetch notifications";
      if (String(get().user?._id) !== String(requestedUserId)) return false;
      set({ notificationsLoading: false, error: message });
      toast.error(message);
      return false;
    }
  },

  markNotificationRead: async (notificationId) => {
    try {
      const response = await api.patch(`/notifications/${notificationId}/read`);
      const updatedNotification = response.data.notification;
      set((state) => {
        const previous = state.notifications.find(
          (notification) => notification._id === notificationId,
        );
        return {
          notifications: state.notifications.map((notification) =>
            notification._id === notificationId
              ? updatedNotification
              : notification,
          ),
          unreadNotificationCount: Math.max(
            0,
            state.unreadNotificationCount -
              (previous && !previous.isRead ? 1 : 0),
          ),
        };
      });
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to mark notification as read";
      set({ error: message });
      toast.error(message);
      return false;
    }
  },

  markAllNotificationsRead: async () => {
    try {
      await api.patch("/notifications/read-all");
      set((state) => ({
        notifications: state.notifications.map((notification) => ({
          ...notification,
          isRead: true,
        })),
        unreadNotificationCount: 0,
      }));
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "Failed to mark notifications as read";
      set({ error: message });
      toast.error(message);
      return false;
    }
  },

  submitProductReview: async (reviewData) => {
    try {
      const response = await api.post("/reviews", reviewData);
      set((state) => ({
        myReviews: [response.data.review, ...state.myReviews],
      }));
      toast.success("Review submitted and awaiting approval");
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to submit your review";
      set({ error: message });
      toast.error(message);
      return false;
    }
  },

  fetchWishlist: async () => {
    try {
      const response = await api.get("/wishlist");
      set({ wishlist: response.data.wishlist?.productIds || [] });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to fetch wishlist";
      set({ error: message });
      toast.error(message);
      return false;
    }
    return true;
  },

  addToWishlist: async (productId) => {
    try {
      const response = await api.post("/wishlist", { productId });
      set({ wishlist: response.data.wishlist?.productIds || [] });
      return true;
    } catch (error) {
      const message = error.response?.data?.message || "Failed to add to wishlist";
      set({ error: message });
      toast.error(message);
      return false;
    }
  },

  removeFromWishlist: async (productId) => {
    try {
      const response = await api.delete(`/wishlist/${productId}`);
      set({ wishlist: response.data.wishlist?.productIds || [] });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to remove from wishlist";
      set({ error: message });
      toast.error(message);
    }
  },

  fetchAddresses: async () => {
    try {
      const response = await api.get("/addresses");
      const addresses = response.data.addresses || [];
      const currentId = get().selectedAddressId;
      const selectedAddressId =
        addresses.find((address) => address._id === currentId)?._id ||
        addresses.find((address) => address.isDefault)?._id ||
        addresses[0]?._id ||
        null;
      set({ addresses, selectedAddressId });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to fetch addresses";
      set({ error: message });
      throw error;
    }
  },

  createAddress: async (address) => {
    try {
      const response = await api.post("/addresses", address);
      const savedAddress = response.data.address;
      set((state) => ({
        addresses: [...state.addresses, savedAddress],
        selectedAddressId: savedAddress._id,
      }));
      return savedAddress;
    } catch (error) {
      const message = error.response?.data?.message || "Failed to save address";
      set({ error: message });
      throw error;
    }
  },

  updateAddress: async (addressId, address) => {
    try {
      const response = await api.put(`/addresses/${addressId}`, address);
      set((state) => ({
        addresses: state.addresses.map((item) =>
          item._id === addressId ? response.data.address : item
        ),
      }));
      return response.data.address;
    } catch (error) {
      const message = error.response?.data?.message || "Failed to update address";
      set({ error: message });
      toast.error(message);
      throw error;
    }
  },

  deleteAddress: async (addressId) => {
    try {
      await api.delete(`/addresses/${addressId}`);
      set((state) => {
        const addresses = state.addresses.filter(
          (item) => item._id !== addressId
        );
        return {
          addresses,
          selectedAddressId:
            state.selectedAddressId === addressId
              ? addresses.find((item) => item.isDefault)?._id ||
                addresses[0]?._id ||
                null
              : state.selectedAddressId,
        };
      });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to delete address";
      set({ error: message });
      toast.error(message);
    }
  },

  setSelectedAddressId: (selectedAddressId) => set({ selectedAddressId }),

  fetchDeliveryZones: async () => {
    try {
      const response = await api.get("/delivery/zones");
      set({ deliveryZones: response.data.zones || [] });
    } catch (error) {
      const message = error.response?.data?.message || "Failed to fetch delivery areas";
      set({ error: message });
      throw error;
    }
  },

  getDeliveryBoyProfile: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/delivery_boy/profile");
      if (response.data.success) {
        set({
          deliveryProfile: response.data.profile,
          loading: false,
        });
        return response.data.profile;
      }
      return false;
    } catch (error) {
      if (error.response?.status === 404) {
        set({ deliveryProfile: null, loading: false, error: null });
        return null;
      }
      const message =
        error.response?.data?.message || "Failed to fetch delivery profile";
      set({
        loading: false,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },

  createDeliveryBoyProfile: async (profileData) => {
    const userId = get().user?._id;
    if (!userId) return false;
    set({ loading: true, error: null });
    try {
      const response = await api.post(
        `/delivery_boy/create/${userId}`,
        profileData,
      );
      if (!response.data.success) return false;
      set({
        deliveryProfile: response.data.profile,
        loading: false,
        error: null,
      });
      toast.success("Delivery profile created");
      return true;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to create delivery profile";
      set({ loading: false, error: message });
      toast.error(message);
      return false;
    }
  },

  updateDeliveryBoyProfile: async (profileData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.put("/delivery_boy/profile", profileData);
      if (response.data.success) {
        set({
          deliveryProfile: response.data.profile,
          loading: false,
        });
        toast.success("Profile updated");
        return true;
      }
      return false;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to update profile";
      set({
        loading: false,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },

  toggleAvailability: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/delivery_boy/toggle-availability");
      // console.log(response.data.isAvailable);
      
      if (response?.data?.success) {
        set((state) => ({
          deliveryProfile: {
            ...state.deliveryProfile,
            isAvailable: response.data.isAvailable,
          },
          loading: false,
        }));
        return true;
      }
      return false;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to update availability";
      set({
        loading: false,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },

  fetchAssignedOrders: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/delivery_boy/orders");
      if (response.data.success) {
        set((state) => ({
          assignedOrders: response.data.orders,
          deliveryProfile: response.data.orders.some((order) =>
            ["Assigned", "Out for Delivery"].includes(order.status),
          )
            ? { ...state.deliveryProfile, isAvailable: false }
            : state.deliveryProfile,
          loading: false,
        }));
        return true;
      }
      return false;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to fetch delivery orders";
      set({
        loading: false,
        error: message,
      });
      return false;
    }
  },

  acceptOrder: async (orderId) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/delivery_boy/accept-order", {
        orderId,
      });
      if (response.data.success) {
        set((state) => ({
          deliveryProfile: state.deliveryProfile
            ? { ...state.deliveryProfile, isAvailable: false }
            : state.deliveryProfile,
        }));
        await get().fetchAssignedOrders();
        return true;
      }
      return false;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to accept order";
      set({
        loading: false,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },

  updateOrderStatus: async (orderId, status, coordinates) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/delivery_boy/update-status", {
        orderId,
        status,
        coordinates,
      });
      if (response.data.success) {
        if (response.data.order?.status === "Delivered") {
          set((state) => ({
            deliveryProfile: state.deliveryProfile
              ? { ...state.deliveryProfile, isAvailable: true }
              : state.deliveryProfile,
          }));
        }
        await get().fetchAssignedOrders();
        return true;
      }
      return false;
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to update order status";
      set({
        loading: false,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },

  getEarnings: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/delivery_boy/earnings");
      if (response.data.success) {
        set({ earnings: response.data.data, loading: false });
        return response.data.data;
      }
      return false;
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to fetch earnings",
      });
      return false;
    }
  },

  placeOrder: async (addressId) => {
    set({ loading: true, error: null });
    const { cart, user } = get();

    if (!cart.length) {
      set({ loading: false, error: "Cart is empty" });
      return false;
    }
    if (!user) {
      set({ loading: false, error: "Please sign in to place an order" });
      return false;
    }

    try {
      const response = await api.post("/checkout/create", {
        ...(addressId ? { addressId } : {}),
      });
      const order = response.data;
      if (!response.data.success || !order.razorpayOrderId || !order.key) {
        throw new Error("Could not create a payment order");
      }

      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = resolve;
          script.onerror = () =>
            reject(new Error("Failed to load Razorpay checkout"));
          document.body.appendChild(script);
        });
      }

      return await new Promise((resolve, reject) => {
        const razorpay = new window.Razorpay({
          key: order.key,
          amount: Math.round(Number(order.amount) * 100),
          currency: order.currency,
          order_id: order.razorpayOrderId,
          name: "Oatly",
          description: "Order Payment",
          prefill: {
            name: user.name,
            email: user.email,
            contact: user.mobile,
          },
          handler: async (paymentResponse) => {
            try {
              const verification = await api.post("/checkout/verify", {
                orderId: order.orderId,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              });
              if (!verification.data.success) {
                throw new Error(
                  verification.data.message || "Payment verification failed"
                );
              }
              set({
                currentOrder: verification.data.order,
                cart: [],
                loading: false,
                error: null,
              });
              localStorage.removeItem("cart");
              await get().fetchOrders();
              resolve(true);
            } catch (error) {
              const message =
                error.response?.data?.message ||
                error.message ||
                "Payment verification failed";
              set({ loading: false, error: message });
              reject(new Error(message));
            }
          },
          modal: {
            ondismiss: () => {
              set({ loading: false, error: "Payment was cancelled" });
              reject(new Error("Payment was cancelled"));
            },
          },
        });
        razorpay.on("payment.failed", (paymentError) => {
          const message =
            paymentError.error?.description || "Payment failed";
          set({ loading: false, error: message });
          reject(new Error(message));
        });
        razorpay.open();
      });
    } catch (error) {
      const message =
        error.response?.data?.message || error.message || "Failed to place order";
      set({
        loading: false,
        error: message,
      });
      throw new Error(message);
    }
  },

  fetchOrders: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/orders/my-orders");
      if (response.data.success) {
        set({ orders: response.data.orders || [], loading: false });
      } else {
        set({ loading: false, error: "API returned success: false" });
      }
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to fetch orders",
      });
    }
  },

  cancelOrder: async (orderId) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/orders/cancel", { orderId });
      if (response.data.success) {
        await get().fetchOrders(); 
        set({ loading: false });
      } else {
        set({
          loading: false,
          error: response.data.message || "Failed to cancel order",
        });
      }
    } catch (error) {
      console.error("Cancel order error:", error.response || error);
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to cancel order",
      });
    }
  },
}));
