# KisanKart (AgriConnect)

**Tagline:** Connecting farmers and business buyers through one marketplace

A full-stack B2B agricultural marketplace connecting farmers directly with business buyers (retailers, supermarkets, restaurants, wholesalers, grocery stores, and distributors), initially focused on Hyderabad and nearby districts in Telangana (Rangareddy, Medchal–Malkajgiri, Sangareddy, Vikarabad, Nalgonda, Mahabubnagar) and designed to scale across India.

## Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite, React Router, Axios, Lucide React, Recharts, Socket.IO Client
- **Backend:** Node.js, Express.js, TypeScript, Prisma ORM, PostgreSQL, JWT, bcryptjs, Zod, Socket.IO, Express Rate Limit
- **Testing:** Jest, Supertest, ts-jest
- **DevOps:** Docker, Docker Compose

## Quick Start (Docker)

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- PostgreSQL: localhost:5432

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Run Backend Tests
```bash
cd backend
npm test
```

## Demo Accounts (Seeded)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@kisankart.in | Password@123 |
| Farmer | ramesh.farmer@kisankart.in | Password@123 |
| Farmer | lakshmi.farmer@kisankart.in | Password@123 |
| Buyer | buyer@freshmart.in | Password@123 |
| Delivery Manager | delivery@kisankart.in | Password@123 |
