# Kitchen Marketplace & Artisan Cloud Kitchen Platform

An enterprise-grade, multi-vendor culinary marketplace and customizable kitchen portfolio platform. Designed to connect home chefs, boutique culinary artisans, and cloud kitchens with customers seeking authentic, scheduled, and on-demand dining experiences across Turkey, the Middle East, and globally.

---

## 🌟 Key Platform Pillars

1. **Dual Discovery & Showcase Architecture:**
   - **The Marketplace:** Proximity-based discovery, cuisine search, ratings, offers, and cross-kitchen exploration.
   - **Artisan Portfolio Storefronts:** Dedicated, customizable URLs (`/kitchen/:slug`) with personalized theme colors, hero banners, Instagram-style food reels, chef biographies, and direct WhatsApp contact.
2. **Three-Tier Ordering Engine:**
   - **Immediate On-Demand:** Fast dispatch and prep for instant dining.
   - **Scheduled Pre-orders:** Advance date & time slot reservations for parties, catering, and daily specials.
   - **Automated Recurring Subscriptions:** Weekly recurring meals (e.g. Every Monday & Thursday at 1:00 PM).
3. **Pluggable Multi-tier Payment Gateway:**
   - Cash on Delivery (COD).
   - Bank Wire / IBAN Transfer with receipt slip upload & WhatsApp verification.
   - Online Payment Gateways (Stripe, Iyzico, PayPal) via a unified `PaymentStrategy` interface.
4. **Real-time Operations & Audio Dispatch:**
   - Instant visual and audio alarms ("Ding!") for new orders on the kitchen tablet dashboard.
   - Live order lifecycle tracking for customers (Accepted → Preparing → Ready → Out for Delivery → Completed).
5. **Trilingual & Native Bi-directional UI (i18n + RTL/LTR):**
   - Full support for **Arabic (`ar` - Native RTL)**, **English (`en`)**, and **Turkish (`tr`)**.
   - Premium Arabic typography (`IBM Plex Sans Arabic`, `Almaraii`) and automatic layout flipping.
6. **Role-Based Control & Governance:**
   - **Customer Portal:** Browse, search, order, schedule, review, and track orders.
   - **Kitchen Dashboard:** Real-time order dispatch, dynamic menu management, custom themes, operating hours, and sales analytics.
   - **Super-Admin Panel:** Kitchen onboarding, verification, commission management, platform logs, and customer support.

---

## 🏗️ Architecture & Directory Layout

```
kitchen/
├── backend/                  # RESTful & Real-time API Service (PostgreSQL, Redis, Celery / SignalR)
│   ├── api/                  # Endpoints & Serializers
│   ├── core/                 # Auth, RBAC, Base Models & Security
│   ├── kitchens/             # Kitchen Profiles, Theme Config, Portfolio Media
│   ├── menus/                # Categories, Menu Items, Modifier Groups
│   ├── orders/               # State Machine, Pre-orders & Recurring Schedules
│   └── payments/             # Pluggable Payment Strategies (COD, IBAN, Stripe, Iyzico)
├── frontend/                 # React 19 + Vite + TypeScript + Tailwind CSS + shadcn/ui
│   ├── src/
│   │   ├── apps/
│   │   │   ├── marketplace/  # Customer Discovery, Search, Cart, Checkout
│   │   │   ├── kitchen/      # Kitchen Tablet Dashboard & Menu/Storefront Customizer
│   │   │   └── admin/        # Platform Oversight & System Control
│   │   ├── components/ui/    # Accessible shadcn/ui primitives
│   │   ├── i18n/             # ar, en, tr dictionaries and RTL/LTR logic
│   │   └── services/         # API & Real-time WebSocket clients
├── mobile/                   # Future Cross-Platform App (React Native / Flutter)
├── docs/                     # Specifications, DB Schemas & API Documentation
└── plan.md                   # Initial Product Requirements Document
```

---

## 📋 Comprehensive Architecture Document
For full competitor benchmarks (Trendyol, MenuX, Hepsiburada, Wakf), detailed PostgreSQL entity relationships, and security protocols, refer to the [Master Architecture Blueprint](file:///C:/Users/ahmed/.gemini/antigravity-ide/brain/fed3c620-fa34-4bce-b366-497d6ebc5e2f/kitchen_master_research_and_plan.md).

---

## 🚀 Quickstart & Running Locally

### 1. Frontend (React 19 + Vite + TypeScript + Tailwind CSS)
```bash
cd frontend
npm install
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** to access the live platform with instant Arabic (RTL) / English / Turkish language switching.

### 2. Backend (.NET 9 Web API + PostgreSQL + SignalR)
```bash
cd backend
dotnet restore
dotnet run
```
The API server runs on `http://localhost:5282` exposing:
- REST Endpoints: `/api/kitchens`, `/api/orders`, `/api/auth/login`, `/api/auth/token`, `/api/auth/verify`, `/api/upload`
- Real-time SignalR Hub: `/hubs/kitchen-alarm`
- PostgreSQL: Connected to `localhost:5432` (`kitchen_db`) configured via `backend/.env`

---

### 3. Cryptographic JWT Authentication & Expiration Settings

- **HMAC-SHA256 Signing:** Signed using `JWT_SECRET` in `backend/.env`.
- **Configurable Expiration:**
  - Standard expiring tokens: set `JWT_EXPIRATION_DAYS=7` (or 30, 365, etc.).
  - Permanent / Non-expiring tokens ("Over all"): set `JWT_EXPIRATION_DAYS=0` or `never` in `backend/.env`.
- **Fetch Active Token:**
  ```bash
  curl http://localhost:5282/api/auth/token?role=admin
  ```
- **Verify Token:**
  ```bash
  curl -H "Authorization: Bearer <TOKEN>" http://localhost:5282/api/auth/verify
  ```
- **UI Token Inspector:** Click the **JWT key icon** in the top navigation bar to inspect claims, copy the active token with 1 click, or verify it against ASP.NET Core middleware in real time.



