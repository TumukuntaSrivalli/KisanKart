# KisanKart (AgriConnect)

> **Connecting farmers and business buyers through one marketplace**

KisanKart (AgriConnect) is a full-stack, mobile-responsive **Farmer-to-Business (B2B) agricultural marketplace** designed to connect local farmers directly with business buyers such as supermarkets, retailers, restaurants, grocery stores, wholesalers, and distributors.

By removing unnecessary intermediaries, KisanKart helps farmers earn fairer prices, gives businesses transparent bulk sourcing with fresh harvest details, and links every step from **listing → price negotiation → order → live delivery → receipt confirmation** with real-time notifications.

**Geographical Focus:** Initially focused on **Hyderabad** and nearby districts in **Telangana** — including *Rangareddy, Medchal–Malkajgiri, Sangareddy, Vikarabad, Nalgonda,* and *Mahabubnagar* — and architected to scale nationwide across India.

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

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **bcryptjs** (secure password hashing)
- **Socket.IO** (real-time cross-role notifications)
- **mysql2** (parameterized SQL queries & transactions)

### Database
- **MySQL 8.0** (relational schema in `backend/database/schema.sql`)
- Automatic **in-memory demo store fallback** (`backend/src/data/demoStore.ts`) if local MySQL credentials are not yet configured — so the app still runs smoothly right out of the box.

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
CLIENT_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173
```

### Deployment (Render)
This repo includes [`render.yaml`](render.yaml) to deploy both services on Render:
- **Backend API:** `https://kisankart-backend-m69d.onrender.com` (health check: `/api/health`)
- **Frontend Static Site:** set `VITE_API_URL=https://kisankart-backend-m69d.onrender.com/api` and `VITE_SOCKET_URL=https://kisankart-backend-m69d.onrender.com`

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

## Future Roadmap

- Real payment gateway integration (Razorpay / UPI Autopay) replacing the mock checkout flow.
- Cloud object storage (e.g., Cloudinary / S3) for persistent harvest photos and proof-of-delivery uploads.
- SMS & WhatsApp order alerts for farmers in rural areas.
- Expansion beyond Telangana to Andhra Pradesh, Karnataka, Maharashtra, and pan-India mandis.
- Automated unit & integration test suite.

---
