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
| **Admin & Doctor dashboard** (`admin/`) | Admin portal (doctors, appointments, reviews, messages) and doctor workspace (schedule, profile, calls) | Run locally from `admin/` |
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
| **Frontend & Admin** | React 19, Vite, React Router, Tailwind CSS, Axios, react-toastify, Recharts, ZegoCloud UIKit Prebuilt |
| **Backend** | Node.js, Express, REST APIs |
| **Database** | MongoDB, Mongoose |
| **Auth & Security** | JWT (role-scoped tokens — `authUser`, `authDoctor`, `authAdmin`), bcrypt, CORS middleware, payload validation |
| **Media & Real-time** | Multer, Cloudinary, ZegoCloud WebRTC |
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
│       ├── components/      # Navbar, VideoCallRoom, speciality navigation…
│       └── context/         # AppContext (auth, doctors, appointments)
├── admin/                   # Admin & doctor dashboard (React + Vite + Tailwind)
│   └── src/
│       ├── pages/Admin/     # Dashboard, AddDoctor, DoctorsList, AllAppointments, Messages, Reviews
│       └── pages/Doctor/    # DoctorDashboard, DoctorAppointments, DoctorProfile
└── backend/                 # Express + MongoDB REST API
    ├── routes/              # userRouter, doctorRoute, adminRoute, videoRoute, reviewsRoute, contactRoutes
    ├── controllers/         # Business logic for each resource
    ├── middlewares/         # authUser, authDoctor, authAdmin, multer, cors
    ├── models/              # User, Doctor, Appointment, Review, Message
    └── config/              # MongoDB, Cloudinary connections
```

### API Reference

| Prefix | Endpoints |
|---|---|
| `/api/user` | `register`, `login`, `get-profile`, `update-profile`, `book-appointment`, `appointments`, `cancel-appointment` |
| `/api/doctor` | `list`, `login`, `appointments`, `complete-appointment`, `cancel-appointment`, `dashboard`, `profile`, `update-profile`, `upload-image` |
| `/api/admin` | `add-doctor`, `login`, `all-doctors`, `change-availability`, `appointments`, `cancel-appointment`, `dashboard` |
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

Create `backend/.env`:
```env
PORT=4000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/careos

CLOUDINARY_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_SECRET_KEY=your_cloudinary_api_secret

JWT_SECRET=your_jwt_secret

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password

ZEGO_APP_ID=your_zegocloud_app_id
ZEGO_SERVER_SECRET=your_zegocloud_server_secret
```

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

Create `frontend/.env`:
```env
VITE_BACKEND_URL=http://localhost:4000
```

```bash
npm run dev
# → http://localhost:5173
```

### 4. Run the admin & doctor dashboard
```bash
cd ../admin
npm install
```

Create `admin/.env`:
```env
VITE_BACKEND_URL=http://localhost:4000
```

```bash
npm run dev
```

---

## ⚙️ Engineering Highlights

- **Role-based access control without server-side sessions** — every request carries a signed JWT; composable middleware (`authUser`, `authDoctor`, `authAdmin`) verifies the token and role before any controller runs. Admin tokens are validated against the configured admin identity.
- **Ownership-checked video tokens** — the API issues ZegoCloud room credentials only if the caller owns the appointment and the appointment is not cancelled.
- **Single-round-trip appointment queries** — MongoDB aggregation pipelines join doctor and appointment data instead of N+1 lookups.
- **Modular service boundaries** — Cloudinary, ZegoCloud and Mapbox integrations are isolated from controllers for easier testing and reuse.
- **Decoupled frontends** — patient/doctor app and admin/doctor dashboard deploy independently against the same API.

---

## 🗺️ Roadmap

- [ ] Online payments for consultations (Razorpay integration scaffolded in backend dependencies)
- [ ] Digital prescriptions and downloadable consultation summaries
- [ ] Email/SMS appointment reminders
- [ ] Automated API tests with Jest + Supertest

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
