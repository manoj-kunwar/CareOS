# CareOS — Final Production Blocker Resolution & Verification

**Date:** 2026-12-25 23:25 – 2026-12-26 00:05 IST (verification window)
**Repository:** [manoj-kunwar/CareOS](https://github.com/manoj-kunwar/CareOS) · branch `main`
**Audited commit:** `526e1c3` → **frontend fixes:** `a5fae37` → **security hardening:** `9893231` → **this report + boot tests:** commit adding `backend/tests/boot.test.js` and this file.

> **Update — 2026-12-26 final audit round (read this first).** This file records the earlier production verification (`9893231` / `345a70f` baseline). A further full audit round followed on `345a70f`; its detailed results are in `CAREOS_FINAL_AUDIT.md`, `CAREOS_SECURITY_AUDIT.md`, `CAREOS_TESTING_REPORT.md` and `CAREOS_DEPLOYMENT_GUIDE.md`.
>
> | Item | Latest status (2026-12-26) |
> |---|---|
> | Backend tests | **112 / 112 passed**, 32 suites (was 92) — +20 regression tests |
> | Frontend tests / lint / build | **27 / 27 passed**, 8 files, lint clean, build OK (was 14) |
> | Admin tests / lint / build | **13 / 13 passed**, 5 files, lint clean, build OK (was 11) |
> | Dependency audit (`--omit=dev`) | backend 0, frontend 0, admin 0 |
> | Local Playwright E2E (QA backend, in-memory MongoDB, Cloudinary stub, sandbox ZEGO) | **24 / 24 workflows, 271 / 271 checks, 90 / 90 responsive checks passed**, 0 unexpected console errors |
> | Local security probes | 32 / 32 passed (headers, CORS, RBAC, injection, concurrent duplicate, ownership) |
> | Render API `https://careos-ljoq.onrender.com/api/health` | **STILL UNREACHABLE** — HTTP 000 after 25 s; external blocker unchanged |
> | Vercel apps | Patient `200` (0.88 s), Admin `200` (0.76 s) at last check; last observed deployment is `9893231`, behind `main` |
> | Live production workflows / live integrations | **STILL BLOCKED** — Render API down, no production QA accounts or real Cloudinary/ZEGO credentials available |
>
> **Verdict remains: NOT PRODUCTION READY** — not because of any known open code defect, but because the production API is down and every live workflow, live security control and live third-party integration is therefore unverified. Owner checklist: `CAREOS_DEPLOYMENT_GUIDE.md` §3 and §7.

## Verdict

**Code-side production blockers are resolved and verified locally.** **The deployment is still NOT production-ready, because the Render API (`https://careos-ljoq.onrender.com`) remains unreachable.** That single external blocker prevents every authenticated workflow and every live API security check from being executed. No Render logs or dashboard data were accessible from this environment, and nothing in this report claims otherwise.

| Area | Result | Evidence |
|---|---|---|
| Startup hardening / env validation / readiness probe | **PASS** (local + automated) | 3 new real-process boot tests + unit tests; local boot smoke |
| Render API restored | **FAIL / BLOCKED** | `curl` HTTP 000 timeouts; external fetcher returned `503`; no dashboard access |
| Rate limiting | **PASS** (code + automated tests) · live 429 probe **BLOCKED** | `rateLimit.test.js` (limit, 429 format, `Retry-After`, independent buckets, per-IP) |
| Security headers — backend | **PASS** (automated) | Helmet headers asserted in `security.test.js` and `boot.test.js` |
| Security headers — Vercel patient + admin | **PASS** (live) | Header capture from both production origins; CSP hash probe in Chromium |
| Security regression tests | **PASS** (automated) · live probes **BLOCKED** | `security.test.js` + `rateLimit.test.js` + existing suite |
| Live patient / doctor / admin workflows | **BLOCKED** | Render API down; no production test accounts supplied |
| Live video consultation under the new CSP | **NOT TESTED** (blocked) | CSP hash and ZEGO inline script verified in isolation; end-to-end call needs API |
| Backend suite | **PASS** 92/92 | `cd backend && npm test` |
| Frontend / Admin lint, tests, production build | **PASS** | 14/14 and 11/11 tests, lint clean, both builds succeed |
| Playwright live smoke (Vercel apps) | **PASS** 56/56 views | 4 viewports × (10 patient + 4 admin routes), zero CSP violations/errors |
| Documentation + GitHub | **PASS** (this commit, pushed to `main`) | See §8 |

## 1. Backend / Render outage diagnosis

### What was observed (reproducible)

| Probe | Result |
|---|---|
| `curl -m 25` and `curl -m 75` on `https://careos-ljoq.onrender.com/api/health` (this machine, repeated) | `http=000`, 0 bytes received, timeouts after 25 s and 75 s (matches the 30+ attempts / 240 s in the audit) |
| Independent external fetch of the same URL | HTTP `503` (non-2xx from Render's edge) |
| `https://doctor-and-patient.vercel.app/api/health` | SPA HTML (the API is on Render; expected) |

The external `503` shows DNS/TLS reach Render's edge, but no healthy origin answers. The local `000` timeouts are consistent with that. **The service has not been observed healthy at any point during this session.** Render dashboard/log access is not available from this environment, so the root cause inside Render (suspended service, failed deploy, crash loop, or free-tier instance not waking) could not be confirmed. It is **not** reported as fixed.

### Startup path review (the code that will run when Render redeploys)

- **Entry point:** `backend/server.js`, `npm start` → `node server.js`. `engines.node` is now `>=20.19.0` (required by Mongoose 9); Render must use Node 20.19+ (Node 22 LTS recommended). `PORT` is read from the environment, validated as an integer 1–65535, and defaults to `4000`; the server binds `0.0.0.0`.
- **Environment validation (`backend/config/env.js`)** runs before any connection: required `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`; rejects placeholder values (`replace-with…`, `your-…`, etc.), malformed `MONGODB_URI` schemes and invalid `PORT`; warns (without failing) on short `JWT_SECRET`, odd `ADMIN_EMAIL`, and missing/partial optional Cloudinary or ZEGO configuration. Every variable is logged as `set`/`missing` — values are never printed.
- **MongoDB (`backend/config/mongodb.js`)**: 3 connection attempts with backoff (`serverSelectionTimeoutMS=10000`, delays 5 s then 10 s), each logged with the host/database only (`mongodb+srv://host/db`, credentials stripped). If all attempts fail the process logs the reason (with credentials redacted) and exits `1`, so Render shows a failed deploy instead of a half-alive service.
- **Cloudinary** failure is non-fatal (listings/bookings keep working; uploads are reported as unavailable). **ZEGO** absence is logged as a warning; video endpoints return `503` instead of crashing.
- **Readiness (`GET /api/health`)**: `200 {"status":"ok","checks":{"database":{"status":"up","latencyMs":…}}}` only when Mongoose is connected **and** a real `ping` succeeds within 2.5 s; otherwise `503 {"status":"unavailable","checks":{"database":{"status":"down"}}}`. The route is registered before the rate limiters, so probes are never throttled. It does **not** report healthy when MongoDB is unavailable.
- **Logging (`utils/logger.js`, `utils/redact.js`)**: timestamped lines; known secret values, `mongodb[+srv]://user:pass@` credentials and URL credentials are redacted from every message and stack trace.
- **Lifecycle**: `SIGTERM`/`SIGINT`/`unhandledRejection`/`uncaughtException` trigger graceful shutdown (HTTP server, Mongoose) with a 10 s forced-exit guard.
- **Import-time crash check:** no module in `backend/` throws at import time; all env access is lazy or inside handlers.

### Local evidence

- Real-process boot test (`backend/tests/boot.test.js`, new): starts `server.js` as a child process against a real in-memory MongoDB → `/api/health` returns `200` with `database.status=up` and `latencyMs`; stopping MongoDB flips the same endpoint to `503` with `database.status=down`; `SIGTERM` exits `0` with `Shutdown complete`; logs contain no JWT secret / admin password / Mongo credentials.
- Missing env → exits `1`, logs `MONGODB_URI is required but is not set` and `Failed to start server`, never listens. Placeholder credentials → exits `1` before attempting a database connection.
- Manual local boot with an empty environment produced the same clear, secret-free output (variables listed `missing`, no connection attempted).

### Owner diagnosis checklist (Render dashboard → service `careos-ljoq`)

1. **Events / Logs:** is the service `Suspended`, in a failed deploy, or crash-looping? Read the latest deploy log from the top — the new startup lines show exactly where it stops (`CareOS API starting…`, `Environment: …=set/missing`, `Connecting to MongoDB at host/db (attempt n/3)`, `CareOS API listening on 0.0.0.0:<port>`).
2. **Settings:** Root Directory `backend`, Build Command `npm ci` (or `npm install`), Start Command `npm start`, Health Check Path `/api/health`, instance type/region as intended. If the service was suspended for billing/usage, resume it.
3. **Runtime:** set `NODE_VERSION` to a current 22.x (or otherwise ensure Node ≥ 20.19). `9893231` upgraded Mongoose to 9; the outage predates that commit, but the redeploy needs a compatible Node.
4. **Environment variables:** confirm `MONGODB_URI`, `JWT_SECRET` (≥ 32 random chars), `ADMIN_EMAIL`, `ADMIN_PASSWORD` are set and not placeholders. Confirm `MONGODB_URI` credentials are URL-encoded if they contain `@ : / ? # [ ] %` and that the Atlas IP access list allows Render (Render egress is not fixed unless static outbound IPs are enabled). Optional but needed for full functionality: `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `ZEGO_APP_ID`, `ZEGO_SERVER_SECRET` (exactly 32 chars). `CLIENT_URLS` may be omitted — both Vercel origins and localhost are default-allowed.
5. **Redeploy:** Manual Deploy → Clear build cache & deploy. Watch for `CareOS API listening on 0.0.0.0:<port>`.
6. **Verify:** `curl -i https://careos-ljoq.onrender.com/api/health` must return `200` with `"status":"ok"` and `"database":{"status":"up",…}`. A `503` means the process is up but MongoDB is unreachable — check the `Could not connect to MongoDB at …` line in Logs.

## 2. Rate limiting (implemented in `9893231`)

`backend/middlewares/rateLimit.js` uses `express-rate-limit` v8. Limiters are **per endpoint** (independent buckets — exhausting one never locks out another), IP-based, and mounted in `app.js` before the routers.

| Scope | Default limit | Window | Overrides |
|---|---|---|---|
| `POST /api/user/register` | 10 | 1 hour | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `POST /api/user/login` | 20 | 15 min | `RATE_LIMIT_PATIENT_LOGIN_MAX`, `RATE_LIMIT_PATIENT_LOGIN_WINDOW_MS` |
| `POST /api/doctor/login` | 20 | 15 min | `RATE_LIMIT_DOCTOR_LOGIN_MAX`, `RATE_LIMIT_DOCTOR_LOGIN_WINDOW_MS` |
| `POST /api/admin/login` | 10 | 15 min | `RATE_LIMIT_ADMIN_LOGIN_MAX`, `RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS` |
| `POST /api/contact/send` | 5 | 15 min | `RATE_LIMIT_CONTACT_MAX`, `RATE_LIMIT_CONTACT_WINDOW_MS` |
| `POST /api/reviews/add` | 10 | 1 hour | `RATE_LIMIT_REVIEW_MAX`, `RATE_LIMIT_REVIEW_WINDOW_MS` |
| All `/api/*` except `/api/health` | 1000 | 15 min | `RATE_LIMIT_GLOBAL_MAX`, `RATE_LIMIT_GLOBAL_WINDOW_MS` |

- **No password reset/change endpoints exist** in CareOS, so no password-specific limiter is applicable. Password fields on register/login are covered by those limiters.
- **Response format:** HTTP `429`, `Content-Type: application/json`, `Retry-After: <integer seconds>`, `RateLimit` / `RateLimit-Policy` standard headers, body `{ "success": false, "message": "Too many requests. Please try again later.", "retryAfter": <seconds> }`.
- **Proxy posture:** `app.set("trust proxy", 1)` — exactly one hop (Render's proxy), so `req.ip` is the client address Render forwards and clients cannot spoof `X-Forwarded-For` through the proxy.
- **Normal users:** the global limit (1000 requests / 15 min / IP) is deliberately loose; auth/contact/review limits only affect abuse patterns.
- **Scaling:** the default store is in-memory and per process, which matches the single Render instance. For multiple instances, pass a shared store (e.g. `rate-limit-redis`) into `createRateLimiter` — documented in the module and README.
- **Health checks** are registered before the limiters and are not limited.
- **Tests (`backend/tests/rateLimit.test.js`, 8 tests):** requests up to the limit are allowed; the next request is `429` with the exact JSON body, integer `Retry-After` within the window and standard headers; once limited, even valid-looking payloads are rejected; limits are tracked per client IP; valid registrations within the limit still succeed; admin, doctor, contact and review buckets are independent for the same IP; review limit applies to authenticated users.

## 3. Security headers

### Backend — Helmet (`backend/middlewares/securityHeaders.js`, mounted first in `app.js`)

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Content-Security-Policy: default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` (the API serves JSON only)
- `Strict-Transport-Security: max-age=15552000; includeSubDomains`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` (added by a small middleware after Helmet)
- `Cross-Origin-Opener-Policy: same-origin` (Helmet default), `Cross-Origin-Resource-Policy: cross-origin` so the Vercel origins can read API responses through CORS, `X-DNS-Prefetch-Control`, and `X-Powered-By` disabled.

### Frontend and Admin — `frontend/vercel.json`, `admin/vercel.json` (all routes)

- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `Permissions-Policy: camera=(self), microphone=(self), geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- **CSP:** `default-src 'self'`; `script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'` + SHA-256 hash of ZEGO UIKit's inline telemetry bootstrap; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob: https://res.cloudinary.com https://*.zegocloud.com https://*.zego.im`; `media-src 'self' blob: https://*.zegocloud.com`; `font-src 'self' data:`; `connect-src 'self' https://careos-ljoq.onrender.com https://api.cloudinary.com https://res.cloudinary.com` + ZEGO signalling/media hosts (`*.zegocloud.com`, `*.zego.im`, `*.coolzcloud.com`, `*.coolbcloud.com`, https + wss); `worker-src`/`child-src`/`frame-src` for `'self'`/`blob:`/ZEGO; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; `upgrade-insecure-requests`.
- **`'unsafe-eval'` / `'wasm-unsafe-eval'`** are required by the ZEGO WebRTC/UIKit engine and are limited to script evaluation inside the page's own bundle; no external script origins are allowed.
- Neither app loads Google Fonts, third-party analytics or external CSS; an inventory of source/HTML references found no other third-party hosts (Cloudinary/ZEGO are backend-driven).
- The CSP intentionally does not set `Cross-Origin-Embedder-Policy: require-corp`, which would block ZEGO media.
- **Changing the API URL?** Update `connect-src` in both `vercel.json` files together with `.env.production`.
- **Upgrading the ZEGO SDK?** Recompute the inline-script hash (below) if the browser console reports a CSP violation for it.

### Live verification (2026-12-25, production)

- `https://doctor-and-patient.vercel.app/` and `https://doctor-and-patient-admin.vercel.app/` both return the full header set above (Vercel serves `9893231`). Admin DNS still resolves to slow local edge IPs; `--resolve …:443:76.76.21.21` / `216.198.79.3` served the site immediately (pre-existing local DNS quirk noted in the audit, not a Vercel outage).
- **CSP behaviour in Chromium on the deployed origins:** injecting the exact ZEGO inline script text executed it (hash accepted, `scriptSpanStart`/`scriptSpanEnd` defined) on **both** patient and admin origins; injecting a different inline script was blocked (did not run). The hash in `vercel.json` equals the SHA-256 of the script text the ZEGO bundle passes to `loadJS`.
- **Post-fix Playwright smoke:** 56 views — patient `/`, `/doctors`, `/doctors/Cardiologist`, `/login`, `/about`, `/contact`, `/careers`, `/privacy-policy`, `/terms`, `/nonexistent-route` and admin `/login`, `/admin-dashboard`, `/doctor-dashboard`, `/nonexistent-route` at 375, 390, 768 and 1280 px: all `200`, exactly one `<h1>`, no horizontal overflow, every image has `alt`, every button is named, **zero CSP violations**, zero page errors, zero console errors beyond the deliberately mocked 401, zero failed non-API requests. Patient pages have header + footer; the admin login/panel has no public site footer/header by design.
- **Admin login UI under CSP:** submitting the form issues `POST https://careos-ljoq.onrender.com/api/admin/login` (mocked `401`) and the page surfaces "Invalid credentials".
- **End-to-end video call under CSP: NOT TESTED** — requires the API (appointments, video token endpoint) to be up. The evidence above covers the CSP script hash and the static asset origins, not a live ZEGO session. Cloudinary images are allowed by `img-src`; no live upload was possible with the API down.

## 4. Security regression testing (automated)

All in `backend/tests/security.test.js` (13 tests) and `backend/tests/rateLimit.test.js` (8 tests); the pre-existing functional suites still pass unchanged.

| Attack / check | Expected | Covered |
|---|---|---|
| Missing / malformed / invalid-signature / expired patient JWT | `401` JSON | ✅ `security.test.js` |
| Expired / tampered / wrong-role admin & doctor tokens | `401`/`403` | ✅ |
| Patient token (as `atoken`, as `token`, as bearer) on admin or doctor-only routes | `403` / `401`, no data | ✅ |
| Doctor token on patient-only routes | `401` | ✅ |
| Patient reading/cancelling another patient's appointment | denied, owner's appointment intact | ✅ |
| Patient requesting a video token/history for another patient's appointment | denied; owner still succeeds | ✅ |
| Anonymous or wrong-role callers requesting video tokens / call history | `401` | ✅ |
| Rate limit within limit, exceeding limit, body/header format, per-IP, independent buckets | `429` + `Retry-After` | ✅ `rateLimit.test.js` |
| Allowed origins preflight (`204` + CORS grant), unknown origin rejected (`403` JSON, no grant), disallowed preflight rejected | ✅ | ✅ `security.test.js` |
| Headers on success, 404 and error responses; no `X-Powered-By`; no CORS header without `Origin` | ✅ | ✅ |
| `/api/health` 200 when MongoDB answers, 503 when it does not (also proven with a real MongoDB stop in `boot.test.js`) | ✅ | ✅ |

**Not yet verified live (blocked by the Render outage):** real `429`/`Retry-After` from production, live CORS preflight, live RBAC probes, live headers on the Render API. These are the same assertions proven locally; re-run the commands in §7 once `/api/health` returns `200`.

## 5. Live production testing

### Verified live (Vercel + browser)

- Patient and admin apps serve `9893231` with the security headers above; SPA deep links `200`; `/robots.txt` `200` on both; admin `robots.txt` disallows crawling; SPA rewrite still excludes `/assets/*` and static files.
- Deployed bundles: patient `/assets/index-C3y1G965.js` and admin `/assets/index-CAbxIgPL.js` both contain `https://careos-ljoq.onrender.com` and **zero** occurrences of `localhost:4000`.
- Playwright sweep (details in §3): 56/56 views pass at 375/390/768/1280 px; no overflow, no unnamed controls, no missing `alt`.
- Patient home page renders (through the site header/footer) while `/api/doctor/list` is unreachable — the app degrades to its empty/error state without a blank page or JS error. The only Render API request observed from the patient app was `/api/doctor/list`.
- Admin login form renders, validates, posts to the correct Render endpoint and displays the mocked `401` message.

### Blocked (Render API unreachable)

| Workflow | Live status |
|---|---|
| Patient: register, login, browse doctors, book appointment, cancel appointment, submit review, update profile | **BLOCKED** — API timeouts; no production test accounts supplied |
| Doctor: login, view appointments, update appointment status, start/end video consultation | **BLOCKED** |
| Admin: login, manage doctors, manage appointments, moderate reviews, reply to contact messages, delete messages | **BLOCKED** |

No production data was touched, no results were fabricated, and no dedicated test accounts were created (the API is down and the owner has not supplied credentials).

### To execute once Render is healthy (dedicated, non-production accounts only)

1. `curl -si https://careos-ljoq.onrender.com/api/health` → `200`, `"status":"ok"`.
2. Patient: register a fresh `qa+<timestamp>@…` account → login → `/doctors` list loads → book a slot with a test doctor → see it in `/my-appointments` → cancel it → submit a review → update profile.
3. Doctor (test doctor account): login on the admin app's Doctor tab → appointments list → update status → join the video room → start and end the call → call history entry written.
4. Admin (owner-provided admin account): login → add/edit a test doctor → appointments list → review moderation → reply to a test contact message → delete it.
5. Live security probes: the 21st `POST /api/user/login` within 15 minutes from one IP → `429` with `Retry-After` (or temporarily lower `RATE_LIMIT_PATIENT_LOGIN_MAX` on Render for the probe); patient token on `GET /api/admin/dashboard` → `403`; `OPTIONS` with `Origin: https://evil.example` → `403`; `curl -sI /api/health` shows Helmet headers.
6. ZEGO two-browser video call under the deployed CSP (watch DevTools console for CSP violations).

## 6. Final test run — 2026-12-25

| Command | Result |
|---|---|
| `cd backend && npm ci` | ✅ installed, 0 vulnerabilities |
| `cd backend && npm test` | ✅ **92 tests, 30 suites, 92 pass, 0 fail** (~19 s). Includes `boot.test.js` (3 new real-process tests), `rateLimit.test.js` (8), `security.test.js` (13), `startup.test.js` (13) and all prior suites. |
| `cd frontend && npm run lint` | ✅ clean |
| `cd frontend && npm test` | ✅ 4 files, 14/14 tests |
| `cd frontend && npm run build` | ✅ built (existing large-chunk warning for the 5.18 MB ZEGO `VideoCallRoom` chunk only) |
| `cd admin && npm run lint` | ✅ clean |
| `cd admin && npm test` | ✅ 3 files, 11/11 tests |
| `cd admin && npm run build` | ✅ built (same ZEGO chunk warning) |
| Live Playwright smoke (Chromium 1248, deployed apps) | ✅ 56/56 views, 0 CSP violations, 0 page errors |
| `git status` before this commit | README.md + backend/tests/boot.test.js modified/added only |

Local live-smoke harness and screenshots are in `/tmp/careos-qa/` (temporary, not committed): `live-smoke.mjs`, `live-smoke-results.json`, `shots/patient-home-1280.png`, `shots/admin-login-1280.png`.

## 7. Deployment status

| Component | Status |
|---|---|
| Vercel patient app (`doctor-and-patient.vercel.app`) | ✅ Serving `9893231` with security headers + CSP; deep links and robots/sitemap `200` |
| Vercel admin app (`doctor-and-patient-admin.vercel.app`) | ✅ Serving `9893231` with security headers + CSP; `POST /api/admin/login` routing confirmed; admin may be slow via the local resolver, fast via `--resolve …:76.76.21.21` |
| Frontend → API wiring | ✅ Both deployed bundles inline `https://careos-ljoq.onrender.com`; no `localhost` fallback |
| Render API (`careos-ljoq.onrender.com`) | ❌ **Unreachable throughout** (timeouts locally, `503` externally). Code side hardened, but the service has not run the new commit in any verifiable way. |
| MongoDB Atlas connectivity | ⚠️ **NOT TESTED live** — proven only against in-memory MongoDB (including outage handling) |
| Cloudinary uploads | ⚠️ **NOT TESTED live** (needs API + test account) |
| ZEGO token signing | ✅ unit tests; ⚠️ live video **BLOCKED** |
| GitHub `main` | ✅ remote `9893231` at session start; this report + README + boot tests pushed as the next commit (fast-forward, no force push) |

## 8. Remaining owner actions (in order)

1. **Restore the Render service** using the checklist in §1. This is the only thing standing between the current code and a production-ready deployment; nothing in the application code can wake or repair the Render service from here.
2. **Confirm health:** `GET https://careos-ljoq.onrender.com/api/health` → `200` with `"status":"ok"` and `database.status: "up"`. If it returns `503`, read the Render Logs for `Could not connect to MongoDB at …` and fix `MONGODB_URI` / Atlas network access.
3. **Re-run the live workflows and live security probes** from §5 with dedicated test accounts; record results here.
4. **Verify the ZEGO video call end-to-end in two browsers** with the deployed CSP (and Cloudinary image upload with a test doctor/patient). If the ZEGO SDK emits a CSP violation for its telemetry script after an SDK upgrade, recompute the hash.
5. **Only if scaling beyond one instance:** move the rate-limit store to a shared store (e.g. `rate-limit-redis`).
6. **Optional:** prerender marketing routes for deep-link social previews (pre-existing SPA limitation), and confirm the `doctor-and-patient.vercel.app` DNS path from another network.

## Appendix — reproduce the checks

```bash
# Backend: full suite (includes rate limit, headers, RBAC, readiness, real boot)
cd backend && npm test

# Backend: just the production hardening tests
node --test tests/boot.test.js tests/rateLimit.test.js tests/security.test.js

# Frontends
cd frontend && npm run lint && npm test && npm run build
cd admin    && npm run lint && npm test && npm run build

# Live Vercel headers (patient works directly; admin may need --resolve on this network)
curl -sI https://doctor-and-patient.vercel.app/ | grep -iE 'content-security|x-frame|x-content|referrer|permissions|strict-transport'
curl -sI --resolve doctor-and-patient-admin.vercel.app:443:76.76.21.21 https://doctor-and-patient-admin.vercel.app/ | grep -iE 'content-security|x-frame|x-content|referrer|permissions|strict-transport'

# Live Render health (still failing until the owner restores the service)
curl -si -m 30 https://careos-ljoq.onrender.com/api/health

# Recompute the ZEGO inline-script CSP hash after an SDK upgrade (frontend/)
# Extract the string passed to `this.Xs.loadJs(e,t,i,A, …)` in
# node_modules/@zegocloud/zego-uikit-prebuilt/zego-uikit-prebuilt.js,
# sha256 it as UTF-8, base64-encode, and prefix with `'sha256-`.
```
