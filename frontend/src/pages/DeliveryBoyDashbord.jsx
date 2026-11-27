import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  Bike,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Home,
  LogOut,
  MapPin,
  MapPinned,
  Package,
  PackageCheck,
  Phone,
  RefreshCw,
  ShieldAlert,
  Truck,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { useProductStore } from "@/store/Store";

const navigation = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "requests", label: "Delivery requests", icon: Package },
  { id: "active", label: "My deliveries", icon: Truck },
  { id: "history", label: "Delivery history", icon: PackageCheck },
  { id: "notifications", label: "Updates", icon: Bell },
  { id: "account", label: "My account", icon: UserRound },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Date unavailable";

const getAddress = (address = {}) =>
  [
    address.address1,
    address.address2,
    address.city,
    address.state,
    address.zipcode,
  ]
    .filter(Boolean)
    .join(", ");

function DeliveryBoyDashboard() {
  const user = useProductStore((state) => state.user);
  const authLoading = useProductStore((state) => state.authLoading);
  const deliveryProfile = useProductStore((state) => state.deliveryProfile);
  const assignedOrders = useProductStore((state) => state.assignedOrders);
  const earnings = useProductStore((state) => state.earnings);
  const notifications = useProductStore((state) => state.notifications);
  const unreadNotificationCount = useProductStore(
    (state) => state.unreadNotificationCount,
  );
  const error = useProductStore((state) => state.error);
  const signInUser = useProductStore((state) => state.signInUser);
  const logOut = useProductStore((state) => state.logOut);
  const getDeliveryBoyProfile = useProductStore(
    (state) => state.getDeliveryBoyProfile,
  );
  const createDeliveryBoyProfile = useProductStore(
    (state) => state.createDeliveryBoyProfile,
  );
  const updateDeliveryBoyProfile = useProductStore(
    (state) => state.updateDeliveryBoyProfile,
  );
  const fetchAssignedOrders = useProductStore(
    (state) => state.fetchAssignedOrders,
  );
  const getEarnings = useProductStore((state) => state.getEarnings);
  const acceptOrder = useProductStore((state) => state.acceptOrder);
  const updateOrderStatus = useProductStore(
    (state) => state.updateOrderStatus,
  );
  const toggleAvailability = useProductStore(
    (state) => state.toggleAvailability,
  );
  const fetchNotifications = useProductStore(
    (state) => state.fetchNotifications,
  );
  const markNotificationRead = useProductStore(
    (state) => state.markNotificationRead,
  );
  const markAllNotificationsRead = useProductStore(
    (state) => state.markAllNotificationsRead,
  );

  const [section, setSection] = useState("overview");
  const [profileResolved, setProfileResolved] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionOrderId, setActionOrderId] = useState(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [loginSaving, setLoginSaving] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    mobile: "",
    vehicleDetails: "",
  });
  const trackingInterval = useRef(null);

  const orderRequests = useMemo(
    () => assignedOrders.filter((order) => order.status === "Pending"),
    [assignedOrders],
  );
  const activeOrders = useMemo(
    () =>
      assignedOrders.filter((order) =>
        ["Assigned", "Out for Delivery"].includes(order.status),
      ),
    [assignedOrders],
  );
  const isAvailable = Boolean(deliveryProfile?.isAvailable);
  const isOnDelivery = activeOrders.length > 0;
  const availabilityLabel = isOnDelivery
    ? "On delivery"
    : isAvailable
      ? "Online"
      : "Offline";
  const deliveredOrders = useMemo(
    () => assignedOrders.filter((order) => order.status === "Delivered"),
    [assignedOrders],
  );

  const refreshDashboard = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchAssignedOrders(),
      getEarnings(),
      getDeliveryBoyProfile(),
    ]);
    setRefreshing(false);
  }, [fetchAssignedOrders, getEarnings, getDeliveryBoyProfile]);

  useEffect(() => {
    if (authLoading || user?.role !== "delivery_boy") {
      setPageLoading(false);
      return undefined;
    }

    let active = true;
    setPageLoading(true);
    setProfileResolved(false);
    getDeliveryBoyProfile().then(async (profile) => {
      if (!active) return;
      setProfileResolved(true);
      if (profile) {
        await Promise.all([fetchAssignedOrders(), getEarnings()]);
      }
      if (active) setPageLoading(false);
    });

    return () => {
      active = false;
    };
  }, [
    authLoading,
    user?._id,
    user?.role,
    getDeliveryBoyProfile,
    fetchAssignedOrders,
    getEarnings,
  ]);

  useEffect(() => {
    if (!deliveryProfile) {
      setProfileForm({
        fullName: user?.name || "",
        mobile: user?.mobile || "",
        vehicleDetails: "",
      });
      return;
    }
    setProfileForm({
      fullName: deliveryProfile.fullName || "",
      mobile: deliveryProfile.mobile || "",
      vehicleDetails: deliveryProfile.vehicleDetails || "",
    });
  }, [deliveryProfile, user]);

  useEffect(() => {
    if (!deliveryProfile) return undefined;
    const intervalId = window.setInterval(() => {
      fetchAssignedOrders();
      getDeliveryBoyProfile();
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [deliveryProfile, fetchAssignedOrders, getDeliveryBoyProfile]);

  const stopTracking = useCallback(() => {
    if (trackingInterval.current) {
      window.clearInterval(trackingInterval.current);
      trackingInterval.current = null;
    }
  }, []);

  useEffect(() => () => stopTracking(), [stopTracking]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginSaving(true);
    try {
      await signInUser(loginForm);
      if (useProductStore.getState().user?.role !== "delivery_boy") {
        toast.error("This sign-in is not linked to a delivery partner account.");
      } else {
        toast.success("Welcome back");
      }
    } catch (loginError) {
      toast.error(loginError.response?.data?.message || "Unable to sign in");
    } finally {
      setLoginSaving(false);
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    const saveProfile = deliveryProfile
      ? updateDeliveryBoyProfile
      : createDeliveryBoyProfile;
    const saved = await saveProfile(profileForm);
    setProfileSaving(false);
    if (!saved) return;

    setProfileResolved(true);
    if (!deliveryProfile) {
      await Promise.all([fetchAssignedOrders(), getEarnings()]);
      setSection("overview");
    }
  };

  const handleAcceptOrder = async (orderId) => {
    setActionOrderId(orderId);
    const accepted = await acceptOrder(orderId);
    setActionOrderId(null);
    if (accepted) {
      toast.success("Delivery accepted");
      setSection("active");
    }
  };

  const handleStartDelivery = async (orderId) => {
    setActionOrderId(orderId);
    const coordinates = await new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(undefined);
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve([coords.longitude, coords.latitude]),
        () => resolve(undefined),
        { enableHighAccuracy: true, timeout: 5000 },
      );
    });
    const started = await updateOrderStatus(
      orderId,
      "Out for Delivery",
      coordinates,
    );
    setActionOrderId(null);

    if (!started) return;
    toast.success("Delivery started");
    if (!coordinates || !navigator.geolocation) return;

    stopTracking();
    trackingInterval.current = window.setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          updateOrderStatus(orderId, "Out for Delivery", [
            coords.longitude,
            coords.latitude,
          ]);
        },
        () => {},
        { enableHighAccuracy: true, timeout: 10000 },
      );
    }, 15000);
  };

  const handleMarkDelivered = async (orderId) => {
    setActionOrderId(orderId);
    const delivered = await updateOrderStatus(orderId, "Delivered");
    setActionOrderId(null);
    if (!delivered) return;
    stopTracking();
    toast.success("Order marked as delivered");
    setSection("history");
  };

  const handleNavigation = (item) => {
    setSection(item.id);
    if (item.id === "notifications") fetchNotifications();
  };

  if (authLoading || pageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f2]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#315844]">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading your delivery workspace…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8f2] px-4 py-10 text-[#173c2b]">
        <Toaster position="top-center" richColors closeButton />
        <div className="w-full max-w-md rounded-3xl border border-[#dce6db] bg-white p-8 shadow-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#527d5e]">
            Oatly · Delivery partner
          </p>
          <h1 className="mt-4 text-3xl font-black tracking-tight">
            Sign in to your route
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Use the account registered with the delivery partner role.
          </p>
          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <label className="block text-sm font-semibold">
              Email or username
              <input
                autoComplete="username"
                required
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm({ ...loginForm, email: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#315844] focus:ring-2 focus:ring-[#315844]/15"
              />
            </label>
            <label className="block text-sm font-semibold">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm({ ...loginForm, password: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#315844] focus:ring-2 focus:ring-[#315844]/15"
              />
            </label>
            <button
              type="submit"
              disabled={loginSaving}
              className="w-full rounded-xl bg-[#173c2b] px-4 py-3 font-bold text-white transition hover:bg-[#285c3e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loginSaving ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <Link
            to="/"
            className="mt-5 inline-flex text-sm font-semibold text-[#315844] underline underline-offset-4"
          >
            Back to the storefront
          </Link>
        </div>
      </main>
    );
  }

  if (user.role !== "delivery_boy") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8f2] px-4 text-[#173c2b]">
        <div className="max-w-lg rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-xl">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 text-2xl font-black">Delivery access required</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            This account does not have the delivery partner role. Sign out and
            sign in with your delivery account.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={logOut}
              className="rounded-xl bg-[#173c2b] px-5 py-3 text-sm font-bold text-white"
            >
              Sign out
            </button>
            <Link
              to="/"
              className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold"
            >
              Storefront
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (pageLoading || !profileResolved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f2]">
        <RefreshCw className="h-5 w-5 animate-spin text-[#315844]" />
      </div>
    );
  }

  const sectionTitles = {
    overview: "Your delivery overview",
    requests: "Delivery requests",
    active: "My deliveries",
    history: "Delivery history",
    notifications: "Updates",
    account: deliveryProfile ? "My account" : "Set up your profile",
  };
  const displayName =
    deliveryProfile?.fullName || user.name || user.username || "Partner";
  const needsProfile = !deliveryProfile;

  const profileEditor = (
    <form
      onSubmit={handleProfileSave}
      className="grid gap-5 md:grid-cols-2"
    >
      <label className="text-sm font-semibold">
        Full name
        <input
          required
          value={profileForm.fullName}
          onChange={(event) =>
            setProfileForm({ ...profileForm, fullName: event.target.value })
          }
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#315844] focus:ring-2 focus:ring-[#315844]/15"
        />
      </label>
      <label className="text-sm font-semibold">
        Mobile number
        <input
          required
          type="tel"
          value={profileForm.mobile}
          onChange={(event) =>
            setProfileForm({ ...profileForm, mobile: event.target.value })
          }
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#315844] focus:ring-2 focus:ring-[#315844]/15"
        />
      </label>
      <label className="text-sm font-semibold md:col-span-2">
        Vehicle details
        <input
          required
          placeholder="For example: scooter, white, GJ 05 AB 1234"
          value={profileForm.vehicleDetails}
          onChange={(event) =>
            setProfileForm({
              ...profileForm,
              vehicleDetails: event.target.value,
            })
          }
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#315844] focus:ring-2 focus:ring-[#315844]/15"
        />
      </label>
      {user.email && (
        <div className="text-sm text-slate-500 md:col-span-2">
          Account email: <span className="font-medium">{user.email}</span>
        </div>
      )}
      <button
        type="submit"
        disabled={profileSaving}
        className="rounded-xl bg-[#173c2b] px-5 py-3 font-bold text-white transition hover:bg-[#285c3e] disabled:opacity-60 md:col-span-2 md:justify-self-start"
      >
        {profileSaving
          ? "Saving…"
          : needsProfile
            ? "Create delivery profile"
            : "Save changes"}
      </button>
    </form>
  );

  const renderOrderCard = (order, mode) => {
    const address = getAddress(order.deliveryAddress);
    const isBusy = actionOrderId === order.orderId;
    return (
      <article
        key={order.orderId}
        className="rounded-2xl border border-[#e1e9df] bg-white p-5 shadow-sm transition hover:shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#64806c]">
              Order #{String(order.orderId).slice(-8)}
            </p>
            <h3 className="mt-1 text-lg font-extrabold text-[#183d2b]">
              {order.customerName || "Customer"}
            </h3>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              order.status === "Delivered"
                ? "bg-emerald-100 text-emerald-800"
                : order.status === "Out for Delivery"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-amber-100 text-amber-800"
            }`}
          >
            {order.status}
          </span>
        </div>

        <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#527d5e]" />
            <span>{address || "Delivery address unavailable"}</span>
          </div>
          {order.customerMobile && (
            <a
              href={`tel:${order.customerMobile}`}
              className="flex items-center gap-2 font-semibold text-[#315844] hover:underline"
            >
              <Phone className="h-4 w-4" />
              {order.customerMobile}
            </a>
          )}
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#527d5e]" />
            {formatDate(order.createdAt)}
          </div>
          {order.deliverySlot?.startTime && (
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-[#527d5e]" />
              {order.deliverySlot.startTime}
              {order.deliverySlot.endTime
                ? ` – ${order.deliverySlot.endTime}`
                : ""}
            </div>
          )}
        </div>

        <div className="mt-4 rounded-xl bg-[#f6f8f4] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-[#264b35]">Order items</p>
            <p className="font-black text-[#173c2b]">
              {formatCurrency(order.totalAmount)}
            </p>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            {(order.items || []).map((item, index) => (
              <li key={`${item.productName}-${index}`} className="flex gap-2">
                <span className="font-semibold">{item.quantity}×</span>
                <span>{item.productName || "Product"}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#cbd9cc] px-4 py-2.5 text-sm font-bold text-[#315844] hover:bg-[#f3f7f2]"
            >
              <MapPinned className="h-4 w-4" />
              Open in Maps
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
          {mode === "request" && (
            <button
              disabled={!isAvailable || isBusy}
              onClick={() => handleAcceptOrder(order.orderId)}
              className="rounded-xl bg-[#173c2b] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#285c3e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? "Accepting…" : isAvailable ? "Accept delivery" : "Go online to accept"}
            </button>
          )}
          {mode === "active" && order.status === "Assigned" && (
            <button
              disabled={isBusy}
              onClick={() => handleStartDelivery(order.orderId)}
              className="rounded-xl bg-[#173c2b] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#285c3e] disabled:opacity-50"
            >
              {isBusy ? "Starting…" : "Start delivery"}
            </button>
          )}
          {mode === "active" && order.status === "Out for Delivery" && (
            <button
              disabled={isBusy}
              onClick={() => handleMarkDelivered(order.orderId)}
              className="rounded-xl bg-[#b7d94b] px-4 py-2.5 text-sm font-bold text-[#173c2b] hover:bg-[#c7e765] disabled:opacity-50"
            >
              {isBusy ? "Updating…" : "Mark delivered"}
            </button>
          )}
        </div>
      </article>
    );
  };

  const emptyState = (title, description, Icon) => (
    <div className="rounded-2xl border border-dashed border-[#cbd9cc] bg-white px-6 py-14 text-center">
      <Icon className="mx-auto h-10 w-10 text-[#91a996]" />
      <h3 className="mt-4 text-lg font-extrabold text-[#234630]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8f2] text-[#173c2b]">
      <Toaster position="top-center" richColors closeButton />
      <header className="sticky top-0 z-30 border-b border-[#dbe5d8] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/delivery-boy" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173c2b] text-[#c8e36a]">
              <Bike className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-lg font-black tracking-tight">
                Oatly delivery
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#6b8772]">
                Partner workspace
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={toggleAvailability}
              disabled={needsProfile || isOnDelivery}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-extrabold transition sm:px-4 sm:text-sm ${
                isAvailable
                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              } disabled:opacity-50`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isAvailable ? "bg-emerald-600" : "bg-slate-400"
                }`}
              />
              {availabilityLabel}
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold">{displayName}</p>
              <p className="text-xs text-slate-500">Delivery partner</p>
            </div>
            <button
              onClick={logOut}
              className="inline-flex items-center gap-2 rounded-xl border border-[#dbe5d8] px-3 py-2 text-sm font-bold text-slate-600 hover:bg-[#f4f7f2]"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:px-8 lg:py-8">
        <aside className="lg:sticky lg:top-[88px] lg:h-[calc(100vh-112px)]">
          <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-[#dce6db] bg-white p-2 lg:block lg:space-y-1 lg:overflow-visible">
            {navigation.map((item) => {
              const Icon = item.icon;
              const selected = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition lg:w-full ${
                    selected
                      ? "bg-[#173c2b] text-white"
                      : "text-slate-600 hover:bg-[#f3f7f2] hover:text-[#173c2b]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.id === "requests" && orderRequests.length > 0 && (
                    <span className="ml-auto rounded-full bg-[#b7d94b] px-2 py-0.5 text-xs font-black text-[#173c2b]">
                      {orderRequests.length}
                    </span>
                  )}
                  {item.id === "active" && activeOrders.length > 0 && (
                    <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-xs">
                      {activeOrders.length}
                    </span>
                  )}
                  {item.id === "notifications" &&
                    unreadNotificationCount > 0 && (
                      <span className="ml-auto rounded-full bg-rose-100 px-2 py-0.5 text-xs font-black text-rose-800">
                        {unreadNotificationCount}
                      </span>
                    )}
                </button>
              );
            })}
            <div className="hidden border-t border-[#e6ece4] pt-3 lg:block">
              <Link
                to="/"
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-500 hover:bg-[#f3f7f2] hover:text-[#173c2b]"
              >
                <ArrowUpRight className="h-4 w-4" />
                Storefront
              </Link>
            </div>
          </nav>
          <div className="mt-4 hidden rounded-2xl bg-[#173c2b] p-5 text-white lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c8e36a]">
              Delivery tip
            </p>
            <p className="mt-2 text-sm leading-6 text-white/80">
              Keep your availability current so the team can assign orders to
              you.
            </p>
          </div>
        </aside>

        <main className="min-w-0">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6b8772]">
                Delivery partner
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                {sectionTitles[section]}
              </h1>
            </div>
            <button
              onClick={refreshDashboard}
              disabled={refreshing || needsProfile}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cbd9cc] bg-white px-4 py-2.5 text-sm font-bold text-[#315844] transition hover:bg-[#f3f7f2] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {error && !needsProfile && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {needsProfile ? (
            <section className="rounded-3xl border border-[#dce6db] bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eff5e9] text-[#315844]">
                  <Bike className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="text-xl font-black">
                    Finish setting up your delivery profile
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                    Add your contact and vehicle details to activate your
                    delivery workspace. Your profile is linked to your signed-in
                    delivery account.
                  </p>
                </div>
              </div>
              {error && (
                <p role="alert" className="mb-4 text-sm font-medium text-rose-700">
                  {error}
                </p>
              )}
              {profileEditor}
            </section>
          ) : section === "overview" ? (
            <div className="space-y-6">
              <section className="overflow-hidden rounded-3xl bg-[#173c2b] p-6 text-white sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div className="max-w-xl">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c8e36a]">
                      Good day, {displayName.split(" ")[0]}
                    </p>
                    <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                      Let’s get deliveries moving.
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-white/75">
                      Review new requests, manage your active route, and keep
                      customers up to date.
                    </p>
                  </div>
                  <button
                    onClick={toggleAvailability}
                    disabled={isOnDelivery}
                    className={`rounded-xl px-5 py-3 text-sm font-black transition ${
                      isAvailable
                        ? "bg-white/10 text-white hover:bg-white/20"
                        : "bg-[#b7d94b] text-[#173c2b] hover:bg-[#c7e765]"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {isOnDelivery
                      ? "On delivery"
                      : isAvailable
                        ? "Go offline"
                        : "Go online"}
                  </button>
                </div>
              </section>

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "New requests",
                    value: orderRequests.length,
                    icon: Package,
                    color: "bg-amber-100 text-amber-800",
                  },
                  {
                    label: "Active deliveries",
                    value: activeOrders.length,
                    icon: Truck,
                    color: "bg-blue-100 text-blue-800",
                  },
                  {
                    label: "Completed deliveries",
                    value: earnings?.totalDeliveries ?? deliveryProfile.totalDeliveries ?? deliveredOrders.length,
                    icon: CheckCircle2,
                    color: "bg-emerald-100 text-emerald-800",
                  },
                  {
                    label: "Total earnings",
                    value: formatCurrency(
                      earnings?.totalEarnings ?? deliveryProfile.earnings,
                    ),
                    icon: CircleDollarSign,
                    color: "bg-lime-100 text-lime-800",
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <article
                      key={stat.label}
                      className="rounded-2xl border border-[#e1e9df] bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="text-xs font-semibold text-slate-400">
                          All time
                        </span>
                      </div>
                      <p className="mt-4 text-2xl font-black text-[#173c2b]">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">{stat.label}</p>
                    </article>
                  );
                })}
              </section>

              <section className="rounded-2xl border border-[#e1e9df] bg-white p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black">Your current route</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {activeOrders.length
                        ? "Continue with your assigned delivery."
                        : "Your active deliveries will appear here."}
                    </p>
                  </div>
                  <button
                    onClick={() => setSection("active")}
                    className="text-sm font-bold text-[#315844] hover:underline"
                  >
                    View all
                  </button>
                </div>
                {activeOrders.length ? (
                  <div className="grid gap-4 xl:grid-cols-2">
                    {activeOrders.slice(0, 2).map((order) =>
                      renderOrderCard(order, "active"),
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#f6f8f4] p-5 text-sm leading-6 text-slate-600">
                    New orders are processed and assigned by the store team.
                    Keep your account online to be available for assignments.
                  </div>
                )}
              </section>
            </div>
          ) : section === "requests" ? (
            <section className="space-y-4">
              {!isAvailable && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  You are offline. Go online before accepting a delivery
                  request.
                </div>
              )}
              {orderRequests.length
                ? orderRequests.map((order) => renderOrderCard(order, "request"))
                : emptyState(
                    "No delivery requests right now",
                    "Paid orders awaiting a delivery partner will appear here. Orders being prepared are assigned by the store team once they are ready.",
                    Package,
                  )}
            </section>
          ) : section === "active" ? (
            <section className="grid gap-4 xl:grid-cols-2">
              {activeOrders.length
                ? activeOrders.map((order) => renderOrderCard(order, "active"))
                : emptyState(
                    "No active deliveries",
                    "When an order is assigned to you, you’ll find its customer details, address, and delivery actions here.",
                    Truck,
                  )}
            </section>
          ) : section === "history" ? (
            <section className="grid gap-4 xl:grid-cols-2">
              {deliveredOrders.length
                ? deliveredOrders.map((order) =>
                    renderOrderCard(order, "history"),
                  )
                : emptyState(
                    "No completed deliveries yet",
                    "Orders you successfully deliver will be listed here.",
                    PackageCheck,
                  )}
            </section>
          ) : section === "notifications" ? (
            <section className="rounded-2xl border border-[#e1e9df] bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black">Delivery updates</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Important account and order notifications.
                  </p>
                </div>
                {unreadNotificationCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-sm font-bold text-[#315844] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length ? (
                <div className="divide-y divide-[#e8eee6]">
                  {notifications.map((notification) => (
                    <article
                      key={notification._id}
                      className={`flex items-start justify-between gap-4 py-4 ${
                        notification.isRead ? "" : "rounded-xl bg-[#f7faef] px-3"
                      }`}
                    >
                      <div>
                        <h3 className="font-bold">{notification.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-slate-600">
                          {notification.message}
                        </p>
                        <time className="mt-2 block text-xs text-slate-400">
                          {formatDate(notification.createdAt)}
                        </time>
                      </div>
                      {!notification.isRead && (
                        <button
                          onClick={() => markNotificationRead(notification._id)}
                          className="shrink-0 text-xs font-bold text-[#315844] hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                emptyState(
                  "You’re all caught up",
                  "Order and account updates will show up here.",
                  Bell,
                )
              )}
            </section>
          ) : section === "account" ? (
            <section className="rounded-3xl border border-[#dce6db] bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff5e9] text-[#315844]">
                  <UserRound className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="text-xl font-black">Partner details</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Keep your contact and vehicle information up to date.
                  </p>
                </div>
              </div>
              {profileEditor}
            </section>
          ) : null}
        </main>
      </div>
      <footer className="border-t border-[#dbe5d8] bg-white px-4 py-5 text-center text-xs text-slate-500">
        Oatly delivery partner workspace · Need help? Contact your store
        administrator.
      </footer>
    </div>
  );
}

export default DeliveryBoyDashboard;
