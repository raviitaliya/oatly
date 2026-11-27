// Checkout.jsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useProductStore } from "../store/Store";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-hot-toast";
import Oatme from "../assets/ProductSvg/Oatme.svg";
import animation from "../assets/ProductSvg/animation.svg";
import ProductCard from "./ProductCard";
import OatlyTv from "@/components/OatlyTv";
import Footer from "@/components/Footer";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import Error from "./Error";

const Checkout = () => {
  const navigate = useNavigate();
  const {
    cart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    placeOrder,
    loading,
    error,
    random,
    randomProduct,
    user,
    addresses,
    deliveryZones,
    selectedAddressId,
    fetchAddresses,
    fetchDeliveryZones,
    createAddress,
    deleteAddress,
    setSelectedAddressId,
  } = useProductStore();
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressDraft, setAddressDraft] = useState({
    label: "home",
    fullName: "",
    mobile: "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    country: "India",
    zipcode: "",
    isDefault: false,
  });

  const totalAmount = cart
    .reduce((sum, item) => sum + item.totalPrice, 0)
    .toFixed(2);
  const selectedAddress = addresses.find(
    (address) => address._id === selectedAddressId
  );
  const checkoutAddress =
    selectedAddress ||
    (user?.zipcode
      ? {
          address1: user.address1,
          address2: user.address2,
          city: user.city,
          state: user.state,
          country: user.country,
          zipcode: user.zipcode,
        }
      : null);
  const checkoutPincode = String(checkoutAddress?.zipcode || "").replace(
    /\s/g,
    "",
  );
  const deliveryZone = deliveryZones.find((zone) =>
    zone.pincodes?.some(
      (pincode) => String(pincode).replace(/\s/g, "") === checkoutPincode,
    ),
  );
  const minimumOrderAmount = Number(deliveryZone?.minOrderAmount || 0);
  const meetsMinimumOrder = Number(totalAmount) >= minimumOrderAmount;
  const deliveryCharge = deliveryZone
    ? deliveryZone.freeDeliveryAbove != null &&
      Number(totalAmount) >= Number(deliveryZone.freeDeliveryAbove)
      ? 0
      : Number(deliveryZone.deliveryCharge || 0)
    : null;

  const handleNavigate = (path) => {
    navigate(path);
  };

  const handleSaveAddress = async (event) => {
    event.preventDefault();
    try {
      await createAddress({
        ...addressDraft,
        isDefault: addresses.length === 0 || addressDraft.isDefault,
      });
      setShowAddressForm(false);
      setAddressDraft({
        label: "home",
        fullName: "",
        mobile: "",
        address1: "",
        address2: "",
        city: "",
        state: "",
        country: "India",
        zipcode: "",
        isDefault: false,
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not save this address"
      );
    }
  };

  const handlePlaceOrder = async () => {
    try {
      const paymentSuccess = await placeOrder(selectedAddressId);
      if (paymentSuccess) {
        toast.success("Order placed successfully!", {
          duration: 3000,
          style: { background: "#4CAF50", color: "white" },
        });
        navigate("/my-orders");
      }
    } catch (err) {
      toast.error(err.message || "Failed to place order", {
        duration: 3000,
      });
    }
  };

  useEffect(() => {
    if (user && random.length === 0) {
      randomProduct();
    }
  }, [user, random, randomProduct]);

  useEffect(() => {
    if (user) {
      fetchAddresses().catch((error) =>
        toast.error(
          error.response?.data?.message || "Could not load saved addresses"
        )
      );
      fetchDeliveryZones().catch((error) =>
        toast.error(
          error.response?.data?.message || "Could not load delivery areas"
        )
      );
    }
  }, [user, fetchAddresses, fetchDeliveryZones]);

  if (cart.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="min-h-screen flex items-center justify-center bg-gray-100 px-4"
      >
        <div className="bg-white rounded-lg shadow-lg p-6 text-center">
          <h2 className="text-2xl font-bold font-font1 mb-4">
            Your Cart is Empty
          </h2>
          <button
            onClick={() => navigate("/our-products")}
            className="px-4 py-2 text-black bg-[#c8c8c8] hover:bg-[#ebe5e5] rounded-full transition-colors duration-300 font-font2"
          >
            Continue Shopping
          </button>
        </div>
      </motion.div>
    );
  }

  return user ? (
    <div className="bg-gray-100">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="bg-gray-100 py-8 px-4 sm:px-6 lg:px-8 min-h-screen"
      >
        <div className="max-w-5xl mx-auto">
          <Breadcrumb className="mb-6 font-font2">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink as={Link} to="/">
                  Home
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink onClick={() => handleNavigate("/our-products")}>
                  Products
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink>Checkout</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <h2 className="text-3xl font-bold text-gray-800 font-font1 mb-8">
            Checkout
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <section className="bg-white rounded-lg shadow-md p-5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h3 className="text-xl font-semibold font-font1">
                    Delivery address
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm((open) => !open)}
                    className="underline underline-offset-4 font-font2"
                  >
                    {showAddressForm ? "Close" : "Add address"}
                  </button>
                </div>
                {addresses.length > 0 ? (
                  <div className="space-y-3">
                    {addresses.map((address) => (
                      <div
                        key={address._id}
                        className="flex items-start gap-3 border border-black/15 rounded p-3"
                      >
                        <input
                          type="radio"
                          name="deliveryAddress"
                          checked={selectedAddressId === address._id}
                          onChange={() => setSelectedAddressId(address._id)}
                          aria-label={`Deliver to ${address.address1}`}
                          className="mt-1"
                        />
                        <div className="flex-1 font-font2 text-sm">
                          <p className="font-semibold">
                            {address.fullName || user?.name}{" "}
                            {address.isDefault && "(Default)"}
                          </p>
                          <p>
                            {address.address1}
                            {address.address2 ? `, ${address.address2}` : ""}
                          </p>
                          <p>
                            {address.city}, {address.state} {address.zipcode}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteAddress(address._id)}
                          className="text-sm text-red-600 underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : checkoutAddress ? (
                  <div className="border border-black/15 rounded p-3 font-font2 text-sm">
                    <p>{checkoutAddress.address1}</p>
                    <p>
                      {checkoutAddress.city}, {checkoutAddress.state}{" "}
                      {checkoutAddress.zipcode}
                    </p>
                    <p className="text-gray-500">
                      Using the address saved on your account.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 font-font2">
                    Add a delivery address to continue.
                  </p>
                )}
                {showAddressForm && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4"
                  >
                    {[
                      ["fullName", "Full name"],
                      ["mobile", "Mobile"],
                      ["address1", "Address line 1"],
                      ["address2", "Address line 2 (optional)"],
                      ["city", "City"],
                      ["state", "State"],
                      ["zipcode", "Pincode"],
                      ["country", "Country"],
                    ].map(([name, label]) => (
                      <label key={name} className="font-font2 text-sm">
                        {label}
                        <input
                          name={name}
                          required={!["address2"].includes(name)}
                          value={addressDraft[name]}
                          onChange={(event) =>
                            setAddressDraft((current) => ({
                              ...current,
                              [name]: event.target.value,
                            }))
                          }
                          className="mt-1 w-full border border-gray-300 rounded px-3 py-2"
                        />
                      </label>
                    ))}
                    <label className="flex items-center gap-2 font-font2 text-sm sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={addressDraft.isDefault}
                        onChange={(event) =>
                          setAddressDraft((current) => ({
                            ...current,
                            isDefault: event.target.checked,
                          }))
                        }
                      />
                      Make this my default address
                    </label>
                    <button
                      type="submit"
                      className="sm:col-span-2 px-4 py-2 bg-black text-white rounded font-font2"
                    >
                      Save address
                    </button>
                  </form>
                )}
                {checkoutAddress && !deliveryZone && (
                  <p className="mt-3 text-sm text-red-600 font-font2">
                    Delivery is not available for this pincode.
                  </p>
                )}
                {deliveryZone && !meetsMinimumOrder && (
                  <p className="mt-3 text-sm text-red-600 font-font2">
                    The minimum order for delivery is ₹{minimumOrderAmount.toFixed(2)}.
                  </p>
                )}
              </section>

              <AnimatePresence>
                {cart.map((item) => (
                  <motion.div
                    key={item.cartItemId || item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="bg-white rounded-lg shadow-md p-4 flex gap-4 relative"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-24 h-24 object-cover rounded-md"
                    />
                    <img
                      src={Oatme}
                      alt="Oatme decoration"
                      className="w-12 absolute top-2 right-2"
                    />
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold font-font1">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-font2">₹</span>
                        <span className="text-xl font-font2">{item.price}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="w-28 border border-black/30 rounded flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(item.id)}
                            disabled={item.quantity <= 1}
                            className="px-3 text-2xl font-bold font-font2 disabled:opacity-50"
                          >
                            -
                          </button>
                          <span className="font-font2">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => increaseQuantity(item.id)}
                            disabled={
                              Number(item.stock || 0) < 1 ||
                              item.quantity >= Number(item.stock || 0)
                            }
                            className="px-3 text-2xl font-font2 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 font-medium font-font2">
                        Total: ₹{item.totalPrice.toFixed(2)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="mt-2 text-red-600 hover:text-red-800 text-sm font-font2 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
                <h3 className="text-xl font-semibold font-font1 mb-4">
                  Order Summary
                </h3>
                <div className="space-y-2">
                  <p className="flex justify-between font-font2">
                    <span>Items:</span>
                    <span>
                      {cart.reduce((count, item) => count + item.quantity, 0)}
                    </span>
                  </p>
                  <p className="flex justify-between font-font2">
                    <span>Subtotal estimate:</span>
                    <span>₹{totalAmount}</span>
                  </p>
                  <p className="flex justify-between font-font2">
                    <span>Delivery:</span>
                    <span>
                      {deliveryCharge === null
                        ? "Check pincode"
                        : deliveryCharge === 0
                        ? "Free"
                        : `₹${deliveryCharge.toFixed(2)}`}
                    </span>
                  </p>
                  <p className="flex justify-between font-semibold font-font2">
                    <span>Estimated total:</span>
                    <span>
                      {deliveryCharge === null
                        ? "—"
                        : `₹${(Number(totalAmount) + deliveryCharge).toFixed(2)}`}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 font-font2">
                    Final price and stock are confirmed by the server at checkout.
                  </p>
                </div>

                {error && (
                  <p className="text-red-500 mt-2 text-sm font-font2">
                    {error}
                  </p>
                )}

                <button
                  onClick={handlePlaceOrder}
                  disabled={loading || !deliveryZone || !meetsMinimumOrder}
                  className="w-full mt-6 py-3 text-black rounded-full bg-[#c8c8c8] hover:bg-[#ebe5e5] transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center font-font2"
                >
                  {loading ? (
                    <svg
                      className="animate-spin h-5 w-5 mr-2"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                  ) : null}
                  {loading ? "Processing..." : "Place Order"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      <section className="mt-8 bg-gray-100">
        <img src={animation} alt="Animation" className="w-full" />
      </section>
      <section className="mt-16 bg-gray-100">
        <h1 className="text-[32px] sm:text-[40px] md:text-[52px] font-bold font-font1 mb-4 text-center">
          Our Popular Products
        </h1>
        {random.length === 0 ? (
          <p className="text-center text-gray-500">Loading products...</p>
        ) : (
          <div className="flex flex-wrap justify-center gap-14">
            {random.map((product) => (
              <Link
                key={product._id}
                to={`/our-products/${product.category
                  .replace(/\s+/g, "-")
                  .toLowerCase()}/${product._id}`}
              >
                <ProductCard
                  imageUrl={product.image}
                  price={product.price}
                  name={product.productname}
                />
              </Link>
            ))}
          </div>
        )}
      </section>

      <OatlyTv />
      <Footer />
    </div>
  ) : (
    <Error msg="Only Logged In Users Can Access This Page..." />
  );
};

export default Checkout;
