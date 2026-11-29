# Plant Milk Store Backend - Full Version

This version is built **on top of the original backend**. Existing controllers, routes, email verification/reset flows, Cloudinary, Firebase integration, Razorpay, Socket.IO, PDF reports, inventory, analytics, delivery-boy APIs and legacy product/category endpoints are retained.

## Existing APIs retained
- `/api/auth/*`
- `/api/admin/*`
- `/api/payment/*`
- `/api/delivery_boy/*`
- `/api/orders/*`

## Added real-store APIs
- `/api/catalog/*` - product search/filter/pagination, categories, variants
- `/api/cart/*` - cart and stock validation
- `/api/wishlist/*`
- `/api/addresses/*`
- `/api/coupons/*`
- `/api/reviews/*`
- `/api/inventory/*`
- `/api/notifications/*`
- `/api/subscriptions/*`
- `/api/delivery/*` - zones and delivery slots
- `/api/admin/v2/*` - admin catalog/order/dashboard/audit/invoice/refund tools
- `/api/payment/v2/*` - payment lookup, Razorpay webhook and refund processing

## Storefront integration
- Authenticated `PUT /api/cart/sync` merges guest-cart quantities into the signed-in cart and validates product availability and stock.
- `POST /api/checkout/create` calculates item prices and delivery fees on the server. It requires an active delivery zone containing the delivery pincode; configure delivery zones and real product stock before enabling checkout.
- Manage delivery coverage in Admin Panel > Delivery Zones. `GET /api/delivery/zones` returns active zones; admins can list all zones through `GET /api/delivery/zones/admin`, create with `POST /api/delivery/zones`, and edit with `PUT /api/delivery/zones/:id`. Each zone needs unique active six-digit pincodes plus delivery charge and minimum-order settings.
- `POST /api/checkout/verify` verifies captured Razorpay payments before clearing the cart and confirming the order.
- Customers can review a product only after it is delivered in one of their orders. Reviews remain hidden until an active admin approves them; public product reviews and product rating totals include approved, published reviews only.
- Review routes: `GET /api/reviews/product/:productId`, `GET /api/reviews/my`, `POST /api/reviews`, and admin moderation through `GET /api/reviews/admin` and `PATCH /api/reviews/:id`.
- Authenticated users can read their latest notifications through `GET /api/notifications`, mark one with `PATCH /api/notifications/:id/read`, or mark all as read with `PATCH /api/notifications/read-all`. Order confirmation, cancellation, delivery assignment, and status changes create persisted notifications; authenticated Socket.IO clients receive new notifications in their private user room.

## Delivery partner workflow
- Delivery partners sign in with a verified `delivery_boy` account, then create their profile through `POST /api/delivery_boy/create/:userId` with `fullName`, `mobile`, and `vehicleDetails`. The delivery portal at `/delivery-boy` guides partners through this setup.
- Partners can update their profile, toggle availability, view assigned and completed deliveries, and update delivery status through `/api/delivery_boy/profile`, `/api/delivery_boy/toggle-availability`, `/api/delivery_boy/orders`, and `/api/delivery_boy/update-status`.
- Admins can assign paid `Processing` or `Packed` orders. Assignment changes the order to `Assigned`; the partner starts the route (`Out for Delivery`) and marks it `Delivered` from the delivery portal. A partner must be active and available to receive an assignment.

## Email system
The original Nodemailer system is retained:
- verification email
- welcome email
- forgot-password email
- password-reset-success email

Configure `EMAIL_USER` and `EMAIL_PASS` in `.env`.

## Setup
1. `npm install`
2. Copy `.env.example` values into `.env` and fill real secrets.
3. If Firebase is needed, provide the service-account JSON through `FIREBASE_SERVICE_ACCOUNT_PATH` or `FIREBASE_SERVICE_ACCOUNT_JSON`.
4. `npm run dev` for development or `npm start` for production-style start.

`MONGODB_URI` is the MongoDB server connection URI; `DB_NAME` selects the database while preserving URI options such as `authSource`.
For local development on Windows with the repository's Docker Compose MongoDB, set `MONGODB_URI=mongodb://127.0.0.1:27018/Oatly` and `DB_NAME=Oatly`. This same URI can be used in MongoDB Compass. When the backend itself runs in Compose, it must instead connect to the MongoDB service at `mongodb://mongo:27017`.

## Important security note
The original ZIP contained live-looking database, email, Cloudinary, Razorpay and Firebase credentials. They are **not redistributed in this rebuilt ZIP**. Put your credentials in `.env` locally.
