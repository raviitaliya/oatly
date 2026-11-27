import  { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Package,
  PlusCircle,
  Truck,
  Trash2,
  Lock,
  Unlock,
  ShoppingCart,
  Clock,
  Truck as TruckIcon,
  CheckCircle,
  MapPin,
  LogOut,
  Star,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminStore } from "@/store/userAdminStore";
import useAuthStore from "@/store/authStore";
import { useToast } from "@/hooks/use-toast";
import { Bar, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

const optionalNumber = z.preprocess(
  (value) => (value === "" || value == null ? undefined : Number(value)),
  z.number().min(0, "Must be zero or greater").optional(),
);

const formSchema = z.object({
  name: z.string().trim().min(2, "Product name is required"),
  slug: z.string().trim().optional(),
  sku: z.string().trim().optional(),
  brand: z.string().trim().min(1, "Brand is required"),
  category: z.string().min(2, "Category is required"),
  subcategory: z.string().trim().optional(),
  shortDescription: z.string().trim().optional(),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
  barcode: z.string().trim().optional(),
  mrp: z.coerce.number().positive("MRP must be greater than zero"),
  sellingPrice: z.coerce.number().positive("Selling price must be greater than zero"),
  taxRate: z.coerce.number().min(0, "Tax rate cannot be negative"),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  lowStockThreshold: z.coerce
    .number()
    .int()
    .min(0, "Low-stock threshold cannot be negative"),
  unit: z.string().trim().min(1, "Unit is required"),
  netQuantity: z.string().trim().optional(),
  weight: optionalNumber,
  ingredients: z.string().optional(),
  allergens: z.string().optional(),
  shelfLife: z.string().trim().optional(),
  storageInstructions: z.string().trim().optional(),
  manufacturingInfo: z.string().trim().optional(),
  expiryInfo: z.string().trim().optional(),
  nutrition: z.object({
    energyKcal: optionalNumber,
    fat: optionalNumber,
    saturatedFat: optionalNumber,
    carbohydrates: optionalNumber,
    sugars: optionalNumber,
    fibre: optionalNumber,
    protein: optionalNumber,
    salt: optionalNumber,
  }),
  isVegan: z.boolean(),
  isOrganic: z.boolean(),
  isFeatured: z.boolean(),
  isBestseller: z.boolean(),
  isNew: z.boolean(),
  isActive: z.boolean(),
  heading1: z.string().trim().min(2, "First content heading is required"),
  desription1: z
    .string()
    .trim()
    .min(10, "First content section must be at least 10 characters"),
  heading2: z.string().trim().min(2, "Second content heading is required"),
  desription2: z
    .string()
    .trim()
    .min(10, "Second content section must be at least 10 characters"),
  qustion1: z.string().trim().min(2, "FAQ question is required"),
  answer1: z.string().trim().min(2, "FAQ answer is required"),
  seoTitle: z.string().trim().optional(),
  seoDescription: z.string().trim().optional(),
  seoKeywords: z.string().optional(),
});

const productCategories = [
  "Oat Drink",
  "Chilled Oat Drinks",
  "Cooking",
  "Spread",
  "Oatgurt",
  "Ice Cream",
  "Soft Serve",
];

const emptyDeliveryZoneDraft = {
  name: "",
  pincodes: "",
  deliveryCharge: "0",
  minOrderAmount: "0",
  freeDeliveryAbove: "",
  estimatedMinutes: "",
  isActive: true,
};

function ProductFormField({
  control,
  name,
  label,
  placeholder,
  type = "text",
  multiline = false,
  min,
  step,
  rows = 4,
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {multiline ? (
              <Textarea
                rows={rows}
                placeholder={placeholder}
                {...field}
                value={field.value ?? ""}
              />
            ) : (
              <Input
                type={type}
                min={min}
                step={step}
                placeholder={placeholder}
                {...field}
                value={field.value ?? ""}
              />
            )}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ProductFlagField({ control, name, label, description }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex items-start gap-3 rounded-lg border p-3">
          <FormControl>
            <input
              type="checkbox"
              checked={Boolean(field.value)}
              onChange={(event) => field.onChange(event.target.checked)}
              className="mt-1 h-4 w-4 accent-primary"
            />
          </FormControl>
          <div className="space-y-1">
            <FormLabel className="cursor-pointer">{label}</FormLabel>
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        </FormItem>
      )}
    />
  );
}

ProductFormField.propTypes = {
  control: PropTypes.object.isRequired,
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  type: PropTypes.string,
  multiline: PropTypes.bool,
  min: PropTypes.string,
  step: PropTypes.string,
  rows: PropTypes.number,
};

ProductFlagField.propTypes = {
  control: PropTypes.object.isRequired,
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  description: PropTypes.string,
};

function AdminDashboard() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const {
    addProduct,
    updateProductStock,
    fetchUsers,
    users,
    deleteUser,
    toggleBlockUser,
    fetchDeliveryBoys,
    deliveryBoys,
    deleteDeliveryBoy,
    toggleBlockDeliveryBoy,
    fetchOrders,
    orders,
    fetchReviews,
    reviews,
    moderateReview,
    updateOrderStatus,
    assignDeliveryBoy,
    deliveryZones,
    deliveryZonesLoading,
    deliveryZoneSaving,
    fetchDeliveryZones,
    saveDeliveryZone,
    loading,
    error,
    fetchDashboardStats,
    startRealtimeUpdates,
    dashboardStats,
    salesData,
    deliveryData,
    recentActivity,
    products,
    deleteProduct,
    fetchProducts,
  } = useAdminStore();
  const [activeSection, setActiveSection] = useState("dashboard");
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [image, setImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [imageError, setImageError] = useState("");
  const [stockDrafts, setStockDrafts] = useState({});
  const [deliveryZoneDraft, setDeliveryZoneDraft] = useState(
    emptyDeliveryZoneDraft,
  );
  const [editingDeliveryZoneId, setEditingDeliveryZoneId] = useState(null);
  const { toast } = useToast();

  const handleSaveStock = async (product) => {
    const stock = Number(stockDrafts[product._id] ?? product.stock ?? 0);
    if (await updateProductStock(product._id, stock)) {
      setStockDrafts((drafts) => {
        const nextDrafts = { ...drafts };
        delete nextDrafts[product._id];
        return nextDrafts;
      });
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (logoutError) {
      toast({
        title: "Unable to log out",
        description: logoutError.response?.data?.message || logoutError.message,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    // Fetch initial dashboard data
    fetchDashboardStats();
    startRealtimeUpdates();

    // Fetch data based on active section
    if (activeSection === "users") fetchUsers();
    if (activeSection === "delivery-boys") fetchDeliveryBoys();
    if (activeSection === "orders") fetchOrders();
    if (activeSection === "reviews") fetchReviews();
    if (activeSection === "products") fetchProducts();
    if (activeSection === "delivery-zones") fetchDeliveryZones();
  }, [
    activeSection,
    fetchUsers,
    fetchDeliveryBoys,
    fetchDeliveryZones,
    fetchOrders,
    fetchReviews,
    fetchProducts,
    fetchDashboardStats,
    startRealtimeUpdates,
  ]);

  const resetDeliveryZoneDraft = () => {
    setDeliveryZoneDraft({ ...emptyDeliveryZoneDraft });
    setEditingDeliveryZoneId(null);
  };

  const handleSaveDeliveryZone = async (event) => {
    event.preventDefault();
    const payload = {
      ...deliveryZoneDraft,
      name: deliveryZoneDraft.name.trim(),
      pincodes: deliveryZoneDraft.pincodes
        .split(/[,\r\n;]+/)
        .map((pincode) => pincode.trim())
        .filter(Boolean),
      deliveryCharge: Number(deliveryZoneDraft.deliveryCharge || 0),
      minOrderAmount: Number(deliveryZoneDraft.minOrderAmount || 0),
      freeDeliveryAbove:
        deliveryZoneDraft.freeDeliveryAbove === ""
          ? undefined
          : Number(deliveryZoneDraft.freeDeliveryAbove),
      estimatedMinutes:
        deliveryZoneDraft.estimatedMinutes === ""
          ? undefined
          : Number(deliveryZoneDraft.estimatedMinutes),
    };

    if (await saveDeliveryZone(editingDeliveryZoneId, payload)) {
      resetDeliveryZoneDraft();
    }
  };

  const handleEditDeliveryZone = (zone) => {
    setEditingDeliveryZoneId(zone._id);
    setDeliveryZoneDraft({
      name: zone.name,
      pincodes: (zone.pincodes || []).join("\n"),
      deliveryCharge: String(zone.deliveryCharge ?? 0),
      minOrderAmount: String(zone.minOrderAmount ?? 0),
      freeDeliveryAbove:
        zone.freeDeliveryAbove == null ? "" : String(zone.freeDeliveryAbove),
      estimatedMinutes:
        zone.estimatedMinutes == null ? "" : String(zone.estimatedMinutes),
      isActive: zone.isActive !== false,
    });
  };

  const handleToggleDeliveryZone = async (zone) => {
    await saveDeliveryZone(zone._id, {
      name: zone.name,
      pincodes: zone.pincodes || [],
      deliveryCharge: zone.deliveryCharge ?? 0,
      minOrderAmount: zone.minOrderAmount ?? 0,
      freeDeliveryAbove: zone.freeDeliveryAbove,
      estimatedMinutes: zone.estimatedMinutes,
      isActive: !zone.isActive,
    });
  };

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      slug: "",
      sku: "",
      brand: "Plant Milk Store",
      category: "",
      subcategory: "",
      shortDescription: "",
      description: "",
      barcode: "",
      mrp: "",
      sellingPrice: "",
      taxRate: 0,
      stock: 0,
      lowStockThreshold: 10,
      unit: "piece",
      netQuantity: "",
      weight: "",
      ingredients: "",
      allergens: "",
      shelfLife: "",
      storageInstructions: "",
      manufacturingInfo: "",
      expiryInfo: "",
      nutrition: {
        energyKcal: "",
        fat: "",
        saturatedFat: "",
        carbohydrates: "",
        sugars: "",
        fibre: "",
        protein: "",
        salt: "",
      },
      isVegan: true,
      isOrganic: false,
      isFeatured: false,
      isBestseller: false,
      isNew: true,
      isActive: true,
      heading1: "",
      desription1: "",
      heading2: "",
      desription2: "",
      qustion1: "",
      answer1: "",
      seoTitle: "",
      seoDescription: "",
      seoKeywords: "",
    },
  });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file && !file.type.startsWith("image/")) {
      setImage(null);
      setImageError("Choose an image file.");
      return;
    }
    setImage(file);
    setImageError(file ? "" : "A primary product image is required.");
  };

  const handleGalleryChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.some((file) => !file.type.startsWith("image/"))) {
      setGalleryImages([]);
      toast({
        title: "Invalid gallery file",
        description: "Gallery files must all be images.",
        variant: "destructive",
      });
      return;
    }
    if (files.length > 10) {
      setGalleryImages([]);
      toast({
        title: "Too many gallery images",
        description: "You can upload up to 10 additional images.",
        variant: "destructive",
      });
      return;
    }
    setGalleryImages(files);
  };
  

  const onSubmit = async (data) => {
    if (!image) {
      setImageError("A primary product image is required.");
      return;
    }

    const splitValues = (value) =>
      value
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean);
    const nutrition = Object.fromEntries(
      Object.entries(data.nutrition).filter(([, value]) => value !== ""),
    );
    const payload = {
      ...data,
      ingredients: splitValues(data.ingredients || ""),
      allergens: splitValues(data.allergens || ""),
      nutrition,
      seo: {
        title: data.seoTitle,
        description: data.seoDescription,
        keywords: splitValues(data.seoKeywords || ""),
      },
    };

    const success = await addProduct(payload, image, galleryImages);
    if (success) {
      form.reset();
      setImage(null);
      setGalleryImages([]);
      setImageError("");
      setShowAddProductForm(false);
    }
  };

  const pendingOrders = orders.filter((order) =>
    ["Pending Payment", "Pending", "Confirmed"].includes(order.status)
  );
  const activeOrders = orders.filter((order) =>
    ["Processing", "Packed"].includes(order.status)
  );
  const outForDeliveryOrders = orders.filter(
    (order) => ["Assigned", "Out for Delivery"].includes(order.status)
  );
  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  );

  console.log(products);
  const renderDashboard = () => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-6 p-6"
            >
              {/* Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 text-muted-foreground"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                </CardHeader>
                <CardContent>
            <div className="text-2xl font-bold">
              ₹{dashboardStats.totalRevenue.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              +20.1% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Delivery Partners</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"
              />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardStats.activeDeliveryPartners}
            </div>
            <p className="text-xs text-muted-foreground">
              Currently active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Orders</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardStats.activeOrders}
            </div>
            <p className="text-xs text-muted-foreground">
              +180.1% from last hour
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardStats.totalUsers}
            </div>
            <p className="text-xs text-muted-foreground">
              +19% from last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Sales Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <Bar data={salesData} options={{
              responsive: true,
              plugins: {
                legend: { position: 'top' },
                title: {
                  display: true,
                  text: 'Monthly Sales Data'
                }
              }
            }} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Delivery Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <Line data={deliveryData} options={{
              responsive: true,
              plugins: {
                legend: { position: 'top' },
                title: {
                  display: true,
                  text: 'Weekly Delivery Trends'
                }
              }
            }} />
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Section */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="orders" className="w-full">
            <TabsList>
              <TabsTrigger value="orders">Recent Orders</TabsTrigger>
              <TabsTrigger value="delivery">Top Delivery Partners</TabsTrigger>
            </TabsList>
            <TabsContent value="orders">
              <div className="space-y-4">
                {recentActivity.orders.map(order => (
                  <div key={order._id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">Order #{order.razorpayOrderId}</p>
                      <p className="text-sm text-gray-500">
                        {order.items.length} items • ₹{order.totalAmount.toLocaleString()}
                      </p>
                    </div>
                    <Badge className={
                      order.status === "Delivered" ? "bg-green-100 text-green-800" :
                      order.status === "Processing" ? "bg-blue-100 text-blue-800" :
                      "bg-yellow-100 text-yellow-800"
                    }>
                      {order.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="delivery">
              <div className="space-y-4">
                {loading ? (
                  <div className="flex justify-center p-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                  </div>
                ) : recentActivity.topDeliveryPartners?.length === 0 ? (
                  <p className="text-gray-500 text-center p-4">No top performers found</p>
                ) : (
                  recentActivity.topDeliveryPartners?.map(partner => (
                    <div key={partner._id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">
                          {partner?.deliveryBoy?.fullName || partner?.name || 'Unknown Partner'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {partner?.totalDeliveries || 0} deliveries • ₹{(partner?.totalEarnings || 0).toLocaleString()} earned
                        </p>
                      </div>
                      <Badge className="bg-blue-100 text-blue-800">
                        Top Performer
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </motion.div>
  );

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg flex flex-col">
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Admin Dashboard</h2>
              <p className="text-sm text-gray-600">Manage your platform</p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </Button>
          </div>
        </div>
        <Separator />
        <ScrollArea className="flex-1">
          <div className="space-y-1 p-2">
            <Button
              variant={activeSection === "dashboard" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("dashboard")}
            >
              <User className="mr-2 h-4 w-4" />
              Dashboard
            </Button>
            <Button
              variant={activeSection === "products" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("products")}
            >
              <Package className="mr-2 h-4 w-4" />
              Products
            </Button>
            <Button
              variant={activeSection === "add-product" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("add-product")}
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Product
            </Button>
            <Button
              variant={activeSection === "users" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("users")}
            >
              <User className="mr-2 h-4 w-4" />
              Users
            </Button>
            <Button
              variant={activeSection === "delivery-boys" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("delivery-boys")}
            >
              <Truck className="mr-2 h-4 w-4" />
              Delivery Boys
            </Button>
            <Button
              variant={activeSection === "delivery-zones" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("delivery-zones")}
            >
              <MapPin className="mr-2 h-4 w-4" />
              Delivery Zones
            </Button>
            <Button
              variant={activeSection === "orders" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("orders")}
            >
              <ShoppingCart className="mr-2 h-4 w-4" />
              Orders
            </Button>
            <Button
              variant={activeSection === "reviews" ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveSection("reviews")}
            >
              <Star className="mr-2 h-4 w-4" />
              Reviews
            </Button>
            <Separator className="my-2" />
          </div>
        </ScrollArea>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-gray-100">
        <div className="p-6">
          <h1 className="text-3xl font-bold mb-6">
            {activeSection === "dashboard" && "Admin Dashboard"}
            {activeSection === "products" && "Products"}
            {activeSection === "add-product" && "Add New Product"}
            {activeSection === "users" && "Manage Users"}
            {activeSection === "delivery-boys" && "Manage Delivery Boys"}
            {activeSection === "delivery-zones" && "Manage Delivery Zones"}
            {activeSection === "orders" && "Manage Orders"}
            {activeSection === "reviews" && "Moderate Reviews"}
          </h1>

          {loading && (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary"></div>
            </div>
          )}
          {error && (
            <Card className="mb-6 border-red-200 bg-red-50">
              <CardContent className="p-4">
                <p className="text-red-500">{error}</p>
              </CardContent>
            </Card>
          )}

          {activeSection === "dashboard" && !loading && renderDashboard()}

          {activeSection === "products" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Products</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => (
                      <Card key={product._id} className="overflow-hidden">
                        <div className="aspect-w-16 aspect-h-9">
                          <img
                            src={product.image}
                            alt={product.productname}
                            className="object-cover w-full  object-center"
                          />
                        </div>
                        <CardContent className="p-4">
                          <div className="space-y-2">
                            <h3 className="font-semibold text-lg">{product.productname}</h3>
                            <p className="text-sm text-gray-500">{product.category}</p>
                            <p className="text-sm text-gray-600 line-clamp-2">{product.desription}</p>
                            <div className="flex items-center gap-2">
                              <label
                                htmlFor={`stock-${product._id}`}
                                className="text-sm font-medium"
                              >
                                Stock
                              </label>
                              <Input
                                id={`stock-${product._id}`}
                                type="number"
                                min="0"
                                step="1"
                                value={
                                  stockDrafts[product._id] ??
                                  product.stock ??
                                  0
                                }
                                onChange={(event) =>
                                  setStockDrafts((drafts) => ({
                                    ...drafts,
                                    [product._id]: event.target.value,
                                  }))
                                }
                                className="w-24"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleSaveStock(product)}
                                disabled={
                                  !Number.isSafeInteger(
                                    Number(
                                      stockDrafts[product._id] ??
                                        product.stock ??
                                        0,
                                    ),
                                  ) ||
                                  Number(
                                    stockDrafts[product._id] ??
                                      product.stock ??
                                      0,
                                  ) < 0 ||
                                  Number(
                                    stockDrafts[product._id] ??
                                      product.stock ??
                                      0,
                                  ) === Number(product.stock ?? 0)
                                }
                              >
                                Save
                              </Button>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="font-bold">₹{product.price}</span>
                              <div className="flex space-x-2">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      disabled={loading}
                                    >
                                      Deactivate
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This action will deactivate &quot;{product.productname}&quot; and hide it from the storefront.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteProduct(product._id)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Add Product Section */}
          {activeSection === "add-product" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="shadow-lg">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <CardTitle>Product catalog</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Add product details, pricing, inventory, and storefront content.
                      </p>
                    </div>
                    <Button onClick={() => setShowAddProductForm(true)}>
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Create product
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4">
                    <p className="text-sm font-medium">Catalog fields</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Complete product identity, descriptions, and category.
                    </p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-sm font-medium">Pricing & inventory</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Set selling price, available stock, and low-stock threshold.
                    </p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <p className="text-sm font-medium">Storefront details</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Add images, product information, nutrition, and search metadata.
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground md:col-span-3">
                    Products with zero stock will appear as out of stock on the storefront.
                  </p>
                </CardContent>
              </Card>
              <Sheet
                open={showAddProductForm}
                onOpenChange={setShowAddProductForm}
              >
                <SheetContent
                  className="w-full overflow-y-auto sm:max-w-4xl"
                  side="right"
                >
                  <SheetHeader className="border-b pb-4">
                    <SheetTitle>Create a product</SheetTitle>
                    <p className="text-sm text-muted-foreground">
                      Fields marked required are needed to publish a product.
                    </p>
                  </SheetHeader>
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit(onSubmit)}
                      className="space-y-5 py-5"
                    >
                      <section className="space-y-4 rounded-xl border p-4">
                        <div>
                          <h2 className="text-lg font-semibold">Product identity</h2>
                          <p className="text-sm text-muted-foreground">
                            Core catalog information and descriptions.
                          </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <ProductFormField
                            control={form.control}
                            name="name"
                            label="Product name *"
                            placeholder="e.g. Barista oat drink"
                          />
                          <ProductFormField
                            control={form.control}
                            name="brand"
                            label="Brand *"
                            placeholder="Brand name"
                          />
                          <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Category *</FormLabel>
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Choose a category" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {productCategories.map((category) => (
                                      <SelectItem key={category} value={category}>
                                        {category}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <ProductFormField
                            control={form.control}
                            name="subcategory"
                            label="Subcategory"
                            placeholder="Optional subcategory"
                          />
                          <ProductFormField
                            control={form.control}
                            name="sku"
                            label="SKU"
                            placeholder="e.g. OAT-BAR-1L"
                          />
                          <ProductFormField
                            control={form.control}
                            name="slug"
                            label="URL slug"
                            placeholder="barista-oat-drink"
                          />
                          <ProductFormField
                            control={form.control}
                            name="barcode"
                            label="Barcode"
                            placeholder="Product barcode"
                          />
                          <ProductFormField
                            control={form.control}
                            name="shortDescription"
                            label="Short description"
                            placeholder="A short summary for product cards"
                            multiline
                            rows={3}
                          />
                        </div>
                        <ProductFormField
                          control={form.control}
                          name="description"
                          label="Full description *"
                          placeholder="Describe the product"
                          multiline
                        />
                      </section>

                      <section className="space-y-4 rounded-xl border p-4">
                        <div>
                          <h2 className="text-lg font-semibold">Product images</h2>
                          <p className="text-sm text-muted-foreground">
                            Add one required cover image and up to 10 gallery images.
                          </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <FormLabel htmlFor="product-cover">Cover image *</FormLabel>
                            <Input
                              id="product-cover"
                              type="file"
                              accept="image/*"
                              onChange={handleImageChange}
                              className="cursor-pointer"
                            />
                            {image && (
                              <p className="text-sm text-muted-foreground">
                                Selected: {image.name}
                              </p>
                            )}
                            {imageError && (
                              <p className="text-sm text-destructive">{imageError}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <FormLabel htmlFor="product-gallery">Gallery images</FormLabel>
                            <Input
                              id="product-gallery"
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={handleGalleryChange}
                              className="cursor-pointer"
                            />
                            <p className="text-sm text-muted-foreground">
                              {galleryImages.length
                                ? `${galleryImages.length} image(s) selected`
                                : "Optional"}
                            </p>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4 rounded-xl border p-4">
                        <div>
                          <h2 className="text-lg font-semibold">Pricing & inventory</h2>
                          <p className="text-sm text-muted-foreground">
                            Stock is a whole-number quantity. Zero means out of stock.
                          </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          <ProductFormField
                            control={form.control}
                            name="mrp"
                            label="MRP *"
                            type="number"
                            min="0.01"
                            step="0.01"
                            placeholder="0.00"
                          />
                          <ProductFormField
                            control={form.control}
                            name="sellingPrice"
                            label="Selling price *"
                            type="number"
                            min="0.01"
                            step="0.01"
                            placeholder="0.00"
                          />
                          <ProductFormField
                            control={form.control}
                            name="taxRate"
                            label="Tax rate (%)"
                            type="number"
                            min="0"
                            step="0.01"
                          />
                          <ProductFormField
                            control={form.control}
                            name="stock"
                            label="Available stock *"
                            type="number"
                            min="0"
                            step="1"
                          />
                          <ProductFormField
                            control={form.control}
                            name="lowStockThreshold"
                            label="Low-stock alert at"
                            type="number"
                            min="0"
                            step="1"
                          />
                          <ProductFormField
                            control={form.control}
                            name="unit"
                            label="Unit *"
                            placeholder="piece, pack, bottle"
                          />
                          <ProductFormField
                            control={form.control}
                            name="netQuantity"
                            label="Net quantity"
                            placeholder="e.g. 1 L"
                          />
                          <ProductFormField
                            control={form.control}
                            name="weight"
                            label="Weight"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Weight in kg"
                          />
                        </div>
                      </section>

                      <section className="space-y-4 rounded-xl border p-4">
                        <div>
                          <h2 className="text-lg font-semibold">Product attributes</h2>
                          <p className="text-sm text-muted-foreground">
                            Ingredients, nutrition, storage, and catalog flags.
                          </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <ProductFormField
                            control={form.control}
                            name="ingredients"
                            label="Ingredients"
                            placeholder="Separate ingredients with commas or new lines"
                            multiline
                          />
                          <ProductFormField
                            control={form.control}
                            name="allergens"
                            label="Allergens"
                            placeholder="Separate allergens with commas or new lines"
                            multiline
                          />
                          <ProductFormField
                            control={form.control}
                            name="shelfLife"
                            label="Shelf life"
                            placeholder="e.g. 12 months"
                          />
                          <ProductFormField
                            control={form.control}
                            name="storageInstructions"
                            label="Storage instructions"
                            placeholder="e.g. Keep refrigerated after opening"
                          />
                          <ProductFormField
                            control={form.control}
                            name="manufacturingInfo"
                            label="Manufacturing information"
                            placeholder="Optional manufacturing details"
                          />
                          <ProductFormField
                            control={form.control}
                            name="expiryInfo"
                            label="Expiry information"
                            placeholder="e.g. See pack for best-before date"
                          />
                        </div>
                        <div>
                          <h3 className="mb-3 text-sm font-medium">
                            Nutrition per 100 g / 100 ml
                          </h3>
                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                              ["energyKcal", "Energy (kcal)"],
                              ["fat", "Fat (g)"],
                              ["saturatedFat", "Saturated fat (g)"],
                              ["carbohydrates", "Carbohydrates (g)"],
                              ["sugars", "Sugars (g)"],
                              ["fibre", "Fibre (g)"],
                              ["protein", "Protein (g)"],
                              ["salt", "Salt (g)"],
                            ].map(([name, label]) => (
                              <ProductFormField
                                key={name}
                                control={form.control}
                                name={`nutrition.${name}`}
                                label={label}
                                type="number"
                                min="0"
                                step="0.01"
                              />
                            ))}
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <ProductFlagField
                            control={form.control}
                            name="isVegan"
                            label="Vegan"
                          />
                          <ProductFlagField
                            control={form.control}
                            name="isOrganic"
                            label="Organic"
                          />
                          <ProductFlagField
                            control={form.control}
                            name="isFeatured"
                            label="Featured"
                          />
                          <ProductFlagField
                            control={form.control}
                            name="isBestseller"
                            label="Bestseller"
                          />
                          <ProductFlagField
                            control={form.control}
                            name="isNew"
                            label="Mark as new"
                          />
                          <ProductFlagField
                            control={form.control}
                            name="isActive"
                            label="Active in catalog"
                          />
                        </div>
                      </section>

                      <section className="space-y-4 rounded-xl border p-4">
                        <div>
                          <h2 className="text-lg font-semibold">Storefront content</h2>
                          <p className="text-sm text-muted-foreground">
                            These sections power the existing product detail page.
                          </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <ProductFormField
                            control={form.control}
                            name="heading1"
                            label="Section 1 heading *"
                            placeholder="e.g. Why you will love it"
                          />
                          <ProductFormField
                            control={form.control}
                            name="desription1"
                            label="Section 1 content *"
                            placeholder="First product detail section"
                            multiline
                          />
                          <ProductFormField
                            control={form.control}
                            name="heading2"
                            label="Section 2 heading *"
                            placeholder="e.g. Ingredients and use"
                          />
                          <ProductFormField
                            control={form.control}
                            name="desription2"
                            label="Section 2 content *"
                            placeholder="Second product detail section"
                            multiline
                          />
                          <ProductFormField
                            control={form.control}
                            name="qustion1"
                            label="FAQ question *"
                            placeholder="A common customer question"
                          />
                          <ProductFormField
                            control={form.control}
                            name="answer1"
                            label="FAQ answer *"
                            placeholder="Answer the question"
                            multiline
                          />
                        </div>
                      </section>

                      <section className="space-y-4 rounded-xl border p-4">
                        <div>
                          <h2 className="text-lg font-semibold">Search metadata</h2>
                          <p className="text-sm text-muted-foreground">
                            Optional SEO information for this product.
                          </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <ProductFormField
                            control={form.control}
                            name="seoTitle"
                            label="SEO title"
                            placeholder="Search result title"
                          />
                          <ProductFormField
                            control={form.control}
                            name="seoKeywords"
                            label="SEO keywords"
                            placeholder="Separate keywords with commas"
                          />
                        </div>
                        <ProductFormField
                          control={form.control}
                          name="seoDescription"
                          label="SEO description"
                          placeholder="Short description for search engines"
                          multiline
                          rows={3}
                        />
                      </section>

                      <div className="sticky bottom-0 -mx-1 flex flex-col-reverse gap-3 border-t bg-background/95 py-4 backdrop-blur sm:flex-row sm:justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowAddProductForm(false)}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                          {loading ? "Saving product..." : "Save product"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </SheetContent>
              </Sheet>
            </motion.div>
          )}

          {/* Users Section */}
          {activeSection === "users" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Manage Users</CardTitle>
                </CardHeader>
                <CardContent>
                  {users.length === 0 ? (
                    <p className="text-gray-600">No users found.</p>
                  ) : (
                    <div className="space-y-4">
                      {users.map((user) => (
                        <div
                          key={user._id}
                          className="flex items-center justify-between p-4 border rounded-lg bg-white"
                        >
                          <div>
                            <p className="font-medium text-gray-800">
                              {user.name}
                            </p>
                            <p className="text-sm text-gray-600">
                              {user.email}
                            </p>
                            <Badge
                              variant={
                                user.isBlocked ? "destructive" : "default"
                              }
                            >
                              {user.isBlocked ? "Blocked" : "Active"}
                            </Badge>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleBlockUser(user._id)}
                              disabled={loading}
                            >
                              {user.isBlocked ? (
                                <Unlock className="h-4 w-4 mr-2" />
                              ) : (
                                <Lock className="h-4 w-4 mr-2" />
                              )}
                              {user.isBlocked ? "Unblock" : "Block"}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteUser(user._id)}
                              disabled={loading}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Delivery Boys Section */}
          {activeSection === "delivery-boys" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Manage Delivery Boys</CardTitle>
                </CardHeader>
                <CardContent>
                  {deliveryBoys.length === 0 ? (
                    <p className="text-gray-600">No delivery boys found.</p>
                  ) : (
                    <div className="space-y-4">
                      {deliveryBoys.map((db) => (
                        <div
                          key={db.userId._id}
                          className="flex items-center justify-between p-4 border rounded-lg bg-white"
                        >
                          <div>
                            <p className="font-medium text-gray-800">
                              {db.userId.name}
                            </p>
                            <p className="text-sm text-gray-600">
                              {db.userId.email}
                            </p>
                            <Badge
                              variant={
                                db.userId.isBlocked ? "destructive" : "default"
                              }
                            >
                              {db.userId.isBlocked ? "Blocked" : "Active"}
                            </Badge>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                toggleBlockDeliveryBoy(db.userId._id)
                              }
                              disabled={loading}
                            >
                              {db.userId.isBlocked ? (
                                <Unlock className="h-4 w-4 mr-2" />
                              ) : (
                                <Lock className="h-4 w-4 mr-2" />
                              )}
                              {db.userId.isBlocked ? "Unblock" : "Block"}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteDeliveryBoy(db.userId._id)}
                              disabled={loading}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeSection === "delivery-zones" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>
                    {editingDeliveryZoneId
                      ? "Edit delivery zone"
                      : "Add delivery zone"}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Add the pincodes you actually serve. Checkout uses these
                    active zones to determine delivery availability and fees.
                  </p>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={handleSaveDeliveryZone}
                    className="space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="space-y-1 text-sm font-medium">
                        Zone name *
                        <Input
                          required
                          value={deliveryZoneDraft.name}
                          onChange={(event) =>
                            setDeliveryZoneDraft((draft) => ({
                              ...draft,
                              name: event.target.value,
                            }))
                          }
                          placeholder="e.g. Surat city"
                        />
                      </label>
                      <label className="space-y-1 text-sm font-medium">
                        Delivery pincodes *
                        <Textarea
                          required
                          value={deliveryZoneDraft.pincodes}
                          onChange={(event) =>
                            setDeliveryZoneDraft((draft) => ({
                              ...draft,
                              pincodes: event.target.value,
                            }))
                          }
                          placeholder={"395001\n395002"}
                          rows={3}
                        />
                        <span className="block text-xs font-normal text-muted-foreground">
                          Comma- or line-separated six-digit pincodes. Each active
                          pincode can belong to only one zone.
                        </span>
                      </label>
                      <label className="space-y-1 text-sm font-medium">
                        Delivery charge (₹)
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={deliveryZoneDraft.deliveryCharge}
                          onChange={(event) =>
                            setDeliveryZoneDraft((draft) => ({
                              ...draft,
                              deliveryCharge: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="space-y-1 text-sm font-medium">
                        Minimum order (₹)
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={deliveryZoneDraft.minOrderAmount}
                          onChange={(event) =>
                            setDeliveryZoneDraft((draft) => ({
                              ...draft,
                              minOrderAmount: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="space-y-1 text-sm font-medium">
                        Free delivery above (₹)
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={deliveryZoneDraft.freeDeliveryAbove}
                          onChange={(event) =>
                            setDeliveryZoneDraft((draft) => ({
                              ...draft,
                              freeDeliveryAbove: event.target.value,
                            }))
                          }
                          placeholder="Optional"
                        />
                      </label>
                      <label className="space-y-1 text-sm font-medium">
                        Estimated delivery time (minutes)
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={deliveryZoneDraft.estimatedMinutes}
                          onChange={(event) =>
                            setDeliveryZoneDraft((draft) => ({
                              ...draft,
                              estimatedMinutes: event.target.value,
                            }))
                          }
                          placeholder="Optional"
                        />
                      </label>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={deliveryZoneDraft.isActive}
                        onChange={(event) =>
                          setDeliveryZoneDraft((draft) => ({
                            ...draft,
                            isActive: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-primary"
                      />
                      Available to customers at checkout
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" disabled={deliveryZoneSaving}>
                        {deliveryZoneSaving
                          ? "Saving zone..."
                          : editingDeliveryZoneId
                            ? "Save changes"
                            : "Add zone"}
                      </Button>
                      {editingDeliveryZoneId && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={resetDeliveryZoneDraft}
                          disabled={deliveryZoneSaving}
                        >
                          Cancel edit
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>

              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Configured delivery zones</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {deliveryZones.filter((zone) => zone.isActive).length} active
                    {" · "}
                    {deliveryZones.length} total
                  </p>
                </CardHeader>
                <CardContent>
                  {deliveryZonesLoading ? (
                    <p className="text-sm text-muted-foreground">
                      Loading delivery zones...
                    </p>
                  ) : deliveryZones.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center">
                      <MapPin className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                      <p className="font-medium">No delivery zones configured</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Add your first zone with the pincodes you deliver to.
                        Until then, checkout will mark all addresses unavailable.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {deliveryZones.map((zone) => (
                        <div
                          key={zone._id}
                          className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold">{zone.name}</h3>
                              <Badge
                                variant={zone.isActive ? "default" : "secondary"}
                              >
                                {zone.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Pincodes: {(zone.pincodes || []).join(", ")}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Fee ₹{Number(zone.deliveryCharge || 0).toFixed(2)}
                              {" · "}
                              Minimum ₹{Number(zone.minOrderAmount || 0).toFixed(2)}
                              {zone.freeDeliveryAbove != null &&
                                ` · Free above ₹${Number(zone.freeDeliveryAbove).toFixed(2)}`}
                              {zone.estimatedMinutes != null &&
                                ` · ${zone.estimatedMinutes} min`}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditDeliveryZone(zone)}
                              disabled={deliveryZoneSaving}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant={zone.isActive ? "secondary" : "default"}
                              size="sm"
                              onClick={() => handleToggleDeliveryZone(zone)}
                              disabled={deliveryZoneSaving}
                            >
                              {zone.isActive ? "Deactivate" : "Activate"}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Orders Section */}
          {activeSection === "orders" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Manage Orders</CardTitle>
                </CardHeader>
                <CardContent className="space-y-8">
                  {/* Pending Orders */}
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-xl font-semibold mb-4 flex items-center text-yellow-600">
                      <Clock className="mr-2 h-6 w-6" /> Pending Orders
                      <Badge className="ml-2 bg-yellow-100 text-yellow-800">
                        {pendingOrders.length}
                      </Badge>
                    </h3>
                    {pendingOrders.length === 0 ? (
                      <p className="text-gray-500 italic">
                        No pending orders at the moment.
                      </p>
                    ) : (
                      <ScrollArea className="h-[200px] pr-4">
                        {pendingOrders.map((order) => (
                          <div
                            key={order._id}
                            className="mb-4 p-4 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-gray-800">
                                  Order #{order.razorpayOrderId}
                                </p>
                                <p className="text-sm text-gray-600">
                                  User: {order.userId.name}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Total: ₹{order.totalAmount.toLocaleString()}
                                </p>
                                <p className="text-sm text-gray-500 flex items-center">
                                  <MapPin className="h-4 w-4 mr-1" />
                                  {order.deliveryAddress.city},{" "}
                                  {order.deliveryAddress.state}
                                </p>
                              </div>
                              {order.paymentStatus === "Paid" &&
                              ["Pending", "Confirmed"].includes(order.status) ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="mt-2 bg-yellow-50 hover:bg-yellow-100 text-yellow-700"
                                  onClick={() =>
                                    updateOrderStatus(order._id, "Processing")
                                  }
                                  disabled={loading}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Start Processing
                                </Button>
                              ) : (
                                <Badge variant="outline" className="mt-2">
                                  Awaiting payment
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </ScrollArea>
                    )}
                  </div>

                  {/* Active Orders */}
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-xl font-semibold mb-4 flex items-center text-blue-600">
                      <ShoppingCart className="mr-2 h-6 w-6" /> Active Orders
                      <Badge className="ml-2 bg-blue-100 text-blue-800">
                        {activeOrders.length}
                      </Badge>
                    </h3>
                    {activeOrders.length === 0 ? (
                      <p className="text-gray-500 italic">
                        No active orders at the moment.
                      </p>
                    ) : (
                      <ScrollArea className="h-[200px] pr-4">
                        {activeOrders.map((order) => (
                          <div
                            key={order._id}
                            className="mb-4 p-4 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-gray-800">
                                  Order #{order.razorpayOrderId}
                                </p>
                                <p className="text-sm text-gray-600">
                                  User: {order.userId.name}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Total: ₹{order.totalAmount.toLocaleString()}
                                </p>
                                <p className="text-sm text-gray-500 flex items-center">
                                  <MapPin className="h-4 w-4 mr-1" />
                                  {order.deliveryAddress.city},{" "}
                                  {order.deliveryAddress.state}
                                </p>
                              </div>
                              <Select
                                onValueChange={(value) =>
                                  assignDeliveryBoy(order._id, value)
                                }
                                disabled={loading}
                              >
                                <SelectTrigger className="w-[180px] mt-2 bg-blue-50 hover:bg-blue-100 text-blue-700">
                                  <SelectValue placeholder="Assign Delivery" />
                                </SelectTrigger>
                                <SelectContent>
                                  {deliveryBoys
                                    .filter(
                                      (db) =>
                                        db.status === "active" &&
                                        db.isAvailable &&
                                        !db.userId?.isBlocked
                                    )
                                    .map((db) => (
                                    <SelectItem key={db._id} value={db._id}>
                                      {db.userId.name}
                                    </SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        ))}
                      </ScrollArea>
                    )}
                  </div>

                  {/* Out for Delivery Orders */}
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-xl font-semibold mb-4 flex items-center text-orange-600">
                      <TruckIcon className="mr-2 h-6 w-6" /> Assigned / Out for Delivery
                      <Badge className="ml-2 bg-orange-100 text-orange-800">
                        {outForDeliveryOrders.length}
                      </Badge>
                    </h3>
                    {outForDeliveryOrders.length === 0 ? (
                      <p className="text-gray-500 italic">
                        No assigned or in-transit orders.
                      </p>
                    ) : (
                      <ScrollArea className="h-[200px] pr-4">
                        {outForDeliveryOrders.map((order) => (
                          <div
                            key={order._id}
                            className="mb-4 p-4 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-gray-800">
                                  Order #{order.razorpayOrderId}
                                </p>
                                <p className="text-sm text-gray-600">
                                  User: {order.userId.name}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Delivery:{" "}
                                  {order.deliveryBoyId
                                    ? order.deliveryBoyId.fullName
                                    : "Not Assigned"}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Total: ₹{order.totalAmount.toLocaleString()}
                                </p>
                                <p className="text-sm text-gray-500 flex items-center">
                                  <MapPin className="h-4 w-4 mr-1" />
                                  {order.deliveryAddress.city},{" "}
                                  {order.deliveryAddress.state}
                                </p>
                              </div>
                              {order.status === "Assigned" ? (
                                <Badge variant="outline" className="mt-2">
                                  Waiting for driver to start
                                </Badge>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="mt-2 bg-orange-50 hover:bg-orange-100 text-orange-700"
                                  onClick={() =>
                                    updateOrderStatus(order._id, "Delivered")
                                  }
                                  disabled={loading}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Mark as Delivered
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </ScrollArea>
                    )}
                  </div>

                  {/* Delivered Orders */}
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-xl font-semibold mb-4 flex items-center text-green-600">
                      <CheckCircle className="mr-2 h-6 w-6" /> Delivered Orders
                      <Badge className="ml-2 bg-green-100 text-green-800">
                        {deliveredOrders.length}
                      </Badge>
                    </h3>
                    {deliveredOrders.length === 0 ? (
                      <p className="text-gray-500 italic">
                        No delivered orders yet.
                      </p>
                    ) : (
                      <ScrollArea className="h-[200px] pr-4">
                        {deliveredOrders.map((order) => (
                          <div
                            key={order._id}
                            className="mb-4 p-4 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-gray-800">
                                  Order #{order.razorpayOrderId}
                                </p>
                                <p className="text-sm text-gray-600">
                                  {/* User: {order.userId.name} */}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Delivery:{" "}
                                  {order.deliveryBoyId
                                    ? order.deliveryBoyId.fullName
                                    : "Not Assigned"}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Total: ₹{order.totalAmount.toLocaleString()}
                                </p>
                                <p className="text-sm text-gray-500 flex items-center">
                                  <MapPin className="h-4 w-4 mr-1" />
                                  {order.deliveryAddress.city},{" "}
                                  {order.deliveryAddress.state}
                                </p>
                              </div>
                              <Badge className="mt-2 bg-green-50 text-green-700">
                                Completed
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </ScrollArea>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeSection === "reviews" && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-4"
            >
              {reviews.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-gray-500">
                    No product reviews have been submitted yet.
                  </CardContent>
                </Card>
              ) : (
                reviews.map((review) => (
                  <Card key={review._id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-lg">
                            {review.productId?.productname || "Product"}
                          </CardTitle>
                          <p className="mt-1 text-sm text-gray-500">
                            {review.userId?.name || "Customer"} ·{" "}
                            {new Date(review.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge
                          className={
                            review.isApproved && review.isPublished
                              ? "bg-green-100 text-green-800"
                              : review.isApproved
                                ? "bg-gray-100 text-gray-800"
                                : "bg-yellow-100 text-yellow-800"
                          }
                        >
                          {!review.isApproved
                            ? "Awaiting approval"
                            : review.isPublished
                              ? "Published"
                              : "Hidden"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div
                        className="mb-2 flex"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star
                            key={value}
                            size={16}
                            className={
                              value <= review.rating
                                ? "fill-yellow-400 text-yellow-500"
                                : "text-gray-300"
                            }
                          />
                        ))}
                      </div>
                      {review.title && (
                        <p className="font-medium">{review.title}</p>
                      )}
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                        {review.comment}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {!review.isApproved ? (
                          <Button
                            size="sm"
                            onClick={() =>
                              moderateReview(review._id, {
                                isApproved: true,
                                isPublished: true,
                              })
                            }
                            disabled={loading}
                          >
                            Approve and publish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              moderateReview(review._id, {
                                isPublished: !review.isPublished,
                              })
                            }
                            disabled={loading}
                          >
                            {review.isPublished ? "Hide review" : "Publish review"}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
