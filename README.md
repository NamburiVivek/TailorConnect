# SHAPE — Made to Measure (Custom Tailoring Studio)

Full-stack web application for **SHAPE**, a bespoke tailoring studio featuring a **Public Storefront**, **Customer Portal**, and **Admin / Tailor Operations Portal**, built with React, Vite, Tailwind CSS, Node.js/Express, Firebase Authentication & Firestore (Spark free-tier compatible), Cloudinary, Razorpay, and Resend.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS, React Router v7, Lucide React, Recharts |
| **Backend API** | Node.js, Express 4, Zod validation, Helmet, CORS, Express Rate Limit, PDFKit |
| **Auth & Database** | Firebase Authentication (Email/Password + Custom Claims) & Cloud Firestore |
| **File Storage** | Cloudinary (Spark free-tier compatible media & reference image uploads) |
| **Payments** | Razorpay (Order creation, Checkout signature verification, Webhooks) |
| **Email & OTP** | Resend (Account verification OTP, customer/admin order alerts, status emails) |
| **Deployment** | Vercel (Single monorepo deployment serving `frontend/dist` + `/api/*` serverless) |

---

## Project Structure

```text
TailorConnect-main/
├── api/
│   └── index.js                # Vercel serverless entrypoint exporting the Express app
├── backend/
│   ├── api/index.js            # Standalone backend serverless entrypoint (optional split deploy)
│   ├── src/
│   │   ├── app.js              # Express app setup, middleware, and route mounting
│   │   ├── server.js           # Local HTTP server entrypoint (port 5000)
│   │   ├── config/             # env, firebaseAdmin, razorpay, storage config
│   │   ├── controllers/        # Request handlers for all REST modules
│   │   ├── middleware/         # Firebase ID token auth, RBAC, rate limiter, validation, errors
│   │   ├── providers/          # Cloudinary storage provider
│   │   ├── routes/             # Express routers (/api/auth, /orders, /payments, /admin, etc.)
│   │   ├── scripts/            # setAdminClaim.js & seedInitialData.js
│   │   ├── services/           # Business logic (orders, quotations, inventory, OTP, PDF invoices, etc.)
│   │   ├── utils/              # API response helpers
│   │   └── validators/         # Zod request schemas
│   ├── tests/                  # Node test runner suite (module1.test.js – module8.test.js)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/         # Shared UI components (BrandLogo, Navbar, StatusChip, etc.)
│   │   ├── context/            # Auth & application contexts
│   │   ├── firebase/           # Firebase Web SDK initialization
│   │   ├── layouts/            # PublicLayout, CustomerLayout, AdminLayout
│   │   ├── pages/
│   │   │   ├── public/         # Home, Collections, Design Gallery, Fabrics, Services, Auth, Legal
│   │   │   ├── customer/       # Dashboard, Measurements, Orders, Appointments, Favourites, Payments, Settings
│   │   │   └── admin/          # Dashboard, Orders, Production, Appointments, Customers, Catalog, Inventory, Quotations, Payments, Reviews, Notifications, Reports, Settings
│   │   ├── routes/             # AppRoutes.jsx & ProtectedRoute.jsx
│   │   └── services/           # Frontend API client & Firebase helpers
│   ├── .env.example
│   └── package.json
├── firestore.rules
├── firestore.indexes.json
├── package.json                # Monorepo scripts (install:all, build, test)
└── vercel.json                 # Unified Vercel build & /api/* rewrite configuration
```

---

## Core Features & Routes

### Public Storefront (`PublicLayout`)
- **Pages:** `/` (Home), `/collections`, `/design-gallery`, `/fabrics`, `/services`, `/contact`, `/privacy`, `/terms`, `/design-system`
- **Auth:** `/login` (Customer sign-in with email OTP verification), `/register` (3-step customer onboarding with email OTP & optional body measurements), `/admin/login` (Tailor/Admin login)

### Customer Portal (`/account/*`, protected by `role="customer"`)
- **Dashboard (`/account`):** Quick actions, recent order progress, profile completeness checklist
- **Browse Inside Portal:** `/account/collections`, `/account/design-gallery`, `/account/fabrics`, `/account/services`
- **Measurements (`/account/measurements`):** Body measurement records, measurement guide, and history
- **Orders (`/account/orders`, `/account/orders/new`, `/account/orders/:orderId`):** Custom order creation (garment, design, fabric, reference upload, required measurements), 4-step milestone tracking (`Confirmed` → `Stitching` → `Finishing` → `Ready`), quotation acceptance
- **Appointments (`/account/appointments`, `/account/appointments/book`):** Real-time studio slot booking, rescheduling, and cancellation
- **Favourites (`/account/favourites`):** Saved bespoke designs with category/fabric/colour filtering
- **Payments (`/account/payments/*`):** Checkout with Razorpay (Full / 50% Advance / Custom / Coupon support), saved payment methods summary, transaction history, confirmation status, and downloadable PDF invoices (`/account/payments/invoice/:invoiceId`)
- **Settings & Alerts (`/account/settings`, `/account/notifications`):** Profile, address book, tailoring preferences, security, and notification settings

### Admin / Tailor Portal (`/admin/*`, protected by `role="admin"`)
- **Dashboard (`/admin/dashboard`):** Live Firestore KPIs, Recharts order trends & production breakdown, recent orders, today's studio visits, and priority/low-stock alerts, plus global search (`Ctrl+K`)
- **Orders & Quotations (`/admin/orders`, `/admin/quotations`):** Walk-in/manual order creation, quotation builder with line items & price negotiation history, status updates
- **Production (`/admin/production`):** 6-stage Kanban & list workflow (`pending`, `cutting`, `stitching`, `finishing`, `quality_check`, `completed`), QC verification checklist, deadline tracking
- **Appointments (`/admin/appointments`):** Day/week/month schedule management, booking approvals, working hours & holiday blocks, double-booking prevention
- **Customers (`/admin/customers`):** Customer directory, measurement snapshots, order/payment history, internal notes
- **Catalog & Inventory (`/admin/products`, `/admin/fabrics`, `/admin/inventory`):** Men's & Women's garment catalog, fabric swatches, stock-in/out/adjustment tracking with non-negative stock guards
- **Payments, Reviews, Notifications, Reports & Settings:** `/admin/payments`, `/admin/reviews`, `/admin/notifications`, `/admin/reports`, `/admin/settings`

---

## Backend API Modules (`/api/*`)

| Prefix | Purpose |
| :--- | :--- |
| `/api/health` | Service health check |
| `/api/auth` | Token verification, OTP generation/verification |
| `/api/catalog` & `/api/enquiries` | Public products, designs, fabrics, published reviews, contact enquiries |
| `/api/customers` & `/api/addresses` | Customer onboarding, profile settings, favourites, delivery addresses |
| `/api/measurements` | Customer measurement records & history |
| `/api/orders` & `/api/quotations` | Order placement, tracking milestones, quotation acceptance/rejection |
| `/api/appointments` | Slot availability & customer booking management |
| `/api/payments` | Razorpay order creation, signature verification, webhooks, PDF receipts/invoices |
| `/api/uploads` | Authenticated Cloudinary image uploads |
| `/api/reviews` & `/api/notifications` | Customer reviews & notification feeds |
| `/api/admin/*` | RBAC-protected tailor endpoints for orders, quotations, appointments, payments, catalog, inventory, analytics, notifications, and shop settings |

---

## Environment Variables

Copy the example files and populate your credentials before running locally or deploying:

### 1. Backend (`backend/.env` from `backend/.env.example`)
- `PORT=5000`, `NODE_ENV=development`, `FRONTEND_URL=http://localhost:5173`
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- `INITIAL_ADMIN_EMAIL` (admin account assigned protected custom claims)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `STORAGE_PROVIDER=cloudinary`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### 2. Frontend (`frontend/.env` from `frontend/.env.example`)
- `VITE_API_BASE_URL=http://localhost:5000/api` *(use `/api` for same-origin Vercel deployment)*
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_VAPID_KEY`
- `VITE_RAZORPAY_KEY_ID`

---

## Getting Started Locally

### 1. Install Dependencies
From the repository root:
```bash
npm run install:all
```

### 2. Seed Initial Data & Assign Admin Role (First-Time Setup)
From `backend/`:
```bash
npm run admin:claim
npm run seed
```

### 3. Run Development Servers
In two terminals:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite App (http://localhost:5173)
cd frontend
npm run dev
```

---

## Build & Testing

```bash
# Build frontend production bundle (from repo root)
npm run build

# Run backend test suite (13 tests across modules 1–8)
npm test
```

---

## Deployment (Vercel Monorepo)

The root [`vercel.json`](vercel.json) is configured to deploy both the React/Vite frontend and the Express API from a single Vercel project:
- **Install Command:** `npm --prefix backend install && npm --prefix frontend install --include=dev`
- **Build Command:** `npm --prefix frontend run build`
- **Output Directory:** `frontend/dist`
- **Rewrites:** `/api/(.*)` → `/api/index.js` and `/(.*)` → `/index.html`

Set all backend and `VITE_*` environment variables in your Vercel Project Settings (with `VITE_API_BASE_URL=/api`).
