# KisanKart (AgriConnect)

> **Connecting farmers and business buyers through one marketplace**

KisanKart (AgriConnect) is a full-stack, mobile-responsive **Farmer-to-Business (B2B) agricultural marketplace** designed to connect local farmers directly with business buyers such as supermarkets, retailers, restaurants, grocery stores, wholesalers, and distributors.

By removing unnecessary intermediaries, KisanKart helps farmers earn fairer prices, gives businesses transparent bulk sourcing with fresh harvest details, and links every step from **listing → price negotiation → order → live delivery → receipt confirmation** with real-time notifications.

**Geographical Focus:** Initially focused on **Hyderabad** and nearby districts in **Telangana** — including *Rangareddy, Medchal–Malkajgiri, Sangareddy, Vikarabad, Nalgonda,* and *Mahabubnagar* — and architected to scale nationwide across India.

---

## Table of Contents

1. [Project Objectives](#project-objectives)
2. [Technology Stack](#technology-stack)
3. [User Roles & Dashboards](#user-roles--dashboards)
4. [Key & Standout Features](#key--standout-features)
5. [End-to-End Order & Delivery Lifecycle](#end-to-end-order--delivery-lifecycle)
6. [Website Pages & Route Map](#website-pages--route-map)
7. [API Modules Overview](#api-modules-overview)
8. [Database Design & Demo Mode](#database-design--demo-mode)
9. [Project Folder Structure](#project-folder-structure)
10. [Local Setup Guide](#local-setup-guide)
11. [Environment Variables](#environment-variables)
12. [Demo Accounts (1-Click Login)](#demo-accounts-1-click-login)
13. [Security & Reliability](#security--reliability)
14. [Troubleshooting](#troubleshooting)
15. [Future Roadmap](#future-roadmap)
16. [Repository](#repository)

---

## Project Objectives

- Connect farmers directly with verified business buyers without middlemen.
- Improve price transparency with clear per-kg / per-tonne / per-quintal pricing and bulk comparisons.
- Support direct **offers, counteroffers, and complete negotiation histories**.
- Enable businesses to post **bulk purchase requirements** and receive quotes from multiple farmers.
- Simplify **inventory, order management, delivery partner allocation, live location tracking, and receipt statements**.
- Offer a clean, trustworthy, responsive interface usable on **mobile phones, tablets, and desktops**.
- Provide full multilingual accessibility in **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.

---

## Technology Stack

KisanKart uses a clean, conventional full-stack web architecture (**no Docker, no AI/ML APIs, no external hardware required**).

### Frontend
- **React.js** + **TypeScript** (built with Vite)
- **Tailwind CSS** (custom forest-green, harvest-gold, and warm off-white theme)
- **Lucide React** (clean, consistent iconography)
- **Recharts** (revenue, spending, and district trade charts)
- **Framer Motion** & **GSAP (+ ScrollTrigger)** (smooth home-page animations)
- **Socket.IO Client** (real-time notification bell updates)
- Custom lightweight router & native `fetch` API client

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **bcryptjs** (secure password hashing)
- **Socket.IO** (real-time cross-role notifications)
- **mysql2** (parameterized SQL queries & transactions)
- **CORS** & **dotenv**

### Database
- **MySQL 8.0** (relational schema in `backend/database/schema.sql`)
- Automatic **in-memory demo store fallback** (`backend/src/data/demoStore.ts`) if local MySQL credentials are not yet configured — so the app still runs smoothly right out of the box.

---

## User Roles & Dashboards

KisanKart supports **four role-based dashboards**, each protected by role authorization.

### 1. Farmer Dashboard (`/farmer`)
- **Overview & Revenue Trend:** Total revenue, active products, pending negotiations, active orders, and revenue chart.
- **My Products:** View, pause, or reactivate listings on both mobile cards and desktop tables.
- **Add Product with Live Camera:** Capture fresh harvest photos directly using the device's **live camera (WebRTC)** or **Upload from Gallery** (automatically compressed in the browser). Set name, category, price, unit (`KG`, `TONNE`, `QUINTAL`, `CRATE`), stock, minimum order quantity, quality grade (`A+`, `A`, `B`, `Organic`), harvest date, district, and description.
- **Price Negotiations:** Review buyer offers, see full offer history, and **Accept**, **Reject**, or send a **Counteroffer**.
- **Buyer Requirements:** Browse open bulk requirements from businesses and submit quotes in one click.
- **Orders & Sales:** View ordered items/quantities, update order status (`Accept Order` → `Mark Preparing` → `Ready for Pickup`), see allocated delivery partner & live location, see **"Order Received by Buyer"** badge, and export sales history as **CSV**.
- **Profile & Verification:** View farm verification status and submit documents for Admin approval.

### 2. Buyer Dashboard (`/buyer`)
- **Overview & Spending Summary:** Total spend, total orders, active negotiations, saved wishlist count, and procurement bar chart.
- **Shopping Cart:** Multi-farmer bulk cart with product images, live **Navbar cart count badge**, **`-` / `+` quantity controls** (respecting minimum order quantities), item removal, payment method selector (`UPI`, `NEFT/RTGS`, `Corporate Card`, `Pay on Delivery`), and instant checkout.
- **Wishlist:** Save/unsave products from anywhere using the filled red heart toggle.
- **Purchase Requirements:** Publish bulk procurement needs (quantity, max price, district, required-by date, notes) and track incoming farmer quotes.
- **My Offers:** Track active negotiations, accept/reject farmer counteroffers, and convert accepted offers straight into orders.
- **My Orders & Tracking:** See every ordered item & quantity, 8-step order timeline, assigned delivery partner + phone + live location, **Reorder** button with confirmation popup (`Go to Cart` / `Stay on Orders`), **Pay Now (UPI)**, **Rate Order** modal, **Report Issue** modal, and **Confirm Order Received** modal (sends an official *Order Received statement* directly to the farmer).
- **Payments & Invoices:** View generated invoices and print/save them directly.

### 3. Delivery Manager Dashboard (`/delivery`)
- **KPI Summary:** Awaiting Assignment, Active Deliveries, and Completed Deliveries counters.
- **Assign Delivery Partner:** View orders marked `Ready for Pickup` by farmers, pick a delivery partner from the dropdown (with vehicle number), and schedule pickup.
- **Live Location Tracking:** Update current location manually or tap **Use GPS** (`navigator.geolocation`) to share live coordinates.
- **Status Updates & POD:** Move deliveries through `Picked Up` → `Out for Delivery` → `Confirm Delivered (POD)` or `Report Delay / Damage`.
- **Tracking History Timeline:** Full timestamped audit log of every status and location update for each delivery.

### 4. Admin Dashboard (`/admin`)
- **Platform Overview:** Total GMV, Farmers/Buyers count, pending farm verifications, open disputes, and trade-by-district bar chart.
- **Orders & Deliveries Monitoring (`/admin/orders`):** Full visibility into every platform order, items/quantities, Farmer → Buyer, payment status, assigned delivery partner + vehicle/phone, live location, and buyer receipt confirmation badge.
- **Users & Verification:** Approve/verify farmer profiles and activate or suspend accounts.
- **Category Management:** Create and view agricultural product categories and listing counts.
- **Complaints & Disputes:** Review buyer/farmer complaints (damaged goods, wrong quantity, late delivery, quality mismatch, payment issues) and mark them resolved.

---

## Key & Standout Features

| Feature | What It Does |
|---|---|
| **Direct Price Negotiation** | Buyers submit offers; farmers accept, reject, or counteroffer with a complete timestamped history. |
| **Multi-Farmer Bulk Orders** | Add produce from multiple farmers into one cart; checkout cleanly splits orders and invoices per farmer. |
| **Purchase Requirement Board** | Businesses post what they need in bulk; farmers compete by submitting quotes. |
| **Group Buying Pools** | Multiple buyers can combine quantities on eligible listings to unlock lower bulk pool prices. |
| **Live Camera & Gallery Upload** | Farmers can snap a live photo of fresh produce directly or pick from gallery — no image URLs needed. |
| **Seasonal Product Calendar** | Browse crops organized by Telangana harvest months and peak availability. |
| **Batch Traceability** | Product pages display harvest batch codes, harvest dates, quantities, grades, and storage notes. |
| **Live Delivery & GPS Tracking** | Delivery managers allocate partners and update live locations manually or via browser GPS. |
| **Order Received Statement** | Buyers confirm parcel receipt with delivery location and optional note, immediately notifying the farmer. |
| **Cross-Role Real-Time Notifications** | Every action notifies the right role in real time via Socket.IO and the navbar notification bell. |
| **Direct Savings Calculator** | Interactive bulk price & savings calculator on the home page. |
| **Multilingual Support** | Switch the entire interface between **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**. |
| **1-Click Demo Logins** | Test all four roles instantly from the Login page with a single click. |
| **Filled Heart Wishlist & Cart Badge** | Persistent global wishlist heart state and live Navbar cart item count badge. |
| **Print-Ready Invoices & CSV Export** | Buyers can print order invoices; farmers can export sales reports to CSV. |
| **Responsive Mobile-First Design** | Adapts cleanly across phones, tablets, and desktops with mobile card views and collapsible sidebar. |

---

## End-to-End Order & Delivery Lifecycle

Every order flows through a transparent, interlinked lifecycle with automatic notifications at each step:

```text
1. ORDER_PLACED         → Buyer places order via Cart/Offer    → Notifies Farmer
2. FARMER_ACCEPTED      → Farmer accepts the order             → Notifies Buyer
3. PREPARING_PRODUCTS   → Farmer harvests & packs crates       → Notifies Buyer
4. READY_FOR_PICKUP     → Farmer marks ready at farm hub       → Notifies Buyer & Delivery Manager
5. ASSIGNED             → Delivery Manager allocates partner   → Notifies Buyer & Farmer (name, phone, vehicle)
6. PICKED_UP            → Partner picks up from farm gate      → Notifies Buyer
7. OUT_FOR_DELIVERY     → Live location / GPS updates shared   → Notifies Buyer
8. DELIVERED            → Partner confirms delivery + POD      → Notifies Buyer & Farmer
9. ORDER_RECEIVED       → Buyer confirms parcel received       → Sends official Statement to Farmer
10. PAYMENT_COMPLETED   → Payment settled & invoice recorded   → Visible to Buyer, Farmer & Admin
```

Admins can monitor the entire flow—including assigned partner, vehicle, live location, payment status, and buyer receipt confirmation—in **Admin Dashboard → Orders & Deliveries**.

---

## Website Pages & Route Map

### Public Pages
- `/` — Home (Hero, Savings Calculator, Categories, Featured Products, Verified Farmers, About, Statistics, Testimonials, FAQ)
- `/marketplace` — Explore Products with search, category, district, quality grade, price range, organic filter, and sorting
- `/products/:id` — Product Details (gallery, batch info, farmer card, price comparison, group buy pools, add to cart, negotiate price, wishlist)
- `/farmers` — Farmer Directory with district & verified-only filters
- `/farmers/:id` — Individual Farmer Profile & active listings
- `/seasonal-calendar` — Telangana harvest season calendar
- `/contact` — Contact details & enquiry form
- `/login` — Split-screen login with **1-click demo role buttons**
- `/register` — Account registration for Farmer, Buyer, or Delivery Manager

### Role-Protected Dashboard Routes
- **Farmer:** `/farmer`, `/farmer/products`, `/farmer/add-product`, `/farmer/negotiations`, `/farmer/requirements`, `/farmer/orders`, `/farmer/profile`
- **Buyer:** `/buyer`, `/buyer/cart`, `/buyer/wishlist`, `/buyer/requirements`, `/buyer/offers`, `/buyer/orders`, `/buyer/invoices`
- **Delivery Manager:** `/delivery`
- **Admin:** `/admin`, `/admin/orders`, `/admin/users`, `/admin/categories`, `/admin/complaints`

---

## API Modules Overview

All backend routes are mounted under `/api` (default `http://localhost:5000/api`):

| Module | Base Path | Key Operations |
|---|---|---|
| **Health** | `/api/health` | Server health check |
| **Authentication** | `/api/auth` | `POST /register`, `POST /login`, `GET /me` |
| **Farmers** | `/api/farmers` | List/filter farmers, profile details, `GET /dashboard/stats`, `POST /verification` |
| **Categories** | `/api/categories` | List categories, create category (Admin) |
| **Products** | `/api/products` | Browse/filter, product details + comparisons, `GET /my/listings`, create, update, pause/delete |
| **Marketplace** | `/api/marketplace` | Cart (`GET`/`POST`/`DELETE`), Wishlist (`GET`/`POST`), Group Buys (`POST /group-buys/:id/join`) |
| **Offers & Negotiations** | `/api/offers` | List, create offer/quote, `POST /:id/respond`, `POST /:id/convert-to-order` |
| **Requirements** | `/api/requirements` | List open/buyer requirements, publish requirement |
| **Orders** | `/api/orders` | List orders, buyer stats, `POST /checkout`, `PATCH /:id/status`, `POST /:id/confirm-received`, `POST /:id/reorder` |
| **Payments & Invoices** | `/api/payments` | `POST /:orderId/pay`, `GET /invoices` |
| **Deliveries** | `/api/deliveries` | List deliveries/ready orders/partners, `POST /assign/:orderId`, `PATCH /:id` (status, live location, GPS, POD, issue) |
| **Engagement** | `/api/engagement` | Notifications (`GET`, `PATCH /read-all`), Reviews (`POST`), Complaints (`GET`, `POST`, `PATCH`) |
| **Admin** | `/api/admin` | `GET /public-stats`, `GET /dashboard`, `GET /users`, `PATCH /users/:id/status`, `PATCH /farmers/:farmerId/verification` |

---

## Database Design & Demo Mode

The relational MySQL 8.0 schema is located at [`backend/database/schema.sql`](backend/database/schema.sql) and includes tables for:

- `Users`, `FarmerProfiles`, `BuyerProfiles`, `DeliveryProfiles`
- `Categories`, `Products`, `ProductImages`, `ProductBatches`
- `CartItems`, `WishlistItems`, `GroupBuys`
- `BuyerRequirements`, `Offers`, `NegotiationHistory`
- `Orders`, `OrderItems`, `Payments`, `Invoices`, `Deliveries`
- `Reviews`, `Notifications`, `Complaints`

**Automatic Demo Fallback:**
On server startup, the backend tries to connect to MySQL and initialize the schema. If MySQL is not running or `DB_PASSWORD` in `backend/.env` doesn't match your local server yet, KisanKart automatically falls back to a rich, fully interactive **in-memory demo store** (`backend/src/data/demoStore.ts`) so every dashboard, order, delivery, and notification workflow works immediately for testing and demonstrations.

---

## Project Folder Structure

```text
KisanKart/
├── backend/
│   ├── database/
│   │   └── schema.sql               # Relational MySQL 8.0 schema
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.ts                # MySQL pool, schema init & transaction helper
│   │   │   └── seed.ts              # Database seed script
│   │   ├── data/
│   │   │   └── demoStore.ts         # In-memory demo fallback data
│   │   ├── middleware/
│   │   │   ├── auth.ts              # Token auth & role-based authorization
│   │   │   └── errorHandler.ts      # Centralized error handling
│   │   ├── routes/                  # Modular Express API routes
│   │   │   ├── admin.routes.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── category.routes.ts
│   │   │   ├── delivery.routes.ts
│   │   │   ├── engagement.routes.ts
│   │   │   ├── farmer.routes.ts
│   │   │   ├── marketplace.routes.ts
│   │   │   ├── offer.routes.ts
│   │   │   ├── order.routes.ts
│   │   │   ├── payment.routes.ts
│   │   │   ├── product.routes.ts
│   │   │   └── requirement.routes.ts
│   │   ├── utils/
│   │   │   └── notify.ts            # DB/demo notification + Socket.IO emitter
│   │   ├── app.ts                   # Express app setup
│   │   └── server.ts                # HTTP + Socket.IO entry point
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   │   └── images/
│   │       └── hero-farm.jpg        # Realistic hero imagery
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts            # Lightweight fetch API wrapper
│   │   ├── components/
│   │   │   ├── DashboardLayout.tsx  # Shared responsive sidebar layout
│   │   │   ├── Footer.tsx
│   │   │   ├── Navbar.tsx           # Multilingual nav, live cart & notification badges
│   │   │   └── ProductCard.tsx      # Reusable card with filled heart wishlist
│   │   ├── context/
│   │   │   ├── AuthContext.tsx      # Auth, Socket.IO notifications, wishlist & cart count
│   │   │   └── LanguageContext.tsx  # Full EN / తెలుగు / हिन्दी translations
│   │   ├── pages/
│   │   │   ├── admin/AdminDashboard.tsx
│   │   │   ├── buyer/BuyerDashboard.tsx
│   │   │   ├── delivery/DeliveryDashboard.tsx
│   │   │   ├── farmer/FarmerDashboard.tsx
│   │   │   ├── ContactPage.tsx
│   │   │   ├── FarmerDetailPage.tsx
│   │   │   ├── FarmerDirectoryPage.tsx
│   │   │   ├── LandingPage.tsx
│   │   │   ├── LoginPage.tsx        # Direct 1-click demo logins
│   │   │   ├── MarketplacePage.tsx
│   │   │   ├── ProductDetailPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   └── SeasonalCalendarPage.tsx
│   │   ├── router/
│   │   │   └── Router.tsx           # Custom SPA router
│   │   ├── types/
│   │   │   └── index.ts             # Shared TypeScript interfaces
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
│
└── README.md
```

---

## Local Setup Guide

### Prerequisites
- **Node.js** v18+ (recommended v20 LTS)
- **npm** v9+
- **MySQL 8.0** *(optional — app falls back cleanly to in-memory demo mode if MySQL isn't configured)*

### 1. Clone the Repository
```bash
git clone https://github.com/TumukuntaSrivalli/KisanKart.git
cd KisanKart
```

### 2. Setup & Start the Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
The backend runs on **`http://localhost:5000`** (API base: `http://localhost:5000/api`).

For a production build:
```bash
npm run build
npm start
```

### 3. Setup & Start the Frontend
Open a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --host
```
The frontend runs on **`http://localhost:5173`**. Passing `--host` also prints your local network URL so you can test directly on a mobile phone connected to the same Wi-Fi.

For a production build:
```bash
npm run build
```

---

## Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=kisankart
JWT_SECRET=change_this_to_a_secure_random_string
CORS_ORIGIN=http://localhost:5173
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Demo Accounts (1-Click Login)

On the **`/login`** page, simply click any of the four **Quick Demo** buttons to sign in immediately and jump straight to that dashboard — no typing required.

| Role | Email | Password | Dashboard |
|---|---|---|---|
| **Farmer** | `ramesh.farmer@kisankart.in` | `Password@123` | `/farmer` |
| **Farmer** | `lakshmi.farmer@kisankart.in` | `Password@123` | `/farmer` |
| **Buyer** | `buyer@freshmart.in` | `Password@123` | `/buyer` |
| **Delivery Manager** | `delivery@kisankart.in` | `Password@123` | `/delivery` |
| **Admin** | `admin@kisankart.in` | `Password@123` | `/admin` |

---

## Security & Reliability

- Passwords hashed with **`bcryptjs`**.
- Role-based authorization middleware protecting Farmer, Buyer, Delivery Manager, and Admin APIs.
- Ownership checks on product updates/deletes, offer responses, order status transitions, and payments.
- Parameterized MySQL queries (`mysql2`) to prevent SQL injection.
- Error boundaries and user-visible toast feedback across dashboards and mutations.
- No secrets or database credentials exposed to frontend code.

---

## Troubleshooting

- **`ER_ACCESS_DENIED_ERROR` on backend startup:** Check `DB_USER` and `DB_PASSWORD` in `backend/.env` against your local MySQL 8.0 password. Until updated, the server safely runs in in-memory demo mode so you can keep testing all features.
- **Live Camera won't open in Farmer Dashboard:** Ensure the site is opened on `http://localhost:5173` (or `https://`) and allow browser camera permissions. If your device has no camera, use **Upload from Gallery**.
- **GPS button shows permission denied:** Allow browser location permission or type the location manually (e.g., *Gachibowli Junction, Hyderabad*) and click **Update Location**.
- **Port already in use:** Stop the previous Node/Vite process or update `PORT` in `backend/.env`.

---

## Future Roadmap

- Real payment gateway integration (Razorpay / UPI Autopay) replacing the mock checkout flow.
- Cloud object storage (e.g., Cloudinary / S3) for persistent harvest photos and proof-of-delivery uploads.
- SMS & WhatsApp order alerts for farmers in rural areas.
- Expansion beyond Telangana to Andhra Pradesh, Karnataka, Maharashtra, and pan-India mandis.
- Automated unit & integration test suite.

---

## Repository

- **GitHub:** [TumukuntaSrivalli/KisanKart](https://github.com/TumukuntaSrivalli/KisanKart)
- **Branch:** `main`
