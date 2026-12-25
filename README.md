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
| **REST API** (`backend/`) | JWT auth, RBAC middleware, appointments, video tokens, reviews, uploads | [careos-ljoq.onrender.com](https://careos-ljoq.onrender.com) |

> Hosted on Render's free tier — the API may take a few seconds to wake up on the first request.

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

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend & Admin** | React 19, Vite, React Router, Tailwind CSS (shared design tokens), Axios, react-toastify, Recharts, ZegoCloud UIKit Prebuilt |
| **Backend** | Node.js, Express, REST APIs |
| **Database** | MongoDB, Mongoose |
| **Auth & Security** | JWT (role-scoped tokens — `authUser`, `authDoctor`, `authAdmin`), bcrypt, CORS middleware, payload validation |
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
│       └── test/            # Vitest + Testing Library suites
├── admin/                   # Admin & doctor dashboard (React + Vite + Tailwind)
│   └── src/
│       ├── pages/Admin/     # Dashboard, AddDoctor, DoctorsList, AllAppointments, Messages, Reviews
│       ├── pages/Doctor/    # DoctorDashboard, DoctorAppointments, DoctorProfile
│       └── test/            # Vitest + Testing Library suites
└── backend/                 # Express + MongoDB REST API
    ├── routes/              # userRouter, doctorRoute, adminRoute, videoRoute, reviewsRoute, contactRoutes
    ├── controllers/         # Business logic for each resource
    ├── middlewares/         # auth (role-scoped tokens), identify, multer, cors
    ├── models/              # User, Doctor, Appointment, Review, Message
    ├── utils/               # http helpers, slot logic, ZEGO Token04 signer
    ├── tests/               # node:test + Supertest suites
    └── config/              # MongoDB, Cloudinary connections
```

### API Reference

| Prefix | Endpoints |
|---|---|
| `/api/user` | `register`, `login`, `get-profile`, `update-profile`, `book-appointment`, `appointments`, `cancel-appointment` |
| `/api/doctor` | `list`, `:id/slots`, `login`, `appointments`, `complete-appointment`, `cancel-appointment`, `dashboard`, `profile`, `update-profile`, `upload-image` |
| `/api/admin` | `add-doctor`, `login`, `all-doctors`, `change-availability`, `appointments`, `cancel-appointment`, `complete-appointment`, `dashboard` |
| `/api/video` | `token/user`, `token/doctor`, `log`, `history/:appointmentId` |
| `/api/reviews` | `add`, `:doctorId`, `:id`, `admin/all`, `admin/toggle`, `admin/:id` |
| `/api/contact` | `send`, `list`, `user/:userId`, `doctor/:doctorId`, `update/:id`, `delete/:id` |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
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
ADMIN_EMAIL=admin@careos.local
ADMIN_PASSWORD=replace-with-a-strong-password

ZEGO_APP_ID=your_zegocloud_app_id
ZEGO_SERVER_SECRET=your-32-character-server-secret
```

| Variable | Required | Notes |
|---|---|---|
| `CLIENT_URLS` | Yes in production | Comma-separated allowed origins (patient site + admin panel). |
| `MONGODB_URI` | Yes | Atlas or local MongoDB connection string. |
| `JWT_SECRET` | Yes | Long random string used to sign role-scoped tokens. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Yes | Credentials for the admin panel. |
| `CLOUDINARY_*` | For uploads | Doctor/patient photos are stored in Cloudinary. |
| `ZEGO_APP_ID` / `ZEGO_SERVER_SECRET` | For video calls | `ZEGO_SERVER_SECRET` is exactly 32 characters and stays server-side; room tokens are signed with ZEGO Token04. |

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

- **Role-based access control without server-side sessions** — every request carries a signed JWT; composable middleware (`authUser`, `authDoctor`, `authAdmin`) verifies the token and role before any controller runs. Admin tokens are validated against the configured admin identity.
- **Server-signed video tokens** — ZEGO Token04 credentials are signed on the server with `ZEGO_SERVER_SECRET`; the browser only ever receives the short-lived room token.
- **Atomic slot booking** — bookings use a `$ne` guard on the doctor's `slots_booked` map and return `409` on conflicts, so two patients can never hold the same slot.
- **Single-round-trip appointment queries** — MongoDB aggregation pipelines join doctor and appointment data instead of N+1 lookups.
- **Modular service boundaries** — Cloudinary, ZegoCloud and auth logic live in small utilities (`utils/`, `middlewares/`) instead of controllers.
- **Decoupled frontends** — patient app and admin/doctor dashboard deploy independently against the same API and share the same design tokens.
- **Accessible, SEO-ready UI** — semantic landmarks, one `h1` per page, labelled forms, skip link, per-route titles/descriptions/canonical/OG tags, `robots.txt` and `sitemap.xml`.

---

## 🧪 Testing & Quality Checks

| App | Lint | Tests | Production build |
|---|---|---|---|
| `backend/` | — | `npm test` → **55 passing** (19 suites) | `npm start` |
| `frontend/` | `npm run lint` | `npm test` → **14 passing** (4 files) | `npm run build` |
| `admin/` | `npm run lint` | `npm test` → **11 passing** (3 files) | `npm run build` |

```bash
# API — node:test + supertest + in-memory MongoDB (no external services needed)
cd backend && npm test

# Patient web app
cd frontend && npm run lint && npm test && npm run build

# Admin & doctor panel
cd admin && npm run lint && npm test && npm run build
```

Backend tests cover auth/RBAC, appointment booking conflicts and cancellation, reviews moderation, contact authorization, video token issuance and dashboard stats. Frontend tests cover page metadata, slot-date formatting, login validation and review submission; admin tests cover login per role, message replies/deletion and formatting helpers.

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
