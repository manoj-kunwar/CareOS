# CareOS — Deployment & Operations Guide

**Date:** 2026-12-26 IST
**Repository:** `manoj-kunwar/CareOS`, branch `main`
**Audience:** repo owner / operator with access to Render and Vercel dashboards.

> **Current production status (2026-12-26, verified):** the Render API is live at **`https://careos-nmob.onrender.com`** (service `CareOS`, `srv-dcnubg56e07s7394hhhg`, commit `82c955c`; `/api/health` → `200` with database up, Cloudinary and ZEGO configured). Both Vercel production apps deployed successfully from the same commit. Admin auth is database-backed (bcrypt-hashed `admins` collection); the `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars were removed from Render after the first admin was seeded and login continues to work. Earlier audit notes below that describe the retired `careos-ljoq` host or an unreachable API are historical. Never put real secrets in docs, commits, tickets or logs.

---

## 1. Current deployment topology

| Component | Host | Source / root | Build | Start | Production URL |
|---|---|---|---|---|---|
| REST API | Render | `backend/` | `npm ci` | `npm start` (`node server.js`) | `https://careos-nmob.onrender.com` |
| Patient web app | Vercel | `frontend/` | `npm run build` | static (`dist/`) | `https://doctor-and-patient.vercel.app` |
| Admin & doctor panel | Vercel | `admin/` | `npm run build` | static (`dist/`) | `https://doctor-and-patient-admin.vercel.app` |
| Database | MongoDB Atlas | — | — | — | connection string in `MONGODB_URI` (Render env) |
| Image uploads | Cloudinary | — | — | — | server-side credentials (Render env) |
| Video | ZEGO Cloud | — | — | — | server signs Token04; browser joins via ZEGO UIKit |

Runtime requirement: **Node.js ≥ 20.19** (enforced by `backend/package.json` `engines`; Mongoose 9 / MongoDB driver). Node 22 LTS is recommended.

Both web apps resolve the API URL at runtime (`resolveBackendUrl`): a missing or retired `VITE_BACKEND_URL` falls back to `https://careos-nmob.onrender.com`, and `vercel.json` CSP `connect-src` allows that host. Each app has a `vercel.json` with SPA rewrites and security headers/CSP.

---

## 2. Environment variables

### 2.1 Backend (Render → service `CareOS` (`srv-dcnubg56e07s7394hhhg`) → Environment)

| Variable | Required | Example / format | Notes |
|---|---|---|---|
| `NODE_ENV` | Recommended | `production` | |
| `PORT` | No | supplied by Render | Validated 1–65535; defaults to 4000 locally. Never hard-code in Render. |
| `MONGODB_URI` | **Yes** | `mongodb+srv://user:pass@cluster/careos` | Must start with `mongodb://` or `mongodb+srv://`. URL-encode special characters in the password (`@ : / ? # [ ] %`). |
| `JWT_SECRET` | **Yes** | ≥ 32 random characters | Startup warns if shorter than 32. Rotating it invalidates all sessions. |
| `ADMIN_EMAIL` | No (first-run bootstrap) | `admin@yourdomain.com` | Optional: seeds the first MongoDB admin account once at boot when the `admins` collection is empty. After that it is not used for login. |
| `ADMIN_PASSWORD` | No (first-run bootstrap) | strong password | Optional: hashed with bcrypt and stored once when seeding the first admin. Never sent to clients. Leave both unset to create the first admin from the login page; signed-in admins add more accounts from **Admins**. |
| `CLIENT_URLS` | No | `https://doctor-and-patient.vercel.app,https://doctor-and-patient-admin.vercel.app` | Comma-separated CORS allow-list extension. Both Vercel origins and localhost are already default-allowed; add only custom domains here. |
| `CLOUDINARY_NAME` | For uploads | your cloud name | All three Cloudinary vars needed together. |
| `CLOUDINARY_API_KEY` | For uploads | — | |
| `CLOUDINARY_SECRET_KEY` | For uploads | — | |
| `ZEGO_APP_ID` | For video | numeric app id | Must be numeric. |
| `ZEGO_SERVER_SECRET` | For video | exactly 32 characters | Server-side only; never returned to clients. |
| `RATE_LIMIT_*` | No | see §6 | Optional overrides for per-endpoint limits/windows (e.g. `RATE_LIMIT_ADMIN_LOGIN_MAX`). |

Production note: once the first admin exists in MongoDB, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME` are not needed at runtime and have been removed from Render. Do not re-add static credentials — admin login is always verified against the database.

Placeholder values (`replace-with…`, `your-…`, `<…>`) and missing required variables abort startup with a log line naming the variable only (never the value). Optional integrations that are missing/partial produce warnings; video endpoints return `503` and uploads fail, while listings/bookings continue to work.

### 2.2 Frontend (Vercel project for `frontend/`)

| Variable | Required | Default in `.env.production` | Notes |
|---|---|---|---|
| `VITE_BACKEND_URL` | No (has default) | `https://careos-nmob.onrender.com` | Public, baked into the bundle at build time. No trailing slash. |
| `VITE_SITE_URL` | No | `https://doctor-and-patient.vercel.app` | Canonical / Open Graph URLs. |

### 2.3 Admin (Vercel project for `admin/`)

| Variable | Required | Default in `.env.production` | Notes |
|---|---|---|---|
| `VITE_BACKEND_URL` | No (has default) | `https://careos-nmob.onrender.com` | Same as above. |
| `VITE_PATIENT_APP_URL` | No | `https://doctor-and-patient.vercel.app` | "Patient site" link in the staff navbar. |

If the API hostname changes you must update **all** of: both `.env.production` files, `connect-src` in both `vercel.json` CSPs, and the Vercel dashboard env vars (if set).

---

## 3. Owner action checklist — restore the Render API (do this first)

Nothing in the application code can wake or repair a Render service from this environment. Required exact settings:

| Render setting | Value |
|---|---|
| Service | `CareOS` (`srv-dcnubg56e07s7394hhhg`, existing) |
| Root Directory | `backend` |
| Runtime | Node (22.x recommended; must be ≥ 20.19; set `NODE_VERSION=22` in env only if the runtime selector does not offer 22) |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance / plan | As intended by owner — if suspended for billing/usage, resume |

Steps:

1. **Open Render Dashboard → service `CareOS` (`srv-dcnubg56e07s7394hhhg`) → Events / Logs.** Determine the current state: suspended, failed deploy, crash loop, or sleeping free instance.
   - `Suspended` / billing hold → resume the service.
   - Failed deploy → read the latest deploy log from the top. Startup log lines are: `CareOS API starting…`, `Environment: NAME=set|missing …` (names/status only), `Connecting to MongoDB at host/db (attempt n/3)`, then `CareOS API listening on 0.0.0.0:<port>`.
   - A crash before the listening line names the failing configuration variable, placeholder value, invalid `PORT`, or MongoDB connection error.
2. **Settings:** confirm the table above (Root Directory `backend`, build `npm ci`, start `npm start`, health check `/api/health`). Confirm `PORT` is not hard-coded.
3. **Environment:** confirm `MONGODB_URI` and `JWT_SECRET` are set to real non-placeholder values; `ADMIN_EMAIL` / `ADMIN_PASSWORD` are optional first-run bootstrap values only (seed the first DB admin once, then admin login is checked against MongoDB); add `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `ZEGO_APP_ID`, `ZEGO_SERVER_SECRET` for full functionality. `CLIENT_URLS` can be left unset unless custom domains are used.
4. **MongoDB Atlas:** Database Access user exists and password is URL-encoded in `MONGODB_URI`; Network Access allows Render's egress (Render's outbound IPs are not fixed unless static outbound IPs are enabled — many setups allow `0.0.0.0/0`, which is an owner security decision). Confirm the cluster is not paused.
5. **Trigger a fresh deploy:** Manual Deploy → **Clear build cache & deploy** (do not rely on an old failed build).
6. **Watch logs** until `CareOS API listening on 0.0.0.0:<port>` appears with no fatal error.
7. **Verify health:**
   ```bash
   curl -si -m 30 https://careos-nmob.onrender.com/api/health
   ```
   Expected: `HTTP/2 200` with body containing `"status":"ok"`, `"checks":{"database":{"status":"up",…},"cloudinary":"configured","video":"configured"}` (integrations show `configured` only if the env vars are set). A `503` means the process is up but MongoDB is unreachable — check Logs for `Could not connect to MongoDB at …`.
8. **Vercel apps — already current, no action needed unless you change the API URL.** As of the 2026-12-26 admin-auth release, both Vercel production deployments succeeded from `main` commit `82c955c` via the Vercel GitHub integration, and both apps call `https://careos-nmob.onrender.com` with no localhost fallback. Docs-only commits may create newer deployments with identical app assets. Confirm after any future deploy that the bundle still targets the Render API.
9. **Re-run the live verification** in §7 (health, headers, CORS, RBAC, patient/doctor/admin workflows, Cloudinary upload, ZEGO two-browser call). Record actual results in `docs/FINAL_PRODUCTION_VERIFICATION.md`.

---

## 4. Vercel configuration (both projects)

| Setting | Patient app (`frontend/`) | Admin app (`admin/`) |
|---|---|---|
| Framework preset | Vite | Vite |
| Root Directory | `frontend` | `admin` |
| Build Command | `npm run build` | `npm run build` |
| Output Directory | `dist` | `dist` |
| Install Command | `npm ci` (or default) | `npm ci` (or default) |
| Node version | 20.19+ / 22.x | 20.19+ / 22.x |
| Env vars | `VITE_BACKEND_URL`, optional `VITE_SITE_URL` | `VITE_BACKEND_URL`, optional `VITE_PATIENT_APP_URL` |
| Rewrites | `vercel.json` SPA rewrite (excludes `/assets/*` and files with extensions) | Same |
| Headers/CSP | `vercel.json` headers block | `vercel.json` headers block |

Notes:

- **Admin DNS quirk:** on the audit machine `doctor-and-patient-admin.vercel.app` intermittently timed out with the local resolver but responded instantly with `curl --resolve doctor-and-patient-admin.vercel.app:443:76.76.21.21 …` (and `216.198.79.3`). This is a local resolver issue, not a Vercel outage; verify from another network before changing DNS.
- **CSP changes:** `script-src` includes a SHA-256 hash of ZEGO UIKit's inline telemetry bootstrap script plus `'unsafe-eval'`/`'wasm-unsafe-eval'` (required by the ZEGO engine). `img-src`/`connect-src` allow Cloudinary and ZEGO hosts. If you upgrade the ZEGO SDK or move the API, update `vercel.json` and re-run the browser console check for CSP violations.
- **Bundle secret hygiene:** Vite variables are public. Never put secrets in `VITE_*` variables.

---

## 5. Third-party services

### MongoDB Atlas
- Create a database user with read/write on the `careos` database; URL-encode special characters in `MONGODB_URI`.
- Allow Render egress in Network Access; keep the cluster running.
- The API retries the initial connection 3 times (5 s, 10 s backoff) and exits non-zero if all fail, so a broken URI shows up as a failed deploy rather than a half-alive service.

### Cloudinary
- Values required: cloud name, API key, API secret (server-side only).
- Uploads go through the API (`multer` → Cloudinary) with JPEG/PNG/WebP/GIF allow-list, 5 MB limit and random temp names.
- Doctor profile updates accept only `https://res.cloudinary.com/<CLOUDINARY_NAME>/image/upload/...` image URLs.
- Verify after deploy by uploading a patient/doctor photo from the deployed apps and opening the returned `res.cloudinary.com/<cloud>/…` URL.

### ZEGO Cloud
- Create a project, copy the numeric App ID and the 32-character Server Secret into Render env; never expose the secret to a frontend.
- Server signs Token04 tokens valid for 1 hour, scoped to `appointment_<id>` room and `patient_<id>` / `doctor_<id>` users, only for the appointment's patient/doctor (admins allowed for history).
- Verify two-browser video after deploy and check DevTools console for CSP violations.

---

## 6. Security & rate-limit configuration

| Scope | Default | Window | Overrides |
|---|---|---|---|
| `POST /api/user/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `POST /api/user/login` | 20 | 15 min | `RATE_LIMIT_PATIENT_LOGIN_MAX`, `RATE_LIMIT_PATIENT_LOGIN_WINDOW_MS` |
| `POST /api/doctor/login` | 20 | 15 min | `RATE_LIMIT_DOCTOR_LOGIN_MAX`, `RATE_LIMIT_DOCTOR_LOGIN_WINDOW_MS` |
| `POST /api/admin/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `POST /api/admin/login` | 10 | 15 min | `RATE_LIMIT_ADMIN_LOGIN_MAX`, `RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS` |
| `POST /api/contact/send` | 5 | 15 min | `RATE_LIMIT_CONTACT_MAX`, `RATE_LIMIT_CONTACT_WINDOW_MS` |
| `POST /api/reviews/add` | 10 | 1 hour | `RATE_LIMIT_REVIEW_MAX`, `RATE_LIMIT_REVIEW_WINDOW_MS` |
| All `/api/*` except `/api/health` | 1000 | 15 min | `RATE_LIMIT_GLOBAL_MAX`, `RATE_LIMIT_GLOBAL_WINDOW_MS` |

- Limits are per IP and per endpoint; 429 responses include `Retry-After`, standard `RateLimit*` headers and JSON `{ success: false, message, retryAfter }`.
- `trust proxy` is set to `1` for Render's single proxy hop. If you add another proxy/CDN layer, adjust deliberately.
- Store is in-memory per process (single Render instance). Before running multiple instances, provide a shared store (e.g. `rate-limit-redis`) to `createRateLimiter`.
- CORS: defaults allow both Vercel origins + localhost; unknown origins get `403` with no CORS grant. Extend with `CLIENT_URLS` for custom domains.
- API headers are set by Helmet (`CSP default-src 'none'`, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy: no-referrer`, `Permissions-Policy` disabling camera/mic/geo/payment, no `X-Powered-By`). See `CAREOS_SECURITY_AUDIT.md`.

---

## 7. Post-deploy verification checklist

Run these only after `/api/health` returns `200`:

```bash
# 1. Readiness + headers
curl -si -m 30 https://careos-nmob.onrender.com/api/health
curl -sI -m 30 https://careos-nmob.onrender.com/api/health | \
  grep -iE 'content-security|x-frame|x-content|referrer|permissions|strict-transport|x-powered'

# 2. CORS: allowed origin echoes; evil origin is rejected without ACAO
curl -s -o /dev/null -D - -H 'Origin: https://doctor-and-patient.vercel.app' https://careos-nmob.onrender.com/api/health | grep -i access-control-allow-origin
curl -s -o /dev/null -w '%{http_code}\n' -H 'Origin: https://evil.example' https://careos-nmob.onrender.com/api/health   # expect 403

# 3. Frontends
curl -s -o /dev/null -w '%{http_code}\n' https://doctor-and-patient.vercel.app
curl -s -o /dev/null -w '%{http_code}\n' https://doctor-and-patient-admin.vercel.app
```

Then, using **dedicated QA accounts only** (never real patient data):

1. **Patient:** register fresh `qa+<timestamp>@…` → login → `/doctors` loads real doctors → open a doctor → book a future slot → see it in `/my-appointments` → cancel it → confirm the slot frees up → update profile with a photo → contact form → submit review after a completed visit.
2. **Doctor (created by admin for QA):** login on admin app Doctor tab → dashboard → appointments → status update persists after reload → start video call (token issued, joins room) → call history recorded.
3. **Admin:** login → dashboard counts → add/edit test doctor (upload photo) → toggle availability → appointments list → review moderation (hide/restore) → reply to a QA contact message → delete a QA-only test message.
4. **Video:** two browsers (patient + doctor) join the same appointment; verify audio/video and zero CSP violations in the console.
5. **Security:** patient token on `GET /api/admin/dashboard` → 401/403; disallowed origin → 403; trigger login rate limit with a temporary low `RATE_LIMIT_PATIENT_LOGIN_MAX` or 21 attempts and confirm 429 + `Retry-After`.
6. **Cleanup:** remove QA-only data where the UI allows; do not leave test doctors/messages/reviews on production.

Record the real outcomes (pass/fail + timestamp) in `docs/FINAL_PRODUCTION_VERIFICATION.md`. Do not mark workflows passed without observed evidence.

---

## 8. Local development

```bash
# API
cd backend
npm ci
cp .env.example .env        # fill MONGODB_URI, JWT_SECRET; optional first-run ADMIN_EMAIL/ADMIN_PASSWORD, Cloudinary/ZEGO
npm run dev                 # http://localhost:4000  (or: npm start)

# Patient app
cd frontend
npm ci
cp .env.example .env        # VITE_BACKEND_URL=http://localhost:4000
npm run dev                 # http://localhost:5173

# Admin & doctor panel
cd admin
npm ci
cp .env.example .env        # VITE_BACKEND_URL=http://localhost:4000, VITE_PATIENT_APP_URL=http://localhost:5173
npm run dev                 # http://localhost:5174
```

Tests and audits:

```bash
cd backend  && npm test
cd frontend && npm run lint && npm test && npm run build
cd admin    && npm run lint && npm test && npm run build
(cd backend && npm audit --omit=dev); (cd frontend && npm audit --omit=dev); (cd admin && npm audit --omit=dev)
```

Local tests use `mongodb-memory-server`; ZEGO and Cloudinary are optional for the suite (sandbox env is created by `backend/tests/helpers.js`). Never commit `.env` files, real credentials, production data or exported tokens.

---

## 9. Rollback

1. **API:** Render → service `CareOS` (`srv-dcnubg56e07s7394hhhg`) → Deploys → select the last known-good deploy → **Rollback** (or push a revert commit and redeploy). Rolling back the code does not change env vars.
2. **Web apps:** Vercel → project → Deployments → last known-good deployment → **Promote to Production** (instant). Because `.env.production` bakes the API URL at build time, promote only builds that point at the current API host.
3. **Database:** there are no automated migrations; code changes are additive. Avoid deleting collections on rollback.
4. After a rollback, re-check `/api/health` and the QA smoke flows.

---

## 10. Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| `curl` to `/api/health` exits `000` / times out | Service suspended, failed build, crash loop, or free instance not waking | Render Events/Logs; follow §3. Free instances may cold-start for tens of seconds — retry with `-m 60` after opening the dashboard. |
| `/api/health` returns `503` with `database.status: "down"` | MongoDB unreachable | Check Logs for `Could not connect to MongoDB at …`; verify `MONGODB_URI`, password URL-encoding, Atlas user, Atlas network access and cluster state. |
| Deploy fails instantly with `… is required but is not set` / `still contains a placeholder value` | Missing or placeholder env var | Set real values in Render Environment; redeploy. |
| Deploy fails with `PORT must be an integer…` | Bad `PORT` override | Remove any manual `PORT` env var; Render supplies it. |
| Deploy exits after 3 MongoDB attempts | URI syntax, credentials or Atlas access | Fix `MONGODB_URI` / Atlas network; logs redact credentials. |
| Browser shows CORS error | Origin not allowed | Add the exact origin (scheme + host, no trailing slash) to `CLIENT_URLS` on Render or to `CORS_ORIGINS`; defaults already cover the two Vercel origins and localhost. |
| Patient/admin pages load but API calls fail | Render API down or bundle built for wrong API | Check `/api/health`; check Vercel build env/`.env.production`; rebuild after changing `VITE_BACKEND_URL`. |
| Deep link on Vercel returns 404 | Rewrite missing/changed | Keep the SPA rewrite in `vercel.json`; files with extensions and `/assets/*` must remain excluded. |
| Admin Vercel domain slow/times out locally | Local DNS resolver | Test with `curl --resolve doctor-and-patient-admin.vercel.app:443:76.76.21.21 …`; verify from another network. |
| Patient/doctor photo upload fails | Cloudinary env missing/partial or invalid file | Check `/api/health` `cloudinary` value, Render logs, file type (JPEG/PNG/WebP/GIF) and size ≤ 5 MB. |
| "Video consultations are not configured" (503) | `ZEGO_APP_ID` / `ZEGO_SERVER_SECRET` missing or placeholder | Set both on Render (secret exactly 32 chars); redeploy. |
| Video room shows "Equipment authorization" / camera denied | Browser/device permission or no camera | Allow camera/microphone in the browser; test in a real headed browser (headless has no devices). |
| Video works but console shows CSP violation | SDK changed inline script or new host | Recompute the inline-script SHA-256 hash in both `vercel.json` files / allow the new ZEGO host, redeploy. |
| `429 Too Many Requests` for normal testers | Rate limits hit from shared IP | Wait for `Retry-After` or temporarily raise the specific `RATE_LIMIT_*_MAX` on a staging service; do not disable limits in production permanently. |
| Admin login fails after env change | Admin password is stored in MongoDB (bcrypt), not read from env at login | Sign in with the password set when the account was created; if no admin existed at deploy time, the bootstrap `ADMIN_EMAIL`/`ADMIN_PASSWORD` seeded it once. |
| Old admin tokens stop working | Admin account deleted or `JWT_SECRET` rotated | Expected: tokens are re-checked against the `admins` collection and all sessions are invalidated. |

---

## 11. Remaining owner actions (summary)

1. **Restore the Render API** (§3) and confirm `GET /api/health` → `200`, `database.status: "up"`.
2. **Vercel:** both apps already serve `7d8b92c` (verified 2026-12-26 via GitHub deployments + bundle hashes); only redeploy if you change `VITE_BACKEND_URL` or `vercel.json`.
3. **Run the post-deploy verification** (§7) with QA-only accounts; record real results.
4. **Verify live integrations:** Cloudinary uploads, real two-browser ZEGO video under CSP, Atlas connectivity.
5. **Verify live security controls:** headers, CORS 403, RBAC 401/401, login 429 + `Retry-After`.
6. **Optional hardening:** shared rate-limit store before scaling horizontally, CI workflow for tests/audits, `HttpOnly` cookie sessions, committed Playwright E2E suite, magic-byte upload validation.

Related evidence: `docs/CAREOS_FINAL_AUDIT.md`, `docs/CAREOS_SECURITY_AUDIT.md`, `docs/CAREOS_TESTING_REPORT.md`, `docs/FINAL_PRODUCTION_VERIFICATION.md`.
