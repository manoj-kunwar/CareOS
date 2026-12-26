<div align="center">

# 🩺 CareOS — Doctor Appointment & Telemedicine Platform

**A MERN-stack telemedicine platform with real-time video consultations, appointment scheduling and role-based dashboards for Admins, Doctors and Patients.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-doctor--and--patient.vercel.app-22D3EE?style=for-the-badge&logo=vercel&logoColor=white)](https://doctor-and-patient.vercel.app)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com)

<img src="assets/preview.jpg" alt="CareOS preview" width="100%" />

</div>

## 📖 Overview

**CareOS** connects patients with doctors through a single web platform: patients search doctors by speciality, pick an available time slot, book and manage appointments, and join **live video consultations** in the browser. Doctors manage their schedule and profile, while admins approve doctors and oversee platform activity.

The system is split into three decoupled apps sharing one Express REST API:

| App | Description | Live |
|---|---|---|
| **Web app** (`frontend/`) | Patient & doctor experience — search, booking, appointments, video calls, reviews, messaging | [doctor-and-patient.vercel.app](https://doctor-and-patient.vercel.app) |
| **Admin & Doctor dashboard** (`admin/`) | Admin portal (doctors, appointments, reviews, messages) and doctor workspace (schedule, profile, calls) | [doctor-and-patient-admin.vercel.app](https://doctor-and-patient-admin.vercel.app) |
| **REST API** (`backend/`) | JWT auth, RBAC middleware, appointments, video tokens, reviews, uploads | [careos-nmob.onrender.com](https://careos-nmob.onrender.com) |

> **Production status (2026-12-26):** the Render API (`https://careos-nmob.onrender.com/api/health`) is deployed and healthy (`status: ok`, MongoDB `up`, Cloudinary and ZEGO configured), and both Vercel web apps are deployed against it. The API runs on Render's free tier, so the first request after inactivity can take ~50 seconds to wake.

---

## ✨ Key Features

### 👤 Patients
- Register / login with hashed passwords (**bcrypt**) and **stateless JWT** sessions
- Browse doctors by speciality (Cardiologist, Dermatologist, Neurologist, Pediatrician and more)
- View doctor profiles with fees, availability and patient reviews
- **Slot-based appointment booking** with double-booking prevention
- Manage appointments: view upcoming/past bookings and cancel
- **Live video consultation** with the doctor via ZegoCloud WebRTC
- Ask questions from the contact page; replies appear in the patient's messages
- Rate and review doctors; edit or delete your own reviews
- In-app profile management (details, avatar upload) and contact messages

### 🩺 Doctors
- Dedicated dashboard with appointments, earnings and patient details
- Complete or cancel appointments and manage availability slots
- Edit profile, upload profile image (Multer + Cloudinary)
- Join scheduled video consultations from the doctor workspace
- View consultation call history

### 🛡️ Admins
- Database-backed admin accounts with hashed passwords: sign in, create the first admin during setup, and add more admins from the **Admins** page
- Add doctors and toggle their availability
- View all appointments across the platform and cancel if needed
- Moderate reviews (approve / hide / delete)
- Read and manage contact messages
- Platform overview dashboard with charts (Recharts)

### 📹 Real-Time Video Consultations
- **ZegoCloud WebRTC** UIKit integration for browser-based video calls in appointment-specific rooms
- Short-lived room credentials issued per role (`/api/video/token/user`, `/api/video/token/doctor`) only after verifying appointment ownership
- Call logs persisted as call history per appointment

---

## 🎨 Design System — "Clinical Calm"

All three interfaces share one design language: a warm porcelain canvas, evergreen primary, coral vital accent, editorial serif display over a quiet system sans, and a CSS-variable-backed semantic token set (`canvas`, `surface`, `ink`, `line`, `primary`, `accent`, status colours) mapped into Tailwind so light and dark themes stay consistent.

- **Light + dark themes** with a persistent toggle in every patient and staff header, OS-preference following and `theme-color` updates. Theme initialisation runs in `main.jsx` (no inline script, so the strict Vercel CSP is unchanged) and uses local font stacks — no new external origins.
- **Inline-SVG brand lockup** (pulse tile + coral dot + serif wordmark) replaces the old raster logos in the UI.
- **Patient app:** glass sticky navbar with an accessible mobile drawer, editorial home and doctor discovery, shared `DoctorCard`, slot-based booking with a sticky summary, appointment cards with status badges, avatar/profile editor, message inbox, star-review editor, `LegalLayout` for policy pages, `ErrorBoundary`, 404.
- **Admin & Doctor workspace:** sticky glass header, responsive sidebar (icon rail on mobile → labelled rail), KPI dashboards with theme-aware Recharts visuals, filterable appointment/review/inbox cards, grouped add-doctor form with photo preview, doctor profile page with portrait card and practice details — all with skeleton, empty and success states.
- **Accessibility:** one visible `h1` per page, skip link, labelled controls, `aria-current`/`aria-pressed`/`role="switch"`, visible focus rings, `prefers-reduced-motion` support, and colour tokens tuned for contrast in both themes.

A follow-up declutter pass removed legacy unused assets (the old `admin/src/assets` folder and eight unused patient asset files), unused icon paths and redundant UI blocks (footer badge, contact info-card stack, admin quick-actions panel, sidebar promo card, doctor dashboard CTA cards), and moved the desktop navbar breakpoint to `lg` so tablets use the drawer instead of wrapping links.

Full inventory, tokens, before/after notes, the cleanup log and verification evidence: [`docs/CAREOS_UI_REDESIGN.md`](docs/CAREOS_UI_REDESIGN.md).

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend & Admin** | React 19, Vite, React Router, Tailwind CSS (shared "Clinical Calm" design tokens + light/dark themes), Axios, react-toastify, Recharts, ZegoCloud UIKit Prebuilt |
| **Backend** | Node.js, Express, REST APIs |
| **Database** | MongoDB, Mongoose |
| **Auth & Security** | JWT (role-scoped tokens — `authUser`, `authDoctor`, `authAdmin`), bcrypt, CORS allowlist, Helmet security headers, per-endpoint rate limiting, payload validation |
| **Media & Real-time** | Multer, Cloudinary, ZegoCloud WebRTC |
| **Testing** | Node `node:test` + Supertest + `mongodb-memory-server` (API), Vitest + Testing Library (both React apps) |
| **Deployment** | Vercel (web apps), Render (API), MongoDB Atlas |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    P[Patient Web App] -->|JWT| API[Express REST API]
    D[Doctor / Admin Dashboard] -->|JWT| API
    API --> MW[Auth & Role Middleware]
    MW --> R[Routes: user · doctor · admin · video · reviews · contact]
    R --> M[(MongoDB Atlas)]
    R --> Z[ZegoCloud Room Tokens]
    P <-->|WebRTC Video| Z
    D <-->|WebRTC Video| Z
    R --> C[Cloudinary Uploads]
```

### Project Structure

```
CareOS/
├── frontend/                # Patient & doctor web app (React + Vite + Tailwind)
│   └── src/
│       ├── pages/           # Home, Doctors, Appointment, MyAppointments, MyProfile…
│       ├── components/      # Navbar, VideoCallRoom, ReviewSection, speciality navigation…
│       ├── hooks/           # usePageMeta (title, canonical, OG/Twitter)
│       ├── context/         # AppContext, provider, api helpers
│       ├── utils/           # slot formatting/availability, doctor filters, image allow-list, profile mapping
│       └── test/            # Vitest + Testing Library suites
├── admin/                   # Admin & doctor dashboard (React + Vite + Tailwind)
│   └── src/
│       ├── pages/Admin/     # Dashboard, AddDoctor, DoctorsList, AllAppointments, Messages, Reviews, Admins
│       ├── pages/Doctor/    # DoctorDashboard, DoctorAppointments, DoctorProfile
│       └── test/            # Vitest + Testing Library suites
└── backend/                 # Express + MongoDB REST API
    ├── routes/              # userRouter, doctorRoute, adminRoute, videoRoute, reviewsRoute, contactRoutes
    ├── controllers/         # Business logic for each resource
    ├── middlewares/         # auth (role-scoped tokens), identify, multer, cors, rateLimit, securityHeaders
    ├── models/              # User, Doctor, Appointment, Review, Message
    ├── utils/               # http helpers, slot logic, ZEGO Token04 signer, logger, redaction
    ├── tests/               # node:test + Supertest suites
    └── config/              # env validation, MongoDB (retry + readiness), Cloudinary connections
```

### API Reference

| Prefix | Endpoints |
|---|---|
| `/api/health` | `GET` readiness probe (200 only when MongoDB answers; 503 JSON otherwise) |
| `/api/user` | `register`, `login`, `get-profile`, `update-profile`, `book-appointment`, `appointments`, `cancel-appointment` |
| `/api/doctor` | `list`, `:id/slots`, `login`, `appointments`, `complete-appointment`, `cancel-appointment`, `dashboard`, `profile`, `update-profile`, `upload-image` |
| `/api/admin` | `registration-status`, `register`, `login`, `admins` (GET/POST), `add-doctor`, `all-doctors`, `change-availability`, `appointments`, `cancel-appointment`, `complete-appointment`, `dashboard` |
| `/api/video` | `token/user`, `token/doctor`, `log`, `history/:appointmentId` |
| `/api/reviews` | `add`, `:doctorId`, `:id`, `admin/all`, `admin/toggle`, `admin/:id` |
| `/api/contact` | `send`, `list`, `user/:userId`, `doctor/:doctorId`, `update/:id`, `delete/:id` |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20.19+ (required by Mongoose 9 / the MongoDB Node driver)
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- Free Cloudinary account and ZegoCloud project (App ID + Server Secret)

### 1. Clone the repository
```bash
git clone https://github.com/manoj-kunwar/CareOS.git
cd CareOS
```

### 2. Set up the backend
```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and fill in real values:
```env
PORT=4000
NODE_ENV=development
CLIENT_URLS=http://localhost:5173,http://localhost:5174
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/careos

CLOUDINARY_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_SECRET_KEY=your_cloudinary_api_secret

JWT_SECRET=replace-with-a-long-random-secret

# Optional first-run bootstrap: seeds the first admin account in MongoDB once
# when no admin exists yet. Admin login itself is always checked against MongoDB.
# ADMIN_EMAIL=admin@careos.local
# ADMIN_PASSWORD=replace-with-a-strong-password
# ADMIN_NAME=Administrator

ZEGO_APP_ID=your_zegocloud_app_id
ZEGO_SERVER_SECRET=your-32-character-server-secret
```

| Variable | Required | Notes |
|---|---|---|
| `CLIENT_URLS` | Yes in production | Comma-separated allowed origins (patient site + admin panel). |
| `MONGODB_URI` | Yes | Atlas or local MongoDB connection string. |
| `JWT_SECRET` | Yes | Long random string used to sign role-scoped tokens. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | No (first-run bootstrap) | Optional one-time seed for the first admin account when the `admins` collection is empty. Passwords are hashed with bcrypt; login is always checked against MongoDB. Leave unset to create the first admin from the login page instead. |
| `CLOUDINARY_*` | For uploads | Doctor/patient photos are stored in Cloudinary. |
| `ZEGO_APP_ID` / `ZEGO_SERVER_SECRET` | For video calls | `ZEGO_SERVER_SECRET` is exactly 32 characters and stays server-side; room tokens are signed with ZEGO Token04. |
| `RATE_LIMIT_*` | No | Optional overrides for the per-endpoint rate limits (see [Security](#-security--operations)). |

Environment variables are validated at startup. Missing required variables, placeholder values, a malformed `MONGODB_URI` or an invalid `PORT` abort the boot with a clear log line naming the variable (values and secrets are never printed). MongoDB connection attempts, Cloudinary configuration and optional video configuration are logged with timestamps so Render deploy logs show exactly where startup stopped. `GET /api/health` returns `503` JSON when MongoDB is unreachable and only reports `200 ok` when a database ping succeeds.

**Admin accounts:** admin login is database-backed (`admins` collection, bcrypt-hashed passwords). If `ADMIN_EMAIL`/`ADMIN_PASSWORD` are set and no admin exists yet, the server hashes and stores that account at boot (logged without secrets); after that the env vars are never used for login. Without them, the login page offers **Create the first admin account** while the collection is empty. Once any admin exists, public registration closes and signed-in admins can add more accounts from **Admins** (`GET/POST /api/admin/admins`).

Start the API:
```bash
npm start
# → http://localhost:4000
```

### 3. Run the web app
```bash
cd ../frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_BACKEND_URL=http://localhost:4000
VITE_SITE_URL=https://doctor-and-patient.vercel.app
```
`VITE_SITE_URL` is optional and only controls the canonical / Open Graph URLs.

Both Vite apps commit a public `.env.production` with the live API URL, so a Vercel build works even if dashboard environment variables are not set (dashboard variables take precedence). Each app also ships a `vercel.json` with SPA rewrites so deep links such as `/doctors` and `/admin-dashboard` resolve to `index.html` instead of returning a 404.

```bash
npm run dev
# → http://localhost:5173
```

### 4. Run the admin & doctor dashboard
```bash
cd ../admin
npm install
```

Copy `admin/.env.example` to `admin/.env`:
```env
VITE_BACKEND_URL=http://localhost:4000
VITE_PATIENT_APP_URL=http://localhost:5173
```

```bash
npm run dev
```

---

## ⚙️ Engineering Highlights

- **Role-based access control without server-side sessions** — every request carries a signed JWT; composable middleware (`authUser`, `authDoctor`, `authAdmin`) verifies the token and role before any controller runs. Admin tokens carry the admin's database id and are re-checked against the `admins` collection on every request, so deleting an admin invalidates their sessions immediately.
- **Defence in depth** — Helmet security headers on the API, security headers + strict CSP on both Vercel apps, an explicit CORS allowlist, and IP-based rate limits on registration, logins, contact and review submissions.
- **Server-signed video tokens** — ZEGO Token04 credentials are signed on the server with `ZEGO_SERVER_SECRET`; the browser only ever receives the short-lived room token.
- **Atomic, format-safe slot booking** — slot times are canonicalised (`H:MM AM/PM`) and matched with a case/spacing-insensitive regex, so legacy spellings of the same clock time cannot be double-booked. Bookings use an atomic guarded update (conflict → `409`) and cancellations release slots with an atomic `$pull` + empty-day cleanup, preventing lost updates under concurrency.
- **Single-round-trip appointment queries** — MongoDB aggregation pipelines join doctor and appointment data instead of N+1 lookups.
- **Modular service boundaries** — Cloudinary, ZegoCloud and auth logic live in small utilities (`utils/`, `middlewares/`) instead of controllers.
- **Decoupled frontends** — patient app and admin/doctor dashboard deploy independently against the same API and share the same design tokens.
- **Accessible, SEO-ready UI** — semantic landmarks, one `h1` per page, labelled forms, skip link, per-route titles/descriptions/canonical/OG tags, `robots.txt` and `sitemap.xml`; light/dark "Clinical Calm" themes with no inline scripts or external font origins so the strict Vercel CSP stays intact.

---

## 🔐 Security & Operations

### Rate limiting

IP-based limits are applied per endpoint (not one shared bucket), so hitting one limit never locks a user out of unrelated routes. Responses use standard `RateLimit` headers, `Retry-After` and a JSON body `{ "success": false, "message": "...", "retryAfter": <seconds> }` with HTTP `429`.

| Scope | Default limit | Window | Environment overrides |
|---|---|---|---|
| `POST /api/user/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `POST /api/user/login` | 20 | 15 minutes | `RATE_LIMIT_PATIENT_LOGIN_MAX`, `RATE_LIMIT_PATIENT_LOGIN_WINDOW_MS` |
| `POST /api/doctor/login` | 20 | 15 minutes | `RATE_LIMIT_DOCTOR_LOGIN_MAX`, `RATE_LIMIT_DOCTOR_LOGIN_WINDOW_MS` |
| `POST /api/admin/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `POST /api/admin/login` | 10 | 15 minutes | `RATE_LIMIT_ADMIN_LOGIN_MAX`, `RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS` |
| `POST /api/contact/send` | 5 | 15 minutes | `RATE_LIMIT_CONTACT_MAX`, `RATE_LIMIT_CONTACT_WINDOW_MS` |
| `POST /api/reviews/add` | 10 | 1 hour | `RATE_LIMIT_REVIEW_MAX`, `RATE_LIMIT_REVIEW_WINDOW_MS` |
| All `/api/*` except `/api/health` | 1000 | 15 minutes | `RATE_LIMIT_GLOBAL_MAX`, `RATE_LIMIT_GLOBAL_WINDOW_MS` |

The service trusts exactly one proxy hop (`trust proxy = 1`) so `req.ip` is the client IP Render sees in `X-Forwarded-For` and clients cannot spoof it. There are no password reset/change endpoints in CareOS, so no password-specific limiter is needed. The default in-memory store is per process and matches Render's single instance; if the API is ever scaled horizontally, pass a shared store (e.g. `rate-limit-redis`) to `createRateLimiter`.

### Security headers

- **API (Helmet):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`, plus Helmet defaults such as COOP and `X-DNS-Prefetch-Control`.
- **Vercel apps (`frontend/vercel.json`, `admin/vercel.json`):** the same baseline headers with a CSP that allows only the app's own assets, the Render API, Cloudinary images and ZEGO signalling/media (`*.zegocloud.com`, `*.zego.im`, `*.coolbcloud.com`). `camera=(self)` and `microphone=(self)` keep video consultations working. If the API URL changes, update `connect-src` in both `vercel.json` files together with `.env.production`.
- The Vercel CSP intentionally allows `'unsafe-eval'` and the SHA-256 hash of ZEGO UIKit's inline logging bootstrap script (required by the ZEGO SDK). If the ZEGO SDK is upgraded, re-check the browser console for CSP messages and refresh the hash if the SDK's inline script changed.

### Render deployment checklist

1. **Root Directory:** `backend` · **Build Command:** `npm ci` (or `npm install`) · **Start Command:** `npm start` · **Health Check Path:** `/api/health`.
2. **Runtime:** Node.js 20.19 or newer (Render's current Node 22 LTS is fine). `PORT` is provided by Render; do not hardcode it.
3. **Required environment variables:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`. Optional first-run bootstrap: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (seeds the first DB admin once, then unused for login) and `ADMIN_NAME`. Optional but needed for full functionality: `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `ZEGO_APP_ID`, `ZEGO_SERVER_SECRET`, `CLIENT_URLS` (defaults already allow both Vercel origins and localhost).
4. Open the service's **Logs** after a deploy: startup logs list every variable as `set`/`missing`, the MongoDB host (credentials removed), each connection attempt, Cloudinary/ZEGO status, the listening port, and a final `CareOS API listening on 0.0.0.0:<port>` line. A crash before that line names the failing configuration variable or the MongoDB connection error.
5. Verify with `curl -i https://careos-nmob.onrender.com/api/health` — a healthy service returns `200` with `"status":"ok"` and `"checks":{"database":{"status":"up"}}`.

### Documentation

| Document | Contents |
|---|---|
| [`docs/CAREOS_UI_REDESIGN.md`](docs/CAREOS_UI_REDESIGN.md) | "Clinical Calm" redesign: references, tokens, themes, component inventory, before/after, accessibility, verification evidence and limitations |
| [`docs/CAREOS_FINAL_AUDIT.md`](docs/CAREOS_FINAL_AUDIT.md) | Bug register (B1–B15, F1–F7), root causes, implemented fixes and known limitations |
| [`docs/CAREOS_SECURITY_AUDIT.md`](docs/CAREOS_SECURITY_AUDIT.md) | Security review, fixes, local runtime probes and residual risks |
| [`docs/CAREOS_TESTING_REPORT.md`](docs/CAREOS_TESTING_REPORT.md) | Final test counts, local end-to-end results, viewport matrix, production checks and test gaps |
| [`docs/CAREOS_DEPLOYMENT_GUIDE.md`](docs/CAREOS_DEPLOYMENT_GUIDE.md) | Render / Vercel / Atlas / Cloudinary / ZEGO configuration, restore checklist and troubleshooting |
| [`docs/FINAL_PRODUCTION_VERIFICATION.md`](docs/FINAL_PRODUCTION_VERIFICATION.md) | Production verification record and earlier live smoke evidence |

---

## 🧪 Testing & Quality Checks

| App | Lint | Tests | Production build |
|---|---|---|---|
| `backend/` | — | `npm test` → **117 passing** (35 files) | `npm start` |
| `frontend/` | `npm run lint` | `npm test` → **37 passing** (10 files) | `npm run build` |
| `admin/` | `npm run lint` | `npm test` → **28 passing** (7 files) | `npm run build` |

```bash
# API — node:test + supertest + in-memory MongoDB (no external services needed)
cd backend && npm test

# Patient web app
cd frontend && npm run lint && npm test && npm run build

# Admin & doctor panel
cd admin && npm run lint && npm test && npm run build
```

Backend tests cover auth/RBAC, appointment booking conflicts and cancellation, reviews moderation, contact authorization, video token issuance and dashboard stats, plus the production hardening suite: security headers, CORS allowlist enforcement, invalid/expired/wrong-role JWTs, cross-patient access, per-endpoint rate limits (within limit, 429 format, `Retry-After`, independent buckets), environment validation, secret redaction, readiness semantics and a real `server.js` boot → ready → database-outage → graceful-shutdown test. Regression tests added in the final audit cover canonical slot times (legacy variants, impossible dates, concurrent cancel + book), atomic slot release when a user record is missing, 72-byte password limits (ASCII and multibyte), concurrent duplicate registration and reviews (one `200`, one `409`), server-derived review author names, profile validation, video timestamp/history bounds, upload error handling and doctor image URL validation. Frontend tests cover page metadata, slot formatting and availability, doctor city/speciality filters, profile field mapping, image upload allow-listing, login validation, review submission, theme helpers and display formatters; admin tests cover login per role, first-admin registration, creating additional admins, message replies/deletion, formatting helpers, image allow-listing, the speciality list and theme helpers.

An end-to-end Playwright run (local harness: real API code + in-memory MongoDB + Cloudinary-compatible upload stub + sandbox ZEGO credentials) exercised the full patient, doctor and admin journeys, 6 responsive widths and 32 API security probes — **24/24 workflows, 271/271 checks and 90/90 viewport checks passed**. The redesign round re-ran the same suite with unchanged assertions and added a design audit of 18 routes across 6 widths in light mode and 2 in dark mode — **144/144 audits passed** (no horizontal overflow, one visible `h1` per page, labelled controls, zero unexpected console errors). Live third-party integrations (real Cloudinary uploads, two-browser ZEGO video) and live production workflows remain unverified while the Render API is down; details and limitations are in [`docs/CAREOS_TESTING_REPORT.md`](docs/CAREOS_TESTING_REPORT.md) and [`docs/CAREOS_UI_REDESIGN.md`](docs/CAREOS_UI_REDESIGN.md).

---

## 🗺️ Roadmap

- [ ] Online payments for consultations (appointments are currently booked without taking payment online)
- [ ] Digital prescriptions and downloadable consultation summaries
- [ ] Email/SMS appointment reminders
- [x] Automated API tests (node:test + Supertest) and component tests (Vitest + Testing Library)

---

## 👤 Author

**Manoj Kunwar** — B.Tech CSE '27, Parul University

[![Portfolio](https://img.shields.io/badge/Portfolio-000000?style=flat-square&logo=vercel&logoColor=white)](https://portfolio-three-ashen-84.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-manoj--kunwar-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/manoj-kunwar)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-manoj--kunwar56-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/manoj-kunwar56)

---

<div align="center">
  <i>If you like this project, consider giving it a ⭐ — it helps a lot!</i>
</div>
