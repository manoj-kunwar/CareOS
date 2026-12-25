# CareOS — End-to-End Testing Report

**Date:** 2026-12-25 / 2026-12-26 IST
**Repository:** `manoj-kunwar/CareOS`, branch `main`
**Baseline:** `345a70f` · **Runtime:** Node v22.23.5, npm 10.9.9, macOS arm64 (timezone IST)
**Companion documents:** `CAREOS_FINAL_AUDIT.md` (bugs & fixes), `CAREOS_SECURITY_AUDIT.md` (security), `CAREOS_DEPLOYMENT_GUIDE.md` (deployment), `FINAL_PRODUCTION_VERIFICATION.md` (earlier production baseline).

> Evidence rule: every number below is copied from the final command output or the saved JSON result file of this round. Where a check ran against local stubs or could not run against production, that is stated explicitly. Nothing is inferred from unit tests alone for live integrations.

---

## 1. Result summary

| Layer | Final result | Evidence |
|---|---|---|
| Backend automated tests | **112 / 112 passed**, 32 suites, 0 failed, 0 skipped (~27.4 s) | `cd backend && npm test` |
| Frontend unit tests | **27 / 27 passed**, 8 files | `cd frontend && npm test` |
| Admin unit tests | **13 / 13 passed**, 5 files | `cd admin && npm test` |
| Frontend lint + production build | **PASS** | `npm run lint`, `npm run build` (default env → Render API URL) |
| Admin lint + production build | **PASS** | `npm run lint`, `npm run build` (default env → Render API URL) |
| Dependency audit (`--omit=dev`) | **0 / 0 / 0 vulnerabilities** (backend / frontend / admin) | `npm audit --omit=dev` |
| Local E2E (Playwright + Chromium, QA backend) | **24 / 24 workflows passed**, **271 / 271 checks passed** | `/tmp/careos-qa/e2e-results.json` |
| Responsive viewport sweep (local E2E) | **90 / 90 checks passed** (15 routes × 6 widths) | Same file (`viewport[]`) |
| Local API runtime security probes | **32 / 32 passed** | Same file (stage G) |
| Unexpected browser console errors (local E2E) | **0** (3 total: 1 deliberate 401, 2 ZEGO sandbox camera-permission errors) | Same file (`consoleErrors[]`) |
| Production Render API (`careos-ljoq.onrender.com`) | **BLOCKED** — HTTP 000 after 25 s | `curl -m 25` |
| Live production workflows (patient / doctor / admin / video) | **BLOCKED** — Render API unreachable, no production test accounts supplied | See §5 |
| Live production smoke of deployed Vercel apps | **Reachable**: patient 200 (0.88 s), admin 200 (0.76 s); earlier 56/56 view sweep | `curl`, prior `live-smoke-results.json` |

**Test verdict:** the code in this repository passed every local automated and end-to-end check executed in this round. **The production deployment is NOT production-ready** because the Render API is down, which blocks all live API workflows, live security probes and live third-party checks.

---

## 2. Automated test suites

### 2.1 Backend — `node:test` + Supertest + `mongodb-memory-server`

Final run: **112 tests, 32 suites, 112 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo.**

| File | Tests | What it covers |
|---|---|---|
| `tests/appointments.test.js` | 21 | Canonical slot normalisation, conflicts, invalid/impossible dates, legacy stored format release, concurrent cancel+book (no lost update), deleted-user booking releases slot, complete/cancel flows |
| `tests/auth.test.js` | 15 | Patient register/login, JWT guards, password byte limits (ASCII + multibyte), concurrent duplicate registration (200/409), profile validation, name/phone/dob/gender, missing user → 404 |
| `tests/units.test.js` | 12 | Pure helpers: slot parsing/formatting/pattern matching, date validation, helpers |
| `tests/reviews.test.js` | 8 | Server-side `patientName`, one review per patient/doctor, concurrent duplicate (one 200, one 409), rating aggregate sync, moderation, ownership |
| `tests/video.test.js` | 8 | Token issuance/shape, appointment ownership, cancelled rejection, invalid/reversed timestamps, history cap at 50, role-derived `initiatedBy` |
| `tests/contact-and-admin.test.js` | 11 | Contact send/list/reply/delete, optional-auth sender typing (`identify` with invalid patient + valid doctor token), admin login normalisation, add-doctor upload errors (wrong field → 400, SVG → 400, size), doctor profile update preserves `available`, foreign/invalid image URL ignored |
| `tests/security.test.js` | 13 | Headers, CORS, token tampering/expiry/wrong role, cross-patient access, anonymous video access |
| `tests/rateLimit.test.js` | 8 | Per-IP limits, 429 body + `Retry-After` + headers, independent buckets |
| `tests/startup.test.js` | 13 | Environment validation, placeholder rejection, secret redaction, readiness semantics |
| `tests/boot.test.js` | 3 | Real `server.js` child process: boot → health 200 → MongoDB stop → health 503 → SIGTERM graceful exit |
| **Total** | **112** | |

**Added in this round (+20):** appointments +8, auth +3, contact-and-admin +3, reviews +2, units +2, video +2.

### 2.2 Frontend — Vitest + Testing Library

Final run: **8 files, 27 tests passed.**

| File | Tests | Focus |
|---|---|---|
| `src/test/Login.test.jsx` | 4 | Login form validation and flows |
| `src/test/ReviewSection.test.jsx` | 4 | Review submission/editing UI |
| `src/test/assets.test.js` | 3 | Speciality asset data integrity |
| `src/test/meta.test.jsx` | 3 | Per-route title/meta/canonical |
| `src/test/slots.test.js` | 6 | **New** — canonical slot format, normalisation, taken-slot matching (legacy variants), day/slot builders |
| `src/test/doctorFilters.test.js` | 4 | **New** — city filter matches `address.line2` / `line1` / `city`, speciality + search combination |
| `src/test/profile.test.js` | 2 | **New** — profile display maps `phone` and `address.line1/line2`, em-dash fallbacks |
| `src/test/images.test.js` | 1 | **New** — upload allow-list matches server (JPEG/PNG/WebP/GIF; rejects SVG/HEIC) and size limit |
| **Total** | **27** | 13 new this round |

### 2.3 Admin — Vitest + Testing Library

Final run: **5 files, 13 tests passed.**

| File | Tests | Focus |
|---|---|---|
| `src/test/Login.test.jsx` | 3 | Admin/doctor login tab flows |
| `src/test/Messages.test.jsx` | 4 | Admin message reply and delete |
| `src/test/format.test.js` | 4 | Display formatting helpers |
| `src/test/images.test.js` | 1 | **New** — upload allow-list helper |
| `src/test/specialities.test.js` | 1 | **New** — admin speciality list covers all 12 patient-app specialities without duplicates |
| **Total** | **13** | 2 new this round |

### 2.4 Lint, build and dependency audit

| Command | Result |
|---|---|
| `cd frontend && npm run lint` | clean (no warnings/errors) |
| `cd frontend && npm run build` | built in 13.5 s; Warning: `VideoCallRoom` chunk 5,181 kB (gzip 1,776 kB) — pre-existing, lazy-loaded ZEGO UIKit |
| `cd admin && npm run lint` | clean |
| `cd admin && npm run build` | built in 14.1 s; same single large-chunk warning |
| Production bundles | both `dist/assets/index-*.js` contain `https://careos-ljoq.onrender.com`; no `localhost:4000` / `localhost:4100` API URL (remaining `localhost` strings are inside bundled library code — React Router and ZEGO SDK bootstrap checks) |
| `cd backend && npm audit --omit=dev` | **found 0 vulnerabilities** |
| `cd frontend && npm audit --omit=dev` | **found 0 vulnerabilities** (was 5; fixed with lockfile-only `npm audit fix`, `package.json` unchanged) |
| `cd admin && npm audit --omit=dev` | **found 0 vulnerabilities** (was 6; same method) |

---

## 3. Local end-to-end run (Playwright)

### 3.1 Environment — read this before interpreting the results

| Component | How it ran | Fidelity / limitation |
|---|---|---|
| API | This repository's `backend/server.js` on `http://localhost:4100` | Real application code, real middleware, real routes |
| Database | `mongodb-memory-server` (real `mongod` 8.3.16 binary) | Real MongoDB behaviour; data is ephemeral and destroyed on shutdown |
| Cloudinary | Local HTTP stub on `127.0.0.1:4788` configured through `CLOUDINARY_URL=cloudinary://qa-key:qa-secret@qa-cloud?upload_prefix=http://127.0.0.1:4788`; browser requests to `https://res.cloudinary.com/qa-cloud/*` fulfilled with the QA PNG | **Live Cloudinary NOT TESTED** — upload request/response, stored URL, rendering and validator logic are exercised, not Cloudinary's real service |
| ZEGO | Sandbox `ZEGO_APP_ID=123456789`, sandbox 32-char secret | **Real two-browser video NOT TESTED** — server token signing (Token04) and response shape verified; UIKit pre-join screen rendered; headless Chromium has no camera/microphone |
| Patient app | `frontend` production preview (`vite preview`) on `127.0.0.1:5173`, built with `VITE_BACKEND_URL=http://localhost:4100` | Real production bundle of the repo code, pointed at the local API for this run |
| Admin/doctor app | `admin` production preview on `127.0.0.1:5174`, same local API build | Same |
| Accounts | QA accounts only: admin `qa-admin@careos.test` (seeded in the in-memory DB), doctor and patient created with unique timestamped `*@careos.test` emails during the run | No production or real patient data |

**After the E2E run**, both `dist/` folders were rebuilt with the default production environment (`VITE_BACKEND_URL=https://careos-ljoq.onrender.com`). `dist/` is gitignored and not committed.

### 3.2 Final run totals

- Started `2026-12-25T19:02:08.936Z`, finished `2026-12-25T19:04:05.013Z` (~116 s active time).
- **Workflows: 24 total — 24 passed, 0 failed.**
- **Checks: 271 total — 271 passed, 0 failed.**
- **Viewport checks: 90 — 90 passed.**
- **Screenshots: 28** (desktop flows + responsive evidence) in `/tmp/careos-qa/shots-local/`.
- **Console errors: 3 total → 0 unexpected:** 1 deliberate wrong-password `401` response during the admin negative-login test; 2 ZEGO SDK media-device errors in headless Chromium (`NotAllowedError: get device not allowed` / `Permission denied`) after the SDK rendered its pre-join screen without a camera/microphone.

### 3.3 Workflow results

| Stage | Workflow | Result | Key verified behaviour |
|---|---|---|---|
| A1 | Admin signs in (wrong password rejected first) | ✅ PASS | Wrong password → 401 + "Invalid email or password", stays on login; correct → 200, toast "Signed in as administrator", `/admin-dashboard`, h1 "Dashboard", `aToken` stored |
| A2 | Admin adds a doctor with a photo upload | ✅ PASS | Non-image `.txt` rejected client-side with toast and no preview; `accept` list = `image/jpeg,image/png,image/webp,image/gif`; QA PNG preview; form submits → 200, "Doctor added", form cleared; doctor listed with stub Cloudinary URL, fees 650, speciality "Cardiologist", `available: true` |
| A3 | Admin toggles doctor availability | ✅ PASS | Doctors list card shows speciality/fee/availability; switch off → "Unavailable", on → "Available" |
| B1 | Patient registers | ✅ PASS | Sign-up tab, register → 200, toast "Account created", redirect to `/`, `token` stored, home renders |
| B2 | Patient signs out and signs back in | ✅ PASS | Account menu → Sign out clears token; login → 200, toast "Welcome back!", token stored |
| B3 | Patient browses and filters doctors | ✅ PASS | "1 doctor found"; city "bengaluru" → 1; "Atlantis" → empty state; "Bengaluru, Karnataka" → 1; speciality "Cardiologist" → `/doctors/Cardiologist`, 1 doctor |
| B4 | Patient opens doctor details | ✅ PASS | Card link → `/appointment/<id>`; h1 "Dr. QA Sharma", "₹650", "Accepting appointments", speciality and "About the doctor" present |
| B5 | Patient books an appointment | ✅ PASS | Tomorrow selected, first enabled slot chosen, `aria-pressed="true"`, confirm → toast "Appointment booked", `/my-appointments`; card shows "Upcoming", canonical slot time, "₹650" |
| B6 | Patient cancels, slot is released, patient rebooks | ✅ PASS | Confirm dialog accepted → 200, toast "Appointment cancelled", card "Cancelled", cancel button hidden; `GET /api/doctor/:id/slots` shows the slot released; rebooking the same slot succeeds; server stores canonical `state.slotTimeCanonical`; history shows exactly 1 Upcoming + 1 Cancelled |
| B7 | Patient updates profile and uploads a photo | ✅ PASS | Phone, dob, gender, both address lines and photo saved → 200, toast "Profile updated"; after reload all values display as text and the uploaded avatar renders (`naturalWidth > 0`) |
| B8 | Patient sends two contact messages | ✅ PASS | SPA nav to Contact; name/email prefilled from signed-in profile; subject "Technical support" + message → 200, confirmation text shown, subject cleared; second "Feedback" message → 200 |
| C1 | Doctor signs in and sees the dashboard | ✅ PASS | Doctor tab login → 200, toast "Signed in as doctor", `/doctor-dashboard`, h1 "Dashboard"; "Latest bookings" lists "QA Patient"; `dToken` stored |
| C2 | Doctor requests a video token and completes the appointment | ✅ PASS | Sees Upcoming + Cancelled + slot time; `POST /api/video/token/doctor` → 200 with `success: true`, `appId: 123456789`, `roomId: appointment_<id>`, `userId: doctor_<id>`, token length 382; ZEGO UIKit pre-join screen rendered with patient name; back to `/doctor-appointments` → "Mark completed" → 200, toast "Appointment completed", card "Completed", no actions left; persists after reload |
| C3 | Doctor updates own profile | ✅ PASS | Fees → 700, licence → "MCI-QA-2026" → 200, toast "Profile updated", values shown after reload; "Accepting patients" switch stays `aria-checked="true"`; public list reflects fees 700 + available true |
| D1 | Patient reviews the completed appointment | ✅ PASS | Completed card offers "Leave a review" link → appointment page; 5-star radio + comment → 200, toast "Review added"; section shows "QA Patient", "5.0", "Based on 1 review"; edit prefilled → 200, "Review updated", edited text shown; public doctor list `averageRating: 5`, `totalReviews: 1`; after reviewing, the "Leave a review" link is gone |
| E1 | Admin dashboard shows live data | ✅ PASS | Summary cards Patients/Doctors/Appointments/Revenue; "Latest bookings" section contains Dr. QA Sharma, QA Patient and "Completed" |
| E2 | Admin filters and reviews appointments | ✅ PASS | Two bookings for QA Patient (1 Completed, 1 Cancelled) with doctor name; search "QA Patient" → "2 of 2"; "no-such-patient" → "No appointments found"; clearing restores "2 of 2" |
| E3 | Admin hides and restores the review | ✅ PASS | Review card with patient name; "Visible" → "Hide review" → toast "Review hidden", badge "Hidden", "Show review" button; public `GET /api/reviews/:doctorId` returns 0; restore → toast "Review restored", badge "Visible", public list returns 1 |
| E4 | Admin replies to one message and deletes the test message | ✅ PASS | "Technical support" card shows sender/email/body, "Unanswered"; reply → `PUT /api/contact/update/:id` 200, toast "Reply saved", "Reply sent" + "Answered"; delete second card (dialog accepted) → `DELETE` 200, toast "Message deleted", card gone, header "1 total · 0 unanswered" |
| E5 | Patient sees the admin reply | ✅ PASS | `/my-messages` card "Technical support" shows "Replied", "Reply from CareOS" and the admin reply text |
| F1 | Responsive: public patient pages × 6 viewports | ✅ PASS | 5 routes × 6 widths = 30 checks |
| F2 | Responsive: signed-in patient pages × 6 viewports | ✅ PASS | 4 routes × 6 widths = 24 checks |
| F3 | Responsive: admin pages × 6 viewports | ✅ PASS | 6 routes × 6 widths = 36 checks |
| G | Local API security probes | ✅ PASS | 32 probes — see §4 |

**Two real defects were found by earlier E2E attempts and fixed before the final green run** (see `CAREOS_FINAL_AUDIT.md` F6/F7):
1. Admin "Add doctor" offered only 6 of the 12 specialities the patient app lists, so a Cardiologist (or Ophthalmologist, Orthopedic, Pathologist, Pulmonologist, Urologist) could not be created through the UI.
2. Patient "My profile" always displayed "—" for phone and both address lines after saving, because the display rows read `row.value` while those fields live at top level / under `address`.

The final run above was executed from a fresh database after both fixes and passes end-to-end.

### 3.4 Responsive viewport matrix (all 90 checks passed)

Each check asserted: exactly the expected `h1` text visible, header present, and `documentElement.scrollWidth - clientWidth <= 1` px (no horizontal overflow). Viewports: **375, 390, 768, 1024, 1280, 1440** (height 900).

| App / session | Routes tested | Checks |
|---|---|---|
| Patient — public | `/`, `/doctors`, `/about`, `/contact`, `/login` | 30 |
| Patient — signed in | `/my-appointments`, `/my-profile`, `/my-messages`, `/contact` | 24 |
| Admin | `/admin-dashboard`, `/all-appointments`, `/add-doctor`, `/doctor-list`, `/messages`, `/reviews` | 36 |
| **Total** | 15 route contexts | **90** |

Note: the doctor workspace pages (`/doctor-dashboard`, `/doctor-appointments`, `/doctor-profile`) were exercised at desktop width in stage C, not in the 6-width sweep; the admin and doctor workspace share the same shell/layout components (`Sidebar`, `Navbar`). The earlier live smoke covered `/doctor-dashboard` at 375/390/768/1280 px on the deployed admin app.

### 3.5 Screenshots (28, in `/tmp/careos-qa/shots-local/`)

- Flows: `admin-add-doctor-success`, `patient-doctors-filtered`, `patient-doctor-details`, `patient-appointment-booked`, `patient-profile-updated`, `doctor-video-room-sandbox`, `doctor-appointment-completed`, `doctor-profile-updated`, `patient-review-submitted`, `admin-dashboard`, `admin-appointments`, `admin-reviews`, `admin-messages`, `patient-messages`.
- Public patient responsive: `patient-public-home-{375,768,1440}`, `patient-public-doctors-{375,768,1440}`.
- Signed-in patient responsive: `patient-auth-my-appointments-{375,1440}`, `patient-auth-my-profile-{375,1440}`.
- Admin responsive: `admin-admin-dashboard-{375,1440}`, `admin-all-appointments-{375,1440}`.

The harness and screenshots live in `/tmp/careos-qa/` and are **not committed** to the repository.

### 3.6 What the local E2E does NOT prove

- **Live Cloudinary**: uploads went to a local stub; the browser received a mocked `res.cloudinary.com/qa-cloud` image.
- **Live ZEGO media**: no real ZEGO credentials; token issuance used sandbox credentials; no two-party video/audio stream was established; headless Chrome has no camera/mic.
- **Production API behaviour**: everything ran against the local backend (in-memory MongoDB), not Render/Atlas.
- **Non-Chromium browsers / real devices**: only Playwright Chromium 1248 (desktop viewports) was used.
- **Accessibility audit with assistive technology, load/performance testing**: not performed this round.

---

## 4. Local API security probes (stage G) — 32 / 32 passed

Performed with Node `fetch` against `http://localhost:4100` in the same run (headers/CORS with raw fetch; RBAC using the tokens captured during the UI flows).

| # | Probe | Observed |
|---|---|---|
| 1 | `GET /api/health` | 200, `database.status: "up"`, `cloudinary: "configured"`, `video: "configured"` (local stub/sandbox env) |
| 2 | `X-Powered-By` | absent |
| 3 | `X-Content-Type-Options` | `nosniff` |
| 4 | `X-Frame-Options` | `DENY` |
| 5 | `Content-Security-Policy` | `default-src 'none';base-uri 'none';form-action 'none';frame-ancestors 'none'` |
| 6 | `Referrer-Policy` | `no-referrer` |
| 7 | `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |
| 8 | `GET /api/user/get-profile` no token | 401 |
| 9 | `GET /api/user/get-profile` forged token | 401 |
| 10 | Patient `token` on `GET /api/admin/appointments` | 401 |
| 11 | Patient `atoken` on `GET /api/admin/appointments` | 403 |
| 12 | Doctor `dtoken` on `GET /api/admin/appointments` | 401 |
| 13 | Patient `token` on `GET /api/doctor/appointments` | 401 |
| 14 | Doctor `dtoken` on `GET /api/doctor/appointments` | 200, own list |
| 15 | Patient `token` on `GET /api/user/appointments` | 200, own list |
| 16 | `Origin: https://evil.example` | 403, no `Access-Control-Allow-Origin` |
| 17 | `Origin: http://localhost:5173` | echoes exact origin |
| 18 | Preflight `OPTIONS /api/user/get-profile` | 204, `Access-Control-Allow-Headers` includes `token` |
| 19 | NoSQL operator payload on `POST /api/user/login` | 401 |
| 20 | NoSQL operator payload on `POST /api/admin/login` | 401 |
| 21 | 73-byte ASCII password on registration | 400 |
| 22 | 37 × `é` (74 bytes) password on registration | 400 |
| 23 | Concurrent duplicate registration (same email, different case) | one 200, one 409 |
| 24 | Second QA patient account registers | 200 |
| 25 | Public review visible before intrusion probes | 1 |
| 26 | Intruder `PUT /api/reviews/:id` | 403 |
| 27 | Intruder `DELETE /api/reviews/:id` | 403 |
| 28 | Patient `POST /api/reviews/admin/toggle` | 401 |
| 29 | Review comment unchanged after intrusion attempts | matches edited text |
| 30 | Completed appointment id available for history probes | present |
| 31 | Intruder `GET /api/video/history/:appointmentId` | 403 |
| 32 | Intruder `POST /api/video/log` | 403 |

These complement the automated suites (`security.test.js`, `rateLimit.test.js`, `boot.test.js`, `startup.test.js`), which also cover rate-limit 429 responses, token expiry/tampering, CORS preflight rejections, header presence on errors, and readiness during a real database outage.

---

## 5. Production verification this round

### 5.1 Live endpoint checks (2026-12-26 ~00:35 IST)

| Endpoint | Result |
|---|---|
| `https://careos-ljoq.onrender.com/api/health` (`curl -m 25`) | **HTTP 000** — no response, timeout after 25.0 s |
| `https://doctor-and-patient.vercel.app` | HTTP 200 (0.88 s) |
| `https://doctor-and-patient-admin.vercel.app` | HTTP 200 (0.76 s); also 200 (0.48 s) with `--resolve …:443:76.76.21.21` |

The Render API has been unreachable at every check across the engagement (25 s, 40 s, 75 s curls → HTTP 000; independent external fetch earlier → 503). No Render dashboard or log access exists from this environment, so the root cause could not be observed and is **not** claimed fixed.

### 5.2 Earlier live smoke (prior round, still the latest browser evidence for production)

- 56/56 Playwright views on the deployed Vercel apps at 375, 390, 768, 1280 px: all 200, one `h1`, no horizontal overflow, images have `alt`, controls named, **zero CSP violations**, zero page errors, zero unexpected console errors (one deliberately mocked 401).
- Both Vercel apps return the documented security headers; the ZEGO inline-script CSP hash was confirmed accepted and a different inline script blocked.
- Debundled production assets target `https://careos-ljoq.onrender.com` with no localhost fallback.
- Details: `docs/FINAL_PRODUCTION_VERIFICATION.md` §3 and §5.

### 5.3 Blocked matrix for production

| Workflow | Live status | Reason |
|---|---|---|
| Patient register → login → browse → doctor details → book → history → cancel → profile → review | **BLOCKED** | Render API unreachable; no production test accounts supplied |
| Doctor login → dashboard → appointments → status update → persistence | **BLOCKED** | Same |
| Video token → two-browser video consultation | **BLOCKED** | Same; additionally needs production ZEGO credentials and camera/mic devices |
| Admin login → dashboard → doctors → create/update doctor → appointments → review moderation → reply to message → delete test message | **BLOCKED** | Same; no production admin credentials supplied |
| Live security probes (headers, CORS, RBAC, 429) against Render | **BLOCKED** | Same |
| Live Cloudinary upload | **BLOCKED** | Same; no production Cloudinary credentials |
| MongoDB Atlas connectivity from Render | **BLOCKED** | Same |

The equivalent workflows passed locally against the real application code with in-memory MongoDB and stubbed third parties (§3), which is evidence about the **code**, not about the production environment.

---

## 6. Reproduce the checks

```bash
# 1. Automated suites
cd backend  && npm test
cd frontend && npm run lint && npm test && npm run build
cd admin    && npm run lint && npm test && npm run build

# 2. Dependency audits
(cd backend && npm audit --omit=dev)
(cd frontend && npm audit --omit=dev)
(cd admin && npm audit --omit=dev)

# 3. Production endpoint checks
curl -s -m 25 -o /dev/null -w '%{http_code} %{time_total}s\n' https://careos-ljoq.onrender.com/api/health
curl -s -m 25 -o /dev/null -w '%{http_code} %{time_total}s\n' https://doctor-and-patient.vercel.app
curl -s -m 25 -o /dev/null -w '%{http_code} %{time_total}s\n' https://doctor-and-patient-admin.vercel.app
```

Local E2E harness (temporary, not in the repository): `/tmp/careos-qa/qa-backend.mjs` (in-memory MongoDB + Cloudinary upload stub + env for the API), `/tmp/careos-qa/qa-e2e.mjs` (Playwright script), results `/tmp/careos-qa/e2e-results.json`, screenshots `/tmp/careos-qa/shots-local/`. The script requires the three local servers (API 4100, patient preview 5173, admin preview 5174) and a fresh in-memory database per run (QA emails are timestamped; doctor list assertions assume a clean doctor collection).

---

## 7. Known test gaps / recommendations

1. **Restore Render, then run the blocked production matrix** with dedicated QA accounts and record real results in `FINAL_PRODUCTION_VERIFICATION.md`.
2. **Replace the temporary E2E harness with a committed suite** (e.g. `e2e/` with Playwright config and a CI workflow) so these workflows are repeatable by the owner. It was kept out of the repo this round to avoid adding new dependencies/config beyond the scope of the audit.
3. **Add doctor-workspace routes to the responsive sweep** and extend to Firefox/WebKit.
4. **Two-browser ZEGO test** with real credentials, camera/mic permissions in headed browsers, verifying media flow and call-history logging.
5. **Real Cloudinary upload/delete test** against a QA cloud account.
6. **CI:** run backend tests, lint/test/build for both apps and `npm audit --omit=dev` on every push.
