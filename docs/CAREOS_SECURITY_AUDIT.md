# CareOS — Security Audit

**Date:** 2026-12-25 / 2026-12-26 IST
**Repository:** `manoj-kunwar/CareOS`, branch `main`
**Audit baseline:** `345a70f` · **Scope:** Express API (`backend/`), patient web app (`frontend/`), admin & doctor panel (`admin/`), dependencies, configuration and deployment posture.
**Companion documents:** `CAREOS_FINAL_AUDIT.md` (bug register), `CAREOS_TESTING_REPORT.md` (test evidence), `CAREOS_DEPLOYMENT_GUIDE.md` (owner actions), `FINAL_PRODUCTION_VERIFICATION.md` (earlier production verification baseline).

> Evidence rule: findings below are based on source review and tests executed locally in this round. The production API (`https://careos-ljoq.onrender.com`) was unreachable throughout the audit, so **no live-API security check is claimed**. Local runtime probes and automated tests are labelled as such. No secrets, tokens or passwords are reproduced in this document.

---

## 1. Summary

| Area | Status | Evidence |
|---|---|---|
| Authentication (JWT, bcrypt) | **PASS** — hardened | Role-scoped JWTs, bcrypt cost 10, 72-byte password ceiling, password hashes stripped from responses |
| Authorization / RBAC | **PASS** (local) | `security.test.js` + 13 local runtime probes in E2E stage G (patient/doctor/admin token cross-use rejected; ownership checks on reviews, video history and call logs) |
| Injection (NoSQL operators, malformed JSON) | **PASS** | Login handlers coerce credentials to strings; operator payload `{"$ne": null}` returns 401 on patient and admin login; malformed JSON → 400 |
| Input validation | **PASS** — hardened | Booking slot format/date, profile fields, password bounds, review rating/comment, video timestamps, uploads |
| File upload handling | **PASS** | MIME allow-list, 5 MB limit, random filenames, temp-file cleanup, non-upload Multer errors mapped to 4xx |
| Security headers (API) | **PASS** (local + automated) | Helmet: CSP `default-src 'none'`, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy: no-referrer`, `Permissions-Policy`, no `X-Powered-By` |
| Security headers / CSP (Vercel apps) | **PASS** (live, verified earlier) | Header capture + Chromium CSP probe on both deployed origins (see `FINAL_PRODUCTION_VERIFICATION.md`) |
| CORS | **PASS** (local + automated) | Allow-list: two Vercel origins + localhost; unknown origin → 403 without `Access-Control-Allow-Origin`; preflight returns 204 |
| Rate limiting | **PASS** (automated) · live **NOT TESTED** | `rateLimit.test.js` (8 tests) — per-endpoint buckets, 429 JSON body, `Retry-After`; Render unreachable |
| Secrets / configuration | **PASS** | No `.env` tracked; startup validation rejects placeholders/missing vars without echoing values; log redaction |
| Dependency audit (`--omit=dev`) | **PASS** | backend 0, frontend 0 (after lockfile-only `npm audit fix`), admin 0 vulnerabilities |
| XSS / DOM injection | **PASS** | No `dangerouslySetInnerHTML`/`innerHTML`/`eval` in app source; React escaping; strict CSP on both apps |
| Third-party integration security | **PASS** (design + token issuance) · live **NOT TESTED** | ZEGO tokens signed server-side (1 h TTL, room- and role-scoped); Cloudinary uploads validated and host/cloud-checked on profile updates |
| Live production posture (Render API) | **BLOCKED** | `https://careos-ljoq.onrender.com` unreachable (HTTP 000 on 25 s curl, repeated); dashboard/log access unavailable |

**Verdict:** no open High/Critical code-level security defect was found after the fixes in this round. The deployment cannot be called production-ready because the production API is down and live controls (rate limits, CORS, headers, RBAC, integrations) could not be re-verified against production. Local equivalents are automated and green.

---

## 2. Security fixes applied in this round

| ID | Issue | Fix | Regression test |
|---|---|---|---|
| S1 | Passwords longer than 72 bytes were silently truncated by bcrypt | Registration and admin add-doctor reject > 72 UTF-8 bytes (ASCII and multibyte both covered) | `backend/tests/auth.test.js`, `contact-and-admin.test.js`; E2E stage G (73 ASCII bytes → 400, 37 × `é` → 400) |
| S2 | Admin login compared credentials with plain `===` (timing side channel) and did not normalise email | Constant-time comparison of SHA-256 digests of both fields; email trimmed/lower-cased | `backend/tests/contact-and-admin.test.js`; E2E stage A1 (wrong password → 401) |
| S3 | Review author name was taken from the request body, allowing impersonation | Name resolved server-side from the user record; one review per `(doctorId, patientId)` via unique index; `E11000` → 409 | `backend/tests/reviews.test.js`; E2E stage D1 / G (second account cannot edit/delete, patient cannot moderate → 401) |
| S4 | Doctor profile update could overwrite `image` with an arbitrary URL and reset `available` | Only `https://res.cloudinary.com/<CLOUDINARY_NAME>/image/upload/...` URLs are accepted (cloud-name match enforced when configured); `available` only updated when supplied; foreign image values ignored | `backend/tests/contact-and-admin.test.js` |
| S5 | Video call log accepted client-chosen `initiatedBy`, unbounded history growth and invalid/reversed timestamps | `initiatedBy` derived from the authenticated role; history capped at 50 most recent; timestamps validated; cancelled appointments rejected | `backend/tests/video.test.js`; E2E stage G (foreign patient log/history → 403) |
| S6 | `identify()` shared one try/catch over three token headers | Each header verified independently so an invalid patient token cannot mask a valid doctor/admin token | `backend/tests/contact-and-admin.test.js` (invalid `token` + valid `dtoken` → sender type doctor) |
| S7 | Non-size Multer errors (wrong field name, unexpected file) returned 500 | `MulterError` → 413 for `LIMIT_FILE_SIZE`, 400 otherwise; disallowed MIME → 400 | `backend/tests/contact-and-admin.test.js`; E2E stage A2 (client-side rejection before upload) |
| S8 | Booking accepted format/case/spacing variants of the same clock time (double-booking bypass) and impossible calendar dates | Canonical time normalisation + conflict regex covering legacy variants, atomic `$not` reservation, real-date validation, atomic slot release | `backend/tests/units.test.js`, `appointments.test.js`; E2E stages B5–B6 |
| S9 | Concurrent duplicate registration / duplicate review returned generic 400 | `E11000` mapped to 409 | `backend/tests/auth.test.js`, `reviews.test.js`; E2E stage G (concurrent duplicate registration → one 200, one 409) |
| S10 | Profile accepted arbitrary `dob`/`gender`, arbitrary phone text, and returned 200 with `userData: null` for deleted users | `dob` real date, not future, ≤ 130 years; gender in `Male|Female|Other`; phone pattern; name ≤ 80 chars; missing user → 404 before upload | `backend/tests/auth.test.js` (profile validation) |
| S11 | Image pickers accepted any `image/*` (SVG, HEIC) while the API only allows JPEG/PNG/WebP/GIF | Shared client allow-list (`IMAGE_ACCEPT`, `isAllowedImageFile`) across patient profile, doctor profile, add-doctor | `frontend/src/test/images.test.js`, `admin/src/test/images.test.js` |

---

## 3. Authentication & session management

| Control | Implementation |
|---|---|
| Password storage | `bcrypt` cost 10 for patients, doctors and admins. Hashes removed from every response with `select("-password")` / `publicUser` / `publicAdmin` (deletes `password`). |
| Password policy | Minimum 8 characters; maximum 72 UTF-8 bytes on patient registration, admin registration/creation and admin add-doctor. Admin and doctor accounts are created only during first-run admin setup or by an authenticated admin (public admin registration closes after the first account). |
| Patient token | JWT `{ id, role: "user" }`, 7 days, signed with `JWT_SECRET`, sent in `token` header (or `Authorization: Bearer`). Legacy tokens without a role claim are treated as patient tokens. |
| Doctor token | JWT `{ id, role: "doctor" }`, 1 day, sent in `dtoken`. Guard requires `role === "doctor"`. |
| Admin token | JWT `{ id, email, role: "admin" }`, 24 hours, sent in `atoken`. Guard requires `role === "admin"`, then reloads the admin by `id` from the `admins` collection and checks the email claim matches. Deleted accounts are rejected immediately. Wrong-role valid token → 403; missing/invalid/expired → 401. |
| No server sessions | Session invalidation is by token expiry, deleting the admin account, or rotating `JWT_SECRET`. There is no logout denylist or refresh-token rotation. |
| Token storage (browser) | `localStorage` (`token`, `dToken`, `aToken`). Readable by JavaScript by design; mitigated by React escaping, no `dangerouslySetInnerHTML`, strict CSP on both Vercel apps, and short admin/doctor TTLs. A stored-XSS bug would allow token theft — see residual risks. |

**Observed (local runtime, E2E stage G):**

| Probe | Result |
|---|---|
| `GET /api/user/get-profile` without token | 401 |
| `GET /api/user/get-profile` with `token: forged.jwt.value` | 401 |
| Patient token in `token` header on `GET /api/admin/appointments` | 401 |
| Patient token in `atoken` header on `GET /api/admin/appointments` | 403 |
| Doctor token in `dtoken` header on `GET /api/admin/appointments` | 401 |
| Patient token in `token` header on `GET /api/doctor/appointments` | 401 |
| Doctor token on `GET /api/doctor/appointments` | 200 (own list) |
| Patient token on `GET /api/user/appointments` | 200 (own list) |
| Wrong admin password | 401, generic "Invalid email or password" |

Automated coverage: `backend/tests/security.test.js` (missing/malformed/expired/tampered/wrong-role tokens, cross-patient appointment and video access, admin/doctor token misuse) and `auth.test.js`.

---

## 4. Authorization (object-level checks)

| Object / action | Rule | Tested |
|---|---|---|
| Patient appointments | Scoped to `req.userId`; cancel requires ownership (`findOne({ _id, userId })`) | `security.test.js`, `appointments.test.js` |
| Doctor appointments | Scoped to `req.docId`; complete/cancel require `docId` ownership | `appointments.test.js`, E2E stage C2 |
| Admin appointments | Admin guard only | `security.test.js` |
| Reviews — edit/delete | Only the review's `patientId`; others get 403 | `reviews.test.js`; E2E stage G (second QA account edit/delete → 403, content unchanged) |
| Reviews — moderation | Admin only; patient token → 401 | `reviews.test.js`; E2E stage G |
| Contact messages — own list | Patient list scoped to `userId`; doctor list scoped to `doctorId`; admin lists all | `contact-and-admin.test.js` |
| Contact reply / delete | Admin only | `contact-and-admin.test.js`; E2E stage E4 |
| Video token — patient | Only the patient on that appointment; cancelled appointment rejected | `video.test.js`, `security.test.js` |
| Video token — doctor | Only the doctor on that appointment (docId match); cancelled rejected | `video.test.js` |
| Video call log / history | Patient, treating doctor or admin only; foreign patient → 403; cancelled appointment cannot be logged | `video.test.js`; E2E stage G (foreign patient log/history → 403) |

---

## 5. Input validation & injection

| Surface | Validation |
|---|---|
| JSON body parsing | `express.json({ limit: "1mb" })`; malformed JSON → 400 "Invalid JSON body". |
| NoSQL operator injection | No request body is spread into a query. Login/register/profile/contact fields are coerced with `String(...)`; `slotDate` must match `^\d{1,2}_\d{1,2}_\d{4}$` before being used as a key; `slotTime` is normalised before use. Local probe: `{"email":{"$ne":null},"password":{"$ne":null}}` → 401 on both `/api/user/login` and `/api/admin/login`. |
| Slot booking | `normaliseSlotTime` rejects invalid hours/minutes and 24-hour formats; `slotTimePattern` produces a regex matching canonical and legacy variants; `parseSlotDate` rejects impossible dates (`31_02_2026`, `99_99_2026`). Reservation is an atomic `findOneAndUpdate` guarded by `$not: <regex>`. Past dates are deliberately not rejected (server UTC vs client local-time mismatch; covered by tests and documented). |
| Profile update | Name ≤ 80 chars; phone `^[+\d][\d\s-]{6,17}$`; `dob` real `YYYY-MM-DD`, not future, not > 130 years old; `gender` ∈ `Male|Female|Other`; address must be JSON object; user must exist. |
| Doctor profile update | Fees ≥ 0 and finite; name/about/degree/speciality/experience/licence string checks; `available` boolean only when defined; image URL host/cloud/path validated. |
| Review | Rating integer 1–5; comment 1–1000 chars after trim; one review per patient per doctor; doctor must exist; doctor's aggregate `averageRating` / `totalReviews` recomputed from the collection after add/edit/delete/moderation. |
| Contact | Subject/message required and length-bounded; sender type derived from verified token rather than trusted body field. |
| Video log | `appointmentId` must be a real appointment; timestamps must be valid dates and `end >= start`; duration clamped; history array capped at 50. |
| Error responses | Generic messages (`"Invalid email or password"`, `"Unexpected server error"`); no stack traces or secrets returned. |

---

## 6. File uploads & third-party services

### Uploads

- Route-level Multer: `upload.single("image")` on `POST /api/user/update-profile`, `POST /api/admin/add-doctor`, `POST /api/doctor/upload-image`.
- MIME allow-list: `image/jpeg`, `image/png`, `image/webp`, `image/gif`; anything else → 400 `"Only JPG, PNG, WebP or GIF images are allowed"` (SVG regression-tested).
- Size limit 5 MB → 413 via the central error handler; wrong field name / unexpected files → 400 (previously 500).
- Files are stored in a gitignored `uploads/` directory with random names (`<timestamp>-<random>.<ext>`); the directory is not served statically. Temporary files are removed in `finally` or on validation failure.
- Doctor profile `image` updates accept only `https://res.cloudinary.com/<cloud>/image/upload/...` URLs; other values are silently ignored rather than stored.
- Uploads are relayed to Cloudinary (`folder: "doctors"` / profile images) and deleted locally afterwards.

### Cloudinary

- Credentials (`CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`) are server-side only. Health reports `cloudinary: configured|not_configured` without exposing values.
- **Not verified live:** no real Cloudinary credentials exist in this environment. The end-to-end run used a local Cloudinary-compatible HTTP stub and a mocked `res.cloudinary.com/qa-cloud` image host; the upload path, URL storage and rendering were exercised end-to-end against that stub only.

### ZEGO video

- `ZEGO_SERVER_SECRET` never leaves the server. `generateToken04` signs a room-scoped token with a 1-hour TTL and privileges `{1: loginRoom, 2: publishStream}`.
- Room id is `appointment_<appointmentId>`; user ids are `patient_<userId>` / `doctor_<docId>`; token issuance verifies appointment ownership and rejects cancelled appointments.
- Clients receive `{ appId, token, roomId, userId, userName, role, appointmentId, … }` (flat response). E2E observed token issuance (`success: true`, appId `123456789`, roomId `appointment_…`, userId `doctor_…`, token length 382) using **sandbox** credentials, and the ZEGO UIKit pre-join screen rendered with the correct doctor/patient names. Headless Chromium has no camera/microphone, so the SDK logged device-permission errors (categorised as sandbox noise).
- **Not verified live:** a real two-browser video consultation with production ZEGO credentials was not executed and is reported as BLOCKED in the testing report.

---

## 7. Transport, headers, CORS, rate limiting

### API headers (Helmet + Permissions-Policy)

Observed locally on `GET /api/health` (E2E stage G) and asserted in `security.test.js` / `boot.test.js`:

| Header | Observed value |
|---|---|
| `X-Powered-By` | absent |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Content-Security-Policy` | `default-src 'none';base-uri 'none';form-action 'none';frame-ancestors 'none'` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |
| `Strict-Transport-Security` | `max-age=15552000; includeSubDomains` |
| `Cross-Origin-Resource-Policy` | `cross-origin` (so the two Vercel origins can read JSON via CORS) |
| `X-Content-Type-Options` on errors / 404 | asserted by automated tests |

### CORS

- `allowedOrigins()` = defaults `http://localhost:5173`, `http://localhost:5174`, `https://doctor-and-patient.vercel.app`, `https://doctor-and-patient-admin.vercel.app` plus any comma-separated `CLIENT_URLS` / `CORS_ORIGINS`.
- Allowed headers: `Content-Type, Authorization, token, atoken, dtoken`; methods `GET, POST, PUT, DELETE, OPTIONS`.
- Requests with no `Origin` are allowed (curl / server-to-server).
- Local runtime probes: `Origin: https://evil.example` → **403**, no `Access-Control-Allow-Origin`; `Origin: http://localhost:5173` → exact origin echoed; preflight `OPTIONS /api/user/get-profile` → **204** with `Access-Control-Allow-Headers` including `token`.

### Rate limiting (`backend/middlewares/rateLimit.js`, `express-rate-limit` v8)

| Scope | Default | Window | Overrides |
|---|---|---|---|
| `POST /api/user/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `POST /api/user/login` | 20 | 15 min | `RATE_LIMIT_PATIENT_LOGIN_MAX`, `…_WINDOW_MS` |
| `POST /api/doctor/login` | 20 | 15 min | `RATE_LIMIT_DOCTOR_LOGIN_MAX`, `…_WINDOW_MS` |
| `POST /api/admin/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `…_WINDOW_MS` |
| `POST /api/admin/login` | 10 | 15 min | `RATE_LIMIT_ADMIN_LOGIN_MAX`, `…_WINDOW_MS` |
| `POST /api/contact/send` | 5 | 15 min | `RATE_LIMIT_CONTACT_MAX`, `…_WINDOW_MS` |
| `POST /api/reviews/add` | 10 | 1 hour | `RATE_LIMIT_REVIEW_MAX`, `…_WINDOW_MS` |
| All `/api/*` except `/api/health` | 1000 | 15 min | `RATE_LIMIT_GLOBAL_MAX`, `…_WINDOW_MS` |

- 429 responses carry `Retry-After`, standard `RateLimit*` headers and JSON `{ success: false, message, retryAfter }`.
- `app.set("trust proxy", 1)` matches Render's single proxy hop so `req.ip` is the forwarded client address and cannot be spoofed through the proxy.
- `/api/health` is registered before the limiters and is exempt.
- Store is in-memory per process (matches a single Render instance). Horizontal scaling requires a shared store.
- **Not verified live:** production 429/`Retry-After` behaviour — Render API unreachable.

### Frontend / admin headers & CSP

- `frontend/vercel.json` and `admin/vercel.json` set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS (2 years, `includeSubDomains`), `Permissions-Policy: camera=(self), microphone=(self), geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- CSP: `default-src 'self'`; `script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'` + SHA-256 hash of ZEGO UIKit's inline telemetry bootstrap; `style-src 'self' 'unsafe-inline'`; `img-src` limited to self/data/blob and Cloudinary/ZEGO hosts; `connect-src` limited to self, the Render API, Cloudinary API/host and ZEGO signalling/media hosts; `object-src 'none'`; `base-uri 'self'`; `frame-ancestors 'none'`; `upgrade-insecure-requests`.
- `'unsafe-eval'` / `'wasm-unsafe-eval'` are required by the ZEGO engine and do not allow external script origins.
- Live header capture and Chromium CSP probes on both deployed origins were performed earlier in this engagement (see `FINAL_PRODUCTION_VERIFICATION.md` §3); no CSP violations were observed and the ZEGO inline-script hash was confirmed accepted and a different inline script blocked.
- If the API hostname changes, update `connect-src` in both `vercel.json` files together with `.env.production`.
- If the ZEGO SDK is upgraded, recompute the inline-script hash if the browser reports a CSP violation.

---

## 8. Configuration, secrets & dependencies

- **No `.env` files are tracked.** `.gitignore` excludes `.env`, `.env.*` (except `.env.example` and the public `.env.production` build defaults), `uploads/`, `dist/`, `node_modules/`, logs.
- `.env.production` in both web apps contains only the public API URL (`https://careos-ljoq.onrender.com`); no secrets.
- **Startup validation (`backend/config/env.js`):** fails fast on missing `MONGODB_URI`, `JWT_SECRET`; `ADMIN_EMAIL` / `ADMIN_PASSWORD` are optional first-run bootstrap values that seed the first DB admin once (never used for login comparisons); rejects placeholder values (`replace-with…`, `your-…`, `<…>`), malformed `MONGODB_URI` schemes and invalid `PORT`; warns on short `JWT_SECRET`, odd `ADMIN_EMAIL`, partial Cloudinary/ZEGO configuration. Logs variable names as `set`/`missing` — never values.
- **Log redaction (`backend/utils/redact.js`):** known secret values, Mongo credentials inside URIs and URL userinfo are redacted from logs and error messages; boot tests assert no secret appears in child-process output.
- **Dependency audit (`npm audit --omit=dev`):** backend **0**, frontend **0** (was 5), admin **0** (was 6). The web-app fixes were lockfile-only via `npm audit fix` without `--force`; `package.json` manifests are unchanged.
- **Docker / CI:** none configured in the repository; no CI pipeline enforces these checks automatically (see recommendations).

---

## 9. Frontend security posture

- No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or dynamic `new Function` usage in `frontend/src` or `admin/src` (verified by source scan).
- User-supplied strings (names, review comments, messages, doctor fields) are rendered through React text nodes.
- External links use `rel="noopener noreferrer"`.
- Route guards in both apps redirect unauthenticated users to the login screen; this is UX-only — the API enforces authorization on every request.
- Image uploads are validated client-side against the same allow-list as the server; client checks are convenience, not the security boundary.
- Form errors and API errors are surfaced via toasts/messages; API error text is not injected as HTML.
- Test-only accounts and QA data created during E2E existed only in the in-memory local database (destroyed with the process) — no production data was touched.

---

## 10. What was NOT verified

| Item | Status | Reason |
|---|---|---|
| Live Render API headers, CORS, RBAC, rate limits | **BLOCKED** | `https://careos-ljoq.onrender.com` unreachable (HTTP 000) throughout; no dashboard/log access |
| Live production 429 response and `Retry-After` | **BLOCKED** | Requires reachable production API |
| Real Cloudinary upload / deletion with production account | **NOT TESTED** | No credentials in this environment; local compatible stub used |
| Real two-browser ZEGO video call | **NOT TESTED** | No production ZEGO credentials; headless Chromium lacks camera/microphone; token issuance and UIKit pre-join screen were verified only |
| MongoDB Atlas connectivity / TLS / network ACL from Render | **NOT TESTED** | Requires Render service and Atlas access |
| Penetration testing / fuzzing / load testing | **NOT PERFORMED** | Out of scope for this round |
| Email/SMS delivery, payment flows | N/A | Not implemented in CareOS |
| Browser matrix beyond Chromium (Safari, Firefox, real iOS/Android) | **NOT TESTED** | Only Chromium (Playwright) was executed |
| Automated dependency CVE monitoring / CI | **NOT CONFIGURED** | No CI workflow in repo |

---

## 11. Residual risks & recommendations (owner)

1. **Restore and verify the Render service** first (see `CAREOS_DEPLOYMENT_GUIDE.md`). Until `/api/health` returns 200 with `database.status: "up"`, nothing above can be confirmed in production.
2. **Re-run live security probes once healthy:** headers on `/api/health`, disallowed-origin CORS → 403, patient token on `/api/admin/*` → 401/403, and the login rate limit → 429 with `Retry-After` (or temporarily lower `RATE_LIMIT_PATIENT_LOGIN_MAX`).
3. **Token storage:** both web apps keep JWTs in `localStorage`. Moving to `HttpOnly` cookies with `SameSite` would reduce XSS token-theft impact but requires CSRF handling and is a design change beyond this round.
4. **Session revocation:** no logout denylist; rotating `JWT_SECRET` invalidates all sessions. Deleting an admin account invalidates that admin's tokens on the next request.
5. **Account lockout:** only IP-based rate limits exist; distributed credential stuffing from many IPs is not mitigated.
6. **Rate-limit store:** in-memory only — move to a shared store before running more than one API instance.
7. **Uploads:** MIME type is taken from `file.mimetype` (client-declared), though content is generally validated/re-encoded by Cloudinary on delivery; consider magic-byte sniffing server-side if stronger guarantees are needed.
8. **Account enumeration:** registration and add-doctor reveal existing emails (409) by design; login uses a generic error. Consider whether registration enumeration is acceptable.
9. **CI security gates:** add a workflow running backend tests, lint/tests/build for both apps, and `npm audit --omit=dev` on every push.
10. **Live third-party verification:** perform a real Cloudinary upload and a two-browser ZEGO call from the deployed apps with production credentials and confirm no CSP violations in DevTools.

---

## Appendix — reproduce the local security checks

```bash
# Automated: headers, CORS, RBAC, token tampering, ownership, rate limits, boot/readiness
cd backend && npm test

# Focused security suites
cd backend && node --test tests/security.test.js tests/rateLimit.test.js tests/boot.test.js \
  tests/startup.test.js tests/auth.test.js tests/contact-and-admin.test.js

# Dependency audits
cd backend  && npm audit --omit=dev
cd frontend && npm audit --omit=dev
cd admin    && npm audit --omit=dev

# Local end-to-end run (stage G = 32 runtime security probes): see CAREOS_TESTING_REPORT.md §6
# for the local harness (in-memory MongoDB, upload stub, sandbox ZEGO credentials).
```
