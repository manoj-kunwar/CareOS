# CareOS — Final Production Audit (Code, Bugs, Integrations)

**Date:** 2026-12-25 / 2026-12-26 IST
**Repository:** `manoj-kunwar/CareOS`, branch `main`
**Baseline commit:** `345a70f` (audit began here; working tree clean before dependency lockfile refresh)
**Scope:** backend API (`backend/`), patient web app (`frontend/`), admin & doctor panel (`admin/`), dependency tree, configuration and deployment posture.

> Evidence rule: every finding below was confirmed by reading the source and/or reproducing the behaviour locally. Nothing in this document claims a live third-party or Render result that was not observed. Live-environment results are in `docs/FINAL_PRODUCTION_VERIFICATION.md` and `docs/CAREOS_TESTING_REPORT.md`.

---

## 1. Executive summary

| Area | Baseline (`345a70f`) | Final (this round) | Notes |
|---|---|---|---|
| Backend functional tests | 92 passed / 0 failed (30 suites) | **112 passed / 0 failed** (32 suites) | +20 regression tests |
| Frontend unit tests | 14 passed / 0 failed (4 files) | **27 passed / 0 failed** (8 files) | +13 tests |
| Admin unit tests | 11 passed / 0 failed (3 files) | **13 passed / 0 failed** (5 files) | +2 tests |
| Lint (frontend + admin) | PASS | **PASS** | `eslint .` clean |
| Production builds (frontend + admin) | PASS | **PASS** | Vite build; ZEGO UIKit chunk 5.18 MB (known, lazy-loaded); prod bundles target Render API |
| Backend prod dependency audit | 0 vulnerabilities | **0 vulnerabilities** | `npm audit --omit=dev` |
| Frontend prod dependency audit | 5 advisories | **0** after lockfile-only `npm audit fix` | `package.json` unchanged |
| Admin prod dependency audit | 6 advisories | **0** after lockfile-only `npm audit fix` | `package.json` unchanged |
| Local Playwright E2E (QA backend) | not yet run | **24 / 24 workflows, 271 / 271 checks, 90 / 90 viewport checks** | In-memory MongoDB, Cloudinary stub, sandbox ZEGO — see `CAREOS_TESTING_REPORT.md` |
| Local runtime security probes | — | **32 / 32 passed** | Headers, CORS, RBAC, injection, ownership |
| Render API `https://careos-ljoq.onrender.com` | BLOCKED / unreachable | **BLOCKED / unreachable — unchanged** | HTTP 000 on 20 s / 40 s / 75 s curls; latest check 25 s timeout. No dashboard or log access from this environment. |
| Vercel patient / admin apps | 200 | **200 / 200** at last check; both serve `7d8b92c` | GitHub deployments `8848923394` / `8848929930` success; live bundle SHA-256 matches the local build of `7d8b92c` (see `FINAL_PRODUCTION_VERIFICATION.md` §R3) |
| Live Atlas / Cloudinary / ZEGO | NOT TESTED | **NOT TESTED** | Requires Render service and/or credentials not available here. |

**Code-side verdict after fixes:** all confirmed functional and hardening defects listed below were fixed with regression tests and the local end-to-end run (see `docs/CAREOS_TESTING_REPORT.md`).
**Deployment verdict:** unchanged external blocker — the production API on Render is down. The deployment is **not production-ready**. See `docs/FINAL_PRODUCTION_VERIFICATION.md`, `docs/CAREOS_DEPLOYMENT_GUIDE.md` and section G of the final report.

---

## 2. Findings register

Severity: **High** = data integrity or user-facing feature broken; **Medium** = security hardening / reliability gap; **Low** = edge case or consistency. "Fixed" means the fix is on `main` with a regression test.

### 2.1 Backend — functional / data integrity

| ID | Severity | Finding | Evidence | Resolution |
|---|---|---|---|---|
| B1 | **High** | **Slot times were locale- and format-dependent, enabling double-booking.** `frontend/src/pages/Appointment.jsx` rendered times with `toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })`; the server regex `^\d{1,2}:\d{2}\s?[AP]M$` (case-insensitive) accepted `"10:00 am"`, `"10:00AM"`, `"07:30 PM"` and narrow-no-break-space variants as distinct strings. A second client sending a case/format variant bypassed the `$ne` reservation guard for the same real-world slot. In 24-hour locales the client produced `"14:00"` which the server rejected ("Invalid slot") — booking was impossible. | Code read of `Appointment.jsx:31-46`, `utils/slots.js:7`, `userController.js:149-154` | Fixed — see §3.1 |
| B2 | **High** | **Slot release was a read-modify-write race.** All three cancel paths (`userController.cancelAppointment`, `doctorController.appointmentCancel`, `adminController.appointmentCancel`) read the whole `slots_booked` object, removed one entry and wrote the entire object back. A concurrent `$push` booking for another time on the same day could be overwritten and lost. | Code read of the three controllers | Fixed — see §3.2 |
| B3 | **Medium** | **Slot leak when the patient record no longer exists.** In `bookAppointment`, if `userModel.findById(userId)` returned `null` after the slot was reserved, the code returned 404 inside the inner `try`; the `catch` that releases the slot never ran, leaving the slot permanently booked. | Code read of `userController.js:149-176` | Fixed — see §3.2 |
| B4 | **Medium** | **Impossible calendar dates were accepted.** `SLOT_DATE_PATTERN` matches `31_02_2026` or `99_99_2026`. `parseSlotDate` already existed in `utils/slots.js` but was not used by the booking endpoint. | Code read of `userController.js:139`, `utils/slots.js:10-22` | Fixed — booking now validates real calendar dates via `parseSlotDate` (no past-date rejection added, to avoid timezone regressions between server UTC and client local time) |
| B5 | **Medium** | **Review author name was client-controlled.** `reviewController.addReview` stored `req.body.patientName` verbatim (truncated), so a caller could publish under any name. The UI already sends the signed-in user's name, so server-side resolution is a drop-in fix. | Code read of `reviewController.js:24,45`, `ReviewSection.jsx:103` | Fixed — name is read from the user record; also unique `(doctorId, patientId)` index + `E11000 → 409` closes the concurrent duplicate-review race, and rating aggregation is computed in MongoDB |
| B6 | **Low** | **Concurrent duplicate registration returned generic 400.** `registerUser` checks `exists` then `create`; the unique index still prevents duplicates, but the race loser hit the fallback 400 instead of 409. Same for `addDoctor`. | Code read of `userController.js:32-43` | Fixed — `E11000` mapped to 409 "already exists" |
| B7 | **Low** | **bcrypt 72-byte silent truncation.** Passwords longer than 72 bytes were silently truncated by bcrypt, so two long passwords sharing the first 72 bytes would authenticate each other. | Code read of `userController.js:30`, `adminController.js:32` | Fixed — registration/add-doctor reject passwords longer than 72 UTF-8 bytes |
| B8 | **Low** | **Patient profile accepted arbitrary `dob` / `gender` strings and returned 200 with `userData: null` if the user vanished.** Frontend options are Male/Female/Other and a date input. | Code read of `userController.js:76-130`, `MyProfile.jsx:243-257` | Fixed — `dob` must be a real `YYYY-MM-DD` date not in the future and not older than 130 years; `gender` must be Male/Female/Other; missing user returns 404 before any upload |
| B9 | **Low** | **Doctor profile update reset `available` to `false` when the field was omitted.** Admin/profile clients always send it, so impact was limited to API callers. The Cloudinary URL check also accepted any path at the host (comment overclaimed account ownership). | Code read of `doctorController.js:183-216` | Fixed — `available` is only updated when supplied; image URLs must be `https://res.cloudinary.com/<configured-cloud>/image/upload/...` when `CLOUDINARY_NAME` is configured |
| B10 | **Low** | **Video call logging accepted unbounded array growth and nonsensical timestamps**, and derived `initiatedBy` purely from the request body. | Code read of `videoController.js:107-125` | Fixed — cancelled appointments rejected, invalid/reversed timestamps rejected, history capped at the 50 most recent entries, and `initiatedBy` is derived from the authenticated role (patient/doctor) |
| B11 | **Low** | **`reviewed` flag was never set on patient appointments.** `MyAppointments.jsx` hides "Leave a review" when `item.reviewed` is true, but the API never sent the field, so every completed appointment showed the prompt even after reviewing. | Code read of `MyAppointments.jsx:233`, `userController.listAppointment` | Fixed — `GET /api/user/appointments` annotates each appointment with `reviewed: boolean` from the patient's review records (additive response field) |
| B12 | **Low** | **`identify()` shared one `try/catch` across three tokens.** An expired/invalid `token` header prevented a valid `dtoken` or `atoken` on the same request from being recognised on public/optional-auth endpoints. | Code read of `middlewares/auth.js:71-97` | Fixed — each token is verified independently |

### 2.2 Backend — reliability / error handling

| ID | Severity | Finding | Evidence | Resolution |
|---|---|---|---|---|
| B13 | **Medium** | **Non-size multer errors surfaced as HTTP 500.** Wrong field name (`LIMIT_UNEXPECTED_FILE`) or other `MulterError`s fell through the central error handler to "Unexpected server error". | Code read of `app.js:89-103` | Fixed — `MulterError` returns 413 for `LIMIT_FILE_SIZE` and 400 otherwise; wrong-field and disallowed-type uploads are regression-tested |
| B14 | **Low** | Admin login compared credentials with plain `===` and did not normalise the email (the admin UI trims it client-side, so API callers sending `" Admin@Example.com "` failed). | Code read of `adminController.js:81-95` | Fixed — constant-time SHA-256 digest comparison of both fields; email trimmed and lower-cased |
| B15 | **Low** | Mongoose 9 deprecation warning for `new: true` in `findOneAndUpdate`. | Test output | Fixed in the booking reservation query (`returnDocument: "after"`) |

### 2.3 Frontend & admin — functional

| ID | Severity | Finding | Evidence | Resolution |
|---|---|---|---|---|
| F1 | **High** | **Doctors "City" filter always returned zero results.** `Doctors.jsx` filtered on `doc.address?.city`, but doctors are created with `address: { line1, line2 }` only (admin form label: "City, state and pin code" → `line2`). | Code read of `Doctors.jsx:50`, `AddDoctor.jsx` payload | Fixed — city matches `address.city`, `address.line2` and `address.line1`, case-insensitive substring; extracted to a tested helper `filterDoctors` |
| F2 | **Medium** | **Malformed speciality URLs crashed the page.** `Doctors.jsx` called `decodeURIComponent(speciality)` on a param React Router already decodes; a URL such as `/doctors/100%25` ("100%") throws `URIError` and hits the error boundary. | Code read of `Doctors.jsx:22` | Fixed — uses the router param directly; regression-covered by helper test and E2E navigation |
| F3 | **Medium** | **Image pickers accepted files the API rejects.** `MyProfile`, admin `AddDoctor` and admin `DoctorProfile` used `accept="image/*"` and `file.type.startsWith("image/")`, while the server allows only JPEG, PNG, WebP and GIF. SVG/HEIC/AVIF passed client validation and failed at the server. | Code read of the three pages, `middlewares/multer.js:19` | Fixed — shared `IMAGE_ACCEPT` / `isAllowedImageFile` helpers aligned with the server list |
| F4 | **Low** | `MyMessages` edit allowed an empty subject client-side; the server rejects it. | Code read of `MyMessages.jsx:88-91` | Fixed — client validates non-empty subject before calling the API |
| F5 | **Low** | `Doctors.jsx` slot time display is handled by the canonical formatter from F1/B1 (same root cause). | — | Fixed with B1 |
| F6 | **High** | **Admin "Add doctor" could not create 6 of the 12 specialities the patient app lists.** The form's hard-coded list contained only General physician, Gynecologist, Dermatologist, Pediatricians, Neurologist and Gastroenterologist. Cardiologist, Ophthalmologist, Orthopedic, Pathologist, Pulmonologist and Urologist could not be assigned through the UI, leaving those patient browse/filter pages unpopulated from admin-created doctors. Discovered by the local E2E run (book flow for a Cardiologist). | `admin/src/pages/Admin/AddDoctor.jsx` vs `frontend/src/assets/assets.js` | Fixed — shared `admin/src/utils/specialities.js` with all 12 specialities, synced with the patient app list, covered by `admin/src/test/specialities.test.js`; helper text now says "JPG, PNG, WebP or GIF…" |
| F7 | **High** | **Patient "My profile" never displayed saved phone or address lines.** The display rows rendered `row.value`, but the phone/address rows only defined `key`/`placeholder`; phone lives at the top level of the user document and address lines under `address.line1/line2`. After saving (and after reload) the profile showed "—" for phone and both address lines. Discovered by the local E2E run (profile persistence assertions). | `frontend/src/pages/MyProfile.jsx` display rows + `backend/models/userModel.js` | Fixed — `frontend/src/utils/profile.js: profileContactValue` maps `email`, `phone`, `address.line1`, `address.line2` with em-dash fallbacks; covered by `frontend/src/test/profile.test.js` and E2E stage B7 |

### 2.4 Security audit — confirmed strengths (no change required)

| Check | Result |
|---|---|
| Secrets in repository | No `.env` files tracked; only `.env.example` and `.env.production` (public Vercel URLs / backend URL). `.gitignore` covers `.env`, `uploads/`, `dist/`, `node_modules/`. |
| SQL/NoSQL operator injection | Express JSON bodies are passed to Mongoose as plain strings after `String(...)`/validation on auth and booking routes; `slotDate` is regex-validated before being used as a Mongo key. `express-mongo-sanitize` is not used, but `req.body` keys are never spread into queries. |
| Auth guards and role separation | `authUser`, `authDoctor`, `authAdmin` check role claims; patient tokens are rejected on doctor/admin routes and vice-versa (tested). Reviews/contact optional-auth routes re-verify tokens. |
| Password storage | bcrypt cost 10; password hashes removed from all API responses (`select("-password")` / `publicUser`). |
| Upload validation | MIME allow-list (JPEG/PNG/WebP/GIF), 5 MB limit, randomised filenames, temp file cleanup in `finally`, static `/uploads` not exposed. |
| Security headers | Helmet: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, HSTS 180 days with `includeSubDomains`, strict CSP on API responses (`default-src 'none'`), `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` on API responses (the Vercel apps set `camera=(self), microphone=(self)` so video calls work). |
| CORS | Allow-list from `CLIENT_URLS` / `CORS_ORIGINS` plus the two Vercel production origins; requests without an `Origin` header allowed; unknown origins → 403. |
| Rate limiting | Global 1000/15 min on `/api` (health exempt) plus per-route limits: register 10/h, patient login 20/15 min, doctor login 20/15 min, admin login 10/15 min, contact 5/15 min, review 10/h. All verified by tests. |
| JWT handling | 7 d patient, 1 d doctor, 24 h admin tokens; admin tokens carry the admin's database id and are re-checked against the `admins` collection (deleted accounts → 401); invalid/expired/wrong-role tokens → 401/403. |
| XSS / DOM injection | No `dangerouslySetInnerHTML`, `innerHTML` or `eval` in frontend/admin source; external links use `rel="noopener noreferrer"`. |
| Video token scope | ZEGO Token04 tokens are signed server-side with a 1 h TTL, scoped to `appointment_<id>` room and role-prefixed user id; the server secret is never returned; only the patient/doctor of the appointment (or an admin) can obtain a token; cancelled appointments are rejected. |
| **Residual / accepted risks** | 1) Admin sessions are stateless JWTs re-checked against the DB — invalidated by deleting the admin or rotating `JWT_SECRET`, not individually revoked before expiry. 2) No account lockout beyond IP rate limits. 3) Cloudinary URL ownership cannot be fully proven from the URL alone (mitigated by cloud-name check). 4) Live production headers/CORS/rate-limit behaviour could not be re-verified this round because Render is unreachable; local verification is automated. |

Full detail: `docs/CAREOS_SECURITY_AUDIT.md`.

---

## 3. Implementation notes (verified fixes)

### 3.1 Canonical slot time (B1)

- `backend/utils/slots.js`: `normaliseSlotTime(value)` accepts `H:MM AM/PM` / `HH:MM am/pm` with optional space or Unicode space (U+00A0, U+202F) and returns canonical `"H:MM AM/PM"` (e.g. `7:30 PM`, `10:00 AM`), or `null` for invalid clock times (`0:30 AM`, `13:00 PM`, `10:60 AM`, 24-hour `14:00`). `slotTimePattern(time)` builds a case-insensitive regex that matches the canonical form and legacy variants (e.g. old zero-padded `"07:30 PM"` or narrow-NBSP strings) so already-stored bookings cannot be double-booked.
- `bookAppointment` normalises the requested time, validates the date with `parseSlotDate`, reserves with `slots_booked.<date>: { $not: <regex> }` and stores the canonical time.
- `frontend/src/utils/slots.js`: `formatSlotTime(hours, minutes)` produces the same canonical format without locale APIs; `isSlotTaken(taken, time)` compares normalised values so legacy stored variants still render as booked. `buildDays` / `buildSlotsForDay` moved to the helper module and unit-tested.

### 3.2 Atomic slot release (B2, B3)

- New `backend/utils/slotReservations.js: releaseBookedSlot(doctorId, slotDate, slotTime)` uses `$pull` with the variant regex (never rewrites the whole object), then `$unset`s the day key only when its array is empty. All three cancel paths call it.
- `bookAppointment` calls it when the user record is missing before returning 404.

### 3.3 Tests added

See `docs/CAREOS_TESTING_REPORT.md` for the final counts, per-suite breakdown and local E2E evidence. New regression tests cover every fixed item above: +20 backend tests (booking, cancellation, review, video, upload errors, profile validation, admin login), +13 frontend tests (`slots`, `doctorFilters`, `profile`, `images`) and +2 admin tests (`images`, `specialities`). The local Playwright run (24 workflows / 271 checks / 90 responsive checks) exercised the full patient, doctor and admin journeys against the real backend code with in-memory MongoDB, a Cloudinary-compatible upload stub and sandbox ZEGO credentials.

### 3.4 Local E2E findings (F6, F7)

Two defects escaped the unit suites and were caught by the browser run: the admin speciality list was missing 6 patient-facing specialities, and the profile display never rendered phone/address values. Both were fixed, unit-tested and re-verified in a fresh-database E2E run that passed all 24 workflows.

---

## 4. Known limitations (not defects, unchanged)

1. SPA `index.html` carries the home title/canonical on deep links until JS updates them (client-side meta only).
2. Unknown routes return HTTP 200 with a `noindex` 404 page (soft 404).
3. The ZEGO UIKit chunk is ~5.18 MB (lazy-loaded only when joining a video call).
4. Video room join depends on ZEGO's CDN and service availability; the SDK is loaded in a lazy chunk.
5. No payment gateway is integrated; appointments are recorded with `payment: false` and fees are informational.
6. Live third-party integrations (MongoDB Atlas, Cloudinary uploads, ZEGO media) were not reachable for live verification in this round.

---

## 5. External blocker (unchanged)

`https://careos-ljoq.onrender.com/api/health` did not answer within 20 s / 40 s / 75 s (curl exit HTTP 000; latest check 2026-12-26 00:35 IST still timed out after 25 s) and an external fetcher returned HTTP 503. With no Render dashboard/log access from this environment the root cause cannot be confirmed. The Vercel apps responded 200 and, as of the 2026-12-26 release-verification round, both production deployments serve `7d8b92c` (confirmed via GitHub deployments/status and identical live vs local bundle SHA-256 hashes). The exact owner-action checklist is in `docs/CAREOS_DEPLOYMENT_GUIDE.md` §3, and the live verification procedure once healthy is in §7 of the same guide.
