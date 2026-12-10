# KisanKart (AgriConnect)

**Tagline:** Connecting farmers and business buyers through one marketplace

A responsive full-stack B2B agricultural marketplace built specifically for mobile phones, tablets, and desktops, connecting farmers directly with business buyers across Hyderabad, Telangana, and India.

## Tech Stack

- **Frontend:** React.js, TypeScript, Tailwind CSS, Lucide React icons, Recharts, Socket.IO Client
- **Backend:** Node.js, Express.js, TypeScript, bcrypt password hashing (`bcryptjs`), Socket.IO
- **Database:** MySQL 8.0 (`mysql2` + relational SQL schema in `backend/database/schema.sql`)

## Quick Start (Docker)

```bash
docker compose up --build
```

- **Website (Frontend):** http://localhost:5173
- **API (Backend):** http://localhost:5000/api
- **Database (MySQL):** localhost:3306 (`kisankart`)

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
*(The server automatically initializes the MySQL `kisankart` database schema from `database/schema.sql` and seeds demo records on startup.)*

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Demo Accounts (Seeded)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@kisankart.in | Password@123 |
| Farmer | ramesh.farmer@kisankart.in | Password@123 |
| Farmer | lakshmi.farmer@kisankart.in | Password@123 |
| Buyer | buyer@freshmart.in | Password@123 |
| Delivery Manager | delivery@kisankart.in | Password@123 |
