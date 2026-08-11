# Mini ERP + CRM Operations Portal

A full-stack ERP/CRM system built for a wholesale/distribution business, covering customer relationship management, product & inventory tracking, and a sales challan workflow with transactional stock control. Built with role-based access for Admin, Sales, Warehouse, and Accounts users.

## Live Links

| | |
|---|---|
| Frontend | `[live frontend URL]` |
| Backend API | `[live backend URL]` |
| GitHub Repository | `[repository URL]` |
| Screen Recording | `[recording URL]` |
| API Collection | `postman/Mini-ERP-CRM.postman_collection.json` |

## Test Credentials

All accounts share the password `Password123!`.

| Role | Email |
|---|---|
| Admin | admin@example.com |
| Sales | sales@example.com |
| Warehouse | warehouse@example.com |
| Accounts | accounts@example.com |

---

## 1. Tech Stack

**Backend:** Node.js, TypeScript, Express, Prisma ORM, PostgreSQL, JWT authentication, Zod validation
**Frontend:** React, TypeScript, Vite, React Router, Axios
**Database:** PostgreSQL (hosted on Neon)
**Deployment:** Render (API), Vercel (frontend), Neon (database)

## 2. Architecture

The backend follows a feature-module structure — `auth`, `customers`, `products`, and `challans` — where each module owns its routes, controller, and validation schema. Authentication is JWT-based; a `requireRole` middleware enforces role-based access per route so, for example, only Admin and Warehouse users can create products, while only Admin and Sales users can manage challans.

The database schema (`backend/prisma/schema.prisma`) models seven entities: `User`, `Customer`, `CustomerNote`, `Product`, `StockMovement`, `Challan`, and `ChallanItem`.

The central business rule sits in the challan confirmation flow: confirming a Draft challan runs inside a single Prisma database transaction that checks and deducts stock for every line item. If any item's requested quantity exceeds available stock, the entire transaction is rolled back and the API returns a `409` response naming the specific product and the shortfall — no partial stock deductions ever occur, and stock can never go negative. Each challan line item also stores a snapshot of the product's name, SKU, and price at the moment it was added, so historical challans remain accurate even if the underlying product is later renamed or repriced.

```
mini-erp-crm/
├── backend/     Express + Prisma REST API
├── frontend/    React + Vite admin UI
└── postman/     API collection covering every endpoint
```

## 3. Core Modules & Features

**Authentication & Roles** — JWT login, 4 roles (Admin, Sales, Warehouse, Accounts), route-level role enforcement.

**Customer CRM** — add/edit/search customers, customer detail view, follow-up notes with timestamps and author attribution, lead/active/inactive status tracking.

**Product & Inventory** — add/edit products, SKU-based lookup, low-stock alerts based on a configurable minimum threshold, full stock movement audit log (every stock change is recorded with quantity, direction, reason, and author).

**Sales Challans** — multi-product challan creation with auto-generated sequential challan numbers, Draft/Confirmed/Cancelled lifecycle, transactional stock deduction on confirmation with negative-stock prevention, and product data snapshotting for historical accuracy.

## 4. Environment Variables

**`backend/.env`**

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `PORT` | Port the API listens on (default `4000`) |
| `CORS_ORIGIN` | Allowed frontend origin(s) |

**`frontend/.env`**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the backend API |

Reference values are provided in `backend/.env.example` and `frontend/.env.example`. Actual secrets are not committed to the repository.

## 5. Local Setup

**Prerequisites:** Node.js 18+, a PostgreSQL database (e.g. a free instance on [Neon](https://neon.tech)).

```bash
# Backend
cd backend
npm install
cp .env.example .env        # then fill in DATABASE_URL and JWT_SECRET
npx prisma generate
npx prisma migrate dev --name init
npm run seed                # creates the 4 role logins and sample data
npm run dev                 # runs on http://localhost:4000
```

```bash
# Frontend (separate terminal)
cd frontend
npm install
cp .env.example .env        # defaults to http://localhost:4000
npm run dev                 # runs on http://localhost:5173
```

On Windows, replace `cp` with `copy` in Command Prompt. Both processes must stay running simultaneously.

## 6. Deployment

Deployed using free-tier services in the order below, since each step depends on the previous one's output URL.

1. **Database (Neon):** create a project, copy the connection string.
2. **Backend (Render):** new Web Service → root directory `backend` → build command `npm install && npx prisma generate && npm run build` → start command `npx prisma migrate deploy && npm start` → environment variables set from `.env.example` → run `npm run seed` once via Render's shell after first deploy.
3. **Frontend (Vercel):** new project → root directory `frontend` → environment variable `VITE_API_URL` set to the Render backend URL.
4. **CORS:** update `CORS_ORIGIN` on Render to the live Vercel URL once deployed.

Render's free tier cold-starts after inactivity, which can add 30–60 seconds of latency to the first request after idling — expected behavior on a free plan, not an application defect.

## 7. API Overview

Full request/response examples are in `postman/Mini-ERP-CRM.postman_collection.json`, including a pre-built request demonstrating the insufficient-stock `409` response.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | Authenticate, returns JWT |
| GET | `/customers` | List with search, status filter, pagination |
| POST | `/customers` | Create customer |
| GET / PUT | `/customers/:id` | Retrieve / update customer |
| POST | `/customers/:id/notes` | Add a follow-up note |
| GET | `/products` | List with search, low-stock filter, pagination |
| POST / PUT | `/products`, `/products/:id` | Create / update product (Admin, Warehouse) |
| POST | `/products/:id/stock-movements` | Manual stock adjustment with reason |
| GET | `/challans` | List with status/customer filter, pagination |
| POST | `/challans` | Create a Draft challan |
| PATCH | `/challans/:id/confirm` | Confirm and transactionally deduct stock |
| PATCH | `/challans/:id/cancel` | Cancel a Draft challan |

All endpoints validate input with Zod and return consistent JSON error shapes with appropriate HTTP status codes.

## 8. Design Decisions & Assumptions

- Stock is deducted only when a challan is confirmed, not at draft creation, per the specified business flow.
- Confirmed challans cannot be cancelled directly through the API, since doing so would require a separate, explicit stock-reversal operation; only Draft challans can be cancelled.
- Challan numbers are sequential per calendar year (`CH-2026-0001`, `CH-2027-0001`, ...).
- Role permissions were scoped conservatively: Admin and Warehouse manage products/stock; Admin and Sales manage challans; all authenticated roles can view customers and products.

## 9. Known Limitations

- No PDF export for challans/invoices.
- No product image upload to cloud storage.
- No automated test suite.
- Render's free tier introduces cold-start latency after periods of inactivity.
