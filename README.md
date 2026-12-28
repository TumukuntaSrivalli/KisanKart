# KisanKart (AgriConnect) — Farmer-to-Business Agricultural Marketplace

<p align="center">
  <strong>Connecting Farmers Directly with Business Buyers, Transparent Pricing, Live Delivery &amp; Multilingual Support</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 20+" />
  <img src="https://img.shields.io/badge/Express-4.19-000000?style=flat-square&logo=express&logoColor=white" alt="Express 4.19" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.5" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL 8.0" />
  <img src="https://img.shields.io/badge/Socket.IO-4.7-010101?style=flat-square&logo=socketdotio&logoColor=white" alt="Socket.IO" />
</p>

---

## 🎯 Overview

**KisanKart (AgriConnect)** is a responsive, full-stack B2B agricultural marketplace built for farmers, supermarkets, restaurants, retailers, and delivery teams across **Telangana** (and scalable nationwide). Instead of relying on middlemen, it connects farmers directly with business buyers through **price negotiation**, **multi-farmer bulk carts**, **live delivery tracking**, and **real-time notifications**.

---

## ⚡ Key Highlights

- **🌾 Simplified Farmer Dashboard:** Three clear sections (**My Crops**, **Orders**, **Offers**), **live camera / gallery photo upload**, edit/pause/**delete listings**, 7-step visual delivery bar, and buyer receipt confirmation notes.
- **🛒 Business Buyer Dashboard:** **Browse**, **Cart**, and **My Orders** up front, with **Offers**, **Requirements**, **Wishlist**, **Invoices**, **Complaints**, and **Edit Profile** tucked neatly under **More**. Clearly labeled **Demo payment, no money is charged**.
- **🚚 Delivery Partner Tracking:** Clear 3-step progress bar (**Assigned → Picked up → Delivered**), **today's deliveries first**, one main action button per card, and manual or **GPS live location** updates.
- **🛡️ Admin Control Panel:** **Pending Verifications** and **Open Complaints** shown first, user/account controls, order & delivery monitoring, and **add/delete category** management. *(Admin demo login is not exposed publicly.)*
- **🤝 Direct Price Negotiation & Notifications:** Buyers and farmers negotiate offers/counteroffers with full history, backed by **Socket.IO** real-time notifications across all roles.
- **🌐 Multilingual & Mobile-First UI:** Instant **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)** switching, large touch-friendly buttons, **Edit Profile (`/profile`)**, minimal registration, and **Framer Motion + GSAP + ScrollTrigger** home animations.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Framer Motion, GSAP + ScrollTrigger, Socket.IO Client |
| **Backend** | Node.js, Express 4.19, TypeScript, bcryptjs, Socket.IO, mysql2 |
| **Database** | MySQL 8.0 (`backend/database/schema.sql`) with automatic **in-memory sample data fallback** when no DB is configured |
| **Security & Deploy** | Strict CORS origins, required `JWT_SECRET`, payment ownership checks, Render Blueprint (`render.yaml`) |

---

## 🚀 Quickstart

### 1. Backend (Express + Socket.IO)
```bash
cd backend
cp .env.example .env      # set JWT_SECRET, CLIENT_URL, and MySQL credentials
npm install
npm run dev
```
> API: `http://localhost:5000/api` • Health Check: `http://localhost:5000/api/health`

### 2. Frontend (React + Vite)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --host
```
> App: `http://localhost:5173`

---

## 🔐 Demo Accounts (Sample Data Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Farmer** | `ramesh.farmer@kisankart.in` | `Password@123` |
| **Buyer** | `buyer@freshmart.in` | `Password@123` |

> **Note:** Payments are simulated (**Demo payment, no money is charged**), and sample stats are labeled **sample data** when running without a connected MySQL database. Public Admin and Delivery demo logins are disabled.

---

## ☁️ Live Deployment (Render)

- **Backend API:** `https://kisankart-backend-m69d.onrender.com` (`/api/health`)
- **Config:** [`render.yaml`](render.yaml) — set exact `CLIENT_URL` / `CORS_ORIGIN`, strong `JWT_SECRET`, and a hosted MySQL 8.0 database for permanent storage.
