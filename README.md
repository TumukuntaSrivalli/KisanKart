# KisanKart (AgriConnect)

> **Connecting farmers and business buyers through one simple marketplace.**

KisanKart is a mobile-friendly full-stack web application that helps farmers sell fresh crops directly to business buyers (supermarkets, restaurants, retailers, and wholesalers) with clear prices, direct offers, simple order tracking, and delivery updates.

---

## Features by Role

| Role | What They Can Do |
|---|---|
| **Farmer** | Simple 3-section dashboard (**My Crops**, **Orders**, **Offers**). Add crops using the live camera or gallery, edit/pause/delete listings, reply to offers, track delivery progress (`Ordered → Delivered`), and see buyer confirmation notes. |
| **Buyer** | Simple main tabs (**Browse**, **Cart**, **My Orders**) with extra tools (**Offers**, **Requirements**, **Wishlist**, **Invoices**, **Complaints**, **Edit Profile**) neatly under **More**. Clearly labeled **Demo Payment**. |
| **Delivery** | Clear 3-step delivery status (**Assigned → Picked up → Delivered**). Today's deliveries appear first with one main action button per card and live location/GPS updates. |
| **Admin** | Shows **Pending Verifications** and **Complaints** first. Verify farmers, manage accounts, monitor orders & deliveries, and add or delete product categories. |

---

## Site-Wide Highlights

- **Edit Profile page (`/profile`)** — Update name, phone number, and preferred language anytime.
- **Mobile-first & simple** — Large buttons, plain words, and clear icons for easy use on small phones.
- **Quick signup** — Registration asks only for essential details (name, phone, email, password, district).
- **Clear feedback** — Loading, **Saved**, and **Failed** messages after actions, plus confirmation popups before deleting or cancelling.
- **3 Languages** — Switch between **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.

---

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Lucide Icons, Recharts, Socket.IO Client
- **Backend:** Node.js, Express, TypeScript, bcryptjs, Socket.IO
- **Database:** MySQL 8.0 (`mysql2`) — automatically falls back to an in-memory demo store when MySQL isn't configured

---

## Run Locally

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Runs at `http://localhost:5000` (health check: `/api/health`).

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --host
```
Runs at `http://localhost:5173`.

---

## Demo Accounts (Sample Data Only)

| Role | Email | Password |
|---|---|---|
| **Farmer** | `ramesh.farmer@kisankart.in` | `Password@123` |
| **Buyer** | `buyer@freshmart.in` | `Password@123` |

*(No public Admin or Delivery demo buttons are exposed; those roles sign in via the regular email & password form. Always use a strong unique `JWT_SECRET`, an exact `CLIENT_URL` origin, and a permanent hosted MySQL database in production.)*

---

## Live Deployment (Render)

Configured with [`render.yaml`](render.yaml):
- **Backend API:** `https://kisankart-backend-m69d.onrender.com` (`/api/health`)
- **Frontend Env Vars:**
  - `VITE_API_URL=https://kisankart-backend-m69d.onrender.com/api`
  - `VITE_SOCKET_URL=https://kisankart-backend-m69d.onrender.com`

---

## Note

Payments in this project are **demo payments only** — no real money is charged.
