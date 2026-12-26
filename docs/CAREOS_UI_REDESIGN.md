# CareOS UI Redesign — "Clinical Calm"

**Date:** 2026-12-26
**Scope:** Complete visual and interaction redesign of the Patient web app (`frontend/`) and the Admin & Doctor workspace (`admin/`). The Express API (`backend/`) was **not modified**; all routes, authentication, permissions, API contracts and environment configuration are unchanged.

---

## 1. Summary

CareOS now uses one coherent design language across all three interfaces — patient, doctor and admin — built on a shared set of semantic design tokens, a light/dark theme, an editorial type pairing and a rebuilt component library.

The previous UI used two different raster logo files, ad-hoc indigo/tailwind defaults, mixed card styles and hand-rolled tables that only worked comfortably on desktop. The redesign replaces those with:

- A warm **porcelain canvas**, **evergreen** primary and **coral** accent ("Clinical Calm").
- An **editorial serif display** face paired with a quiet system sans — no external font requests, so the Vercel CSP is untouched.
- A **hand-drawn inline-SVG brand lockup** (pulse tile + coral vital dot + serif wordmark) that renders crisply in both themes. The old `logo.png` / `admin_logo.png` assets are still exported from `assets.js` but no longer rendered.
- A **CSS-variable-backed semantic token system** (`bg-canvas`, `text-ink`, `bg-surface`, `border-line`, `text-primary`, `bg-danger-soft`, …) with a `.dark` class strategy.
- **Persistent light/dark themes** with a one-tap toggle in every patient and staff header, OS-preference following and `theme-color` meta updates.
- A responsive **mobile-first shell** for the staff workspace (sticky glass header, icon-rail sidebar on mobile, full labelled sidebar from `md` up).
- Rebuilt **dashboards, tables, forms, doctor cards, appointment lists, inbox, reviews, profile pages, legal pages and 404**, each with loading, empty, error and success states.
- **Accessible, SEO-ready markup**: one visible `h1` per page, landmarks, skip link, labelled controls, `aria-current`, `aria-pressed`, `role="switch"`, focus-visible rings, `prefers-reduced-motion` support.

No fake data, statistics, features or dead buttons were introduced. Every number, chart and list on the new screens comes from the existing API responses or from the existing static site content.

---

## 2. Reference Review

The direction was chosen after reviewing real product references rather than generative dashboard templates:

| Reference | What was borrowed |
|---|---|
| **Mobbin — telemedicine & health app flows** | Calm booking flows, clear doctor identity cards, status-first appointment rows, restrained use of colour for health states. |
| **One Medical — brand guidelines** | Warm neutral canvas, editorial serif display paired with a clean sans, confident whitespace, human tone in copy. |
| **Linear — design system** | Dense but legible dashboards, muted semantic state colours, compact side navigation, subtle depth (hairline borders + soft shadows) instead of heavy cards. |
| **Apple Health / Stripe / Airbnb patterns (brief references)** | Health "vital" signal as a brand motif, readable number hierarchy, tabular numeric alignment, approachable rounded controls. |

The goal was a distinctive healthcare identity — **not** a generic indigo SaaS dashboard and not merely a new colour palette on the old markup.

---

## 3. Design Direction: "Clinical Calm"

| Attribute | Choice |
|---|---|
| Mood | Calm, clinical, warm, trustworthy, editorial |
| Canvas | Warm porcelain in light mode; deep evergreen-black in dark mode |
| Primary | Evergreen (teal-leaning) for actions, links and focus |
| Accent | Coral "vital" dot / eyebrow rule / small highlights only |
| Display type | System serif stack (`ui-serif`, New York, Iowan Old Style, Palatino, Georgia) for `h1`/`h2`, stats and the wordmark |
| Body type | Inter first, then platform sans fallbacks; `font-display` and `font-sans` are both local — **no external font origins** |
| Shape | Soft 3xl cards, pill buttons/chips, rounded-2xl inputs |
| Depth | Hairline borders + low-spread shadows; lifted shadow only on hero/float elements |
| Motion | Short 200–300 ms transitions; opacity/translate entrance (`animate-rise`); respects `prefers-reduced-motion` |

### 3.1 Colour tokens

Tokens are declared as RGB channel triplets in `frontend/src/index.css` and `admin/src/index.css` and mapped to Tailwind utilities in each app's `tailwind.config.js` (`rgb(var(--token) / <alpha-value>)`), so opacity modifiers such as `bg-primary/10` work in both themes.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--canvas` | `246 244 238` | `8 16 15` | Page background |
| `--surface` | `255 255 255` | `15 25 23` | Cards, inputs, header |
| `--surface-2` | `240 238 231` | `21 34 31` | Muted panels, skeletons, hover |
| `--ink` | `14 27 25` | `236 243 240` | Primary text |
| `--muted` | `80 97 93` | `154 172 167` | Secondary text |
| `--line` / `--line-strong` | `224 220 209` / `203 197 183` | `31 46 42` / `48 67 62` | Borders, dividers |
| `--primary` | `12 95 87` | `64 190 170` | Primary actions, links, active nav |
| `--primary-50…900` | Evergreen ramp | Tuned dark ramp | Tints, active surfaces, charts |
| `--on-primary` | `255 255 255` | `4 20 17` | Text on primary fills |
| `--accent` | `219 84 62` | `240 122 100` | Coral vital accent (sparingly) |
| `--success` / `--danger` / `--warn` / `--info` | Semantic + `-soft` + `-line` variants | Tuned for dark AA contrast | Badges, alerts, status, charts |
| `--footer` family | Deep evergreen | Deeper evergreen | Footer and admin sidebar in both themes |

Shadows (`--shadow-card`, `--shadow-lift`) and hero glows are also theme-aware variables.

### 3.2 Typography

- **Display:** `.font-display` → local serif stack. Used for `h1`s, section `h2`s, `.stat-value`, the brand wordmark and pull quotes.
- **Body/UI:** `.font-sans` → Inter → system UI stack. `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs.
- **Numerals:** `tabular-nums` on fees, counts, durations and chart axes.
- **Eyebrow:** `.eyebrow` — small uppercase tracked label with a coral rule, used to open sections and page headers.

### 3.3 Shared component classes

Declared in `@layer components` in both apps:

- Layout: `.container-page`, `.card`, `.card-muted`, `.divider`, `.surface-grid`, `.glass-nav`, `.footer-surface` + `.footer-*`, `.sidebar-surface`, `.side-link`, `.side-link-active`, `.side-label`
- Controls: `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.btn-sm`, `.btn-lg`, `.btn-icon`, `.chip`, `.chip-active`, `.link`
- Forms: `.label`, `.input`, `.input-error`, `.form-input` (admin)
- Feedback: `.badge` + `.badge-primary|success|danger|warn|info|neutral`, `.alert` + `.alert-success|danger|info|warn`, `.skeleton` (shimmer), themed `.Toastify__*`
- Data display: `.stat-value`, `.icon-tile`
- Video: `.video-stage` (near-black stage behind ZEGO UIKit in both themes)

### 3.4 Theme system (CSP-safe)

The Vercel CSP forbids inline scripts, so theming **never** uses a `<script>` in `index.html`.

- **`utils/theme.js`** (both apps): pure helpers — `THEME_STORAGE_KEY = "careos-theme"`, `THEME_COLORS` (`light: #f6f4ee`, `dark: #08100f`), `getStoredTheme`, `getSystemTheme`, `resolveInitialTheme`, `applyTheme` (sets `.dark` on `<html>`, `data-theme`, `color-scheme`, `theme-color` meta), `initTheme`.
- **`context/ThemeContext.js`**: React context + `useTheme` hook (kept in a `.js` file so the `.jsx` provider file only exports components and satisfies `react-refresh/only-export-components`).
- **`context/ThemeContext.jsx`**: `ThemeProvider` — resolves the initial theme, applies it, follows OS `matchMedia` changes only while the user has no stored preference, persists explicit toggles, and is defensive in jsdom / private-mode storage failures.
- **`main.jsx`**: calls `initTheme()` before `createRoot` and wraps the app in `ThemeProvider`, so there is no light-theme flash and no CSP exception.
- **`components/ThemeToggle.jsx`** (patient) / **`ThemeToggle.jsx`** (admin): accessible `aria-label` (`Switch to dark theme` / `Switch to light theme`) and `title`, with the icon showing the theme it will switch to.

---

## 4. Component Inventory

### 4.1 Patient app (`frontend/`)

| File | Purpose |
|---|---|
| `src/components/ui/Brand.jsx` | Inline-SVG pulse tile + coral dot + serif "CareOS" wordmark; supports `inverted` / `compact`, links to `/`. |
| `src/components/ui/DoctorCard.jsx` | Shared doctor card (portrait, name, speciality, fee/experience, availability) used by Home and Doctors. |
| `src/components/ui/StatusBadge.jsx` | Appointment status pill (Upcoming / Completed / Cancelled). |
| `src/components/ui/ThemeToggle.jsx` | Light/dark switch. |
| `src/utils/display.js` | `getInitials`, `formatCallDuration`, `formatAddress` — pure, unit-tested. |
| `src/components/LegalLayout.jsx` | Shared shell for Privacy Policy and Terms: sticky "On this page" nav, section headings, contact footer. |
| `src/components/Navbar.jsx` | Glass sticky header: Brand, primary nav (`aria-label="Primary"`), theme toggle, auth actions / avatar menu, accessible mobile drawer (`aria-label="Mobile"`). |
| `src/components/Footer.jsx` | Deep evergreen footer with three labelled link groups (`aria-labelledby`), brand blurb and legal links. |
| `src/components/ErrorBoundary.jsx` | Friendly recovery screen (reload / go home) instead of a blank page on render errors. |
| `src/components/VideoCallRoom.jsx` | **Logic unchanged**; dark stage and calling layout restyled. |
| `src/components/Header.jsx` | Redesigned hero (editorial headline, real booking CTA, trust cues) still calling `usePageMeta` for `/`. |
| `src/components/SpecialityMenu.jsx` | Icon-led, 1/2/3-column speciality directory (no illustrations) with clinical Lu icons, descriptions, area count, active state from `/doctors/:speciality` and 44px+ touch targets. |
| `src/components/TopDoctors.jsx`, `RelatedDoctor.jsx` | Doctor showcases using `DoctorCard`. |
| `src/components/Banner.jsx` | Booking CTA banner with real link to `/doctors`. |
| `src/components/ReviewSection.jsx` | Doctor reviews: rating summary, accessible radio star input (`Rate N stars`), submit / update / edit / delete flows, empty and loading states. |

**Pages:** `Home`, `Doctors`, `Appointment`, `Login`, `MyAppointments`, `MyProfile`, `MyMessages`, `Contact`, `About`, `Careers`, `PrivacyPolicy`, `Terms`, `NotFound` — all rewritten in the new system with the same routes and data flows.

### 4.2 Admin & Doctor workspace (`admin/`)

No new npm dependencies were added. Icons are a self-contained inline-SVG map (`src/components/Icon.jsx`) with 50+ named stroke icons, because `react-icons` is not a dependency of this app (and adding one would require a lockfile change).

| File | Purpose |
|---|---|
| `src/components/Icon.jsx` | Inline stroke icon set (`name` prop) mirroring the lucide-style icons used in the patient app. |
| `src/components/Brand.jsx` | Same lockup as the patient app; `inverted` variant for the dark sidebar; `anchor` prop for rendering outside a Router (sign-in tests). |
| `src/components/ThemeToggle.jsx` | Light/dark switch. |
| `src/components/Avatar.jsx` | Photo or initials via `getInitials`. |
| `src/components/StatusBadge.jsx` | Upcoming / Completed / Cancelled appointment pill. |
| `src/utils/display.js` | `getInitials(name, fallback)`, `formatAddress`, `formatCallDuration`. |
| `src/components/Navbar.jsx` | Sticky `.glass-nav` header: Brand, "Admin panel"/"Doctor portal" label, theme toggle, role badge, "Patient site ↗" (hidden below `md`), Sign out. |
| `src/components/Sidebar.jsx` | `sticky top-16` sidebar: `Admin navigation` (Dashboard, Appointments, Doctors, Add doctor, Messages, Reviews) / `Doctor navigation` (Dashboard, Appointments, Profile). Full labelled rail from `md`; icon rail with `sr-only` labels + `title` on mobile. |
| `src/App.jsx` | Shell: Navbar + sidebar/main flex layout, route fallback (skeleton), `min-w-0` main to prevent grid blow-outs. All admin/doctor routes and redirects preserved. |
| `src/components/VideoCallRoom.jsx` | Exact copy of the patient app's redesigned component (same logic); admin CSS adds `.video-stage`. |
| `src/pages/Login.jsx` | Split-screen staff sign-in: brand story panel (desktop) + form card, Admin/Doctor `role="tablist"` (`aria-label="Sign-in role"`), labelled email/password, show/hide password, per-role endpoints and toasts unchanged. |

**Admin pages**

| Page | Highlights |
|---|---|
| `Admin/Dashboard.jsx` | 4 KPI cards (doctors, patients, appointments, revenue/upcoming), theme-aware Recharts: revenue `AreaChart` with gradient, appointment status `PieChart` donut with legend + empty state, monthly bookings `BarChart`; latest appointments list; skeleton; `figure`/`figcaption` chart semantics. |
| `Admin/AllApointments.jsx` | Page header with live count badge (`N of M`), search + status filter chips with counts, responsive appointment cards/table, status badges, complete/cancel actions preserved. Local loading flag + skeleton; `h1` always rendered. |
| `Admin/AddDoctor.jsx` | Three `FormSection`s (Account, Professional details, Clinic and about), sticky photo aside with drop-zone-style picker + preview, inline validation + exact toasts, reset form, success clears fields and stays on page. |
| `Admin/DoctorsList.jsx` | Doctor cards with portrait/avatar, speciality, fee/experience, `role="switch"` availability toggle (`aria-label`), explicit Available/Unavailable text, empty state, local loading skeleton. |
| `Admin/Messages.jsx` | Inbox with stats (`N total · M unanswered`), filter chips, thread cards, reply composer, delete confirmation, toasts unchanged. |
| `Admin/Reviews.jsx` | 4 stat cards, filter chips with counts, star summary, blockquote review cards with patient avatar, Visible/Hidden badge, hide/restore/delete (confirm + "Delete permanently"), empty and loading states. |

**Doctor pages**

| Page | Highlights |
|---|---|
| `Doctor/DoctorDashboard.jsx` | 4 KPI cards incl. Upcoming, Latest bookings from real `latestAppointments` (patient snapshot embedded), two quick-link cards, skeleton. |
| `Doctor/DoctorAppointments.jsx` | Search (also patient email) + filter chips with counts, status badge, canonical slot time, `₹{amount}` fee chip, Start video call (`Starting…` busy state) / Mark completed / Cancel (confirm) / Call history accordion, loading/empty states. |
| `Doctor/DoctorProfile.jsx` | Portrait card (`aspect-[4/5]`) with "New photo" badge, licence card, Professional info + Practice details sections, conditional `<label>` only in edit mode, view mode shows `₹700` and licence number as single text nodes, validation toasts and switch semantics preserved. |

---

## 5. What Changed vs. Before

| Area | Before | After |
|---|---|---|
| Brand | Raster `logo.png` / `admin_logo.png` | Inline-SVG pulse tile + coral dot + serif wordmark in both apps |
| Colour | Tailwind indigo defaults, hard-coded hexes in charts | Semantic CSS-variable tokens (canvas/surface/ink/line/primary/accent/status) shared by both apps |
| Themes | Light only | Light + dark with persistence, OS following, CSP-safe init, themed charts, toasts, scrollbars and meta theme-color |
| Typography | System sans only, inconsistent sizes | Serif display + sans body, documented scale, balanced headings, tabular numerals |
| Patient navbar/footer | Old links, raster logo, no active state | Glass sticky navbar with active `aria-current`, accessible mobile drawer, theme toggle, avatar menu; deep evergreen footer with labelled navs |
| Home | Static hero image + generic sections | Editorial hero, speciality grid with descriptions, doctor cards, booking banner, real data only |
| Doctors & booking | Plain list/cards, desktop-leaning | Filterable doctor cards, `DoctorCard`, clear slot picker, sticky booking summary, mobile-first layout |
| Patient account | Bare lists/forms | Appointment cards with status badges, profile with avatar upload, messages inbox with replies, reviews with star input and edit flow |
| Admin shell | Top bar only, hidden navigation on small screens | Sticky glass header + responsive sidebar (icon rail → full rail), role-aware links |
| Admin dashboard | Three unstyled charts | KPI cards + theme-aware area/donut/bar charts with gradients, legends, empty states and skeleton |
| Admin lists | Table rows with manual alerts/toasts | Cards/rows with status badges, filter chips, counts, skeletons, empty states, confirmation prompts with unchanged wording, toasts |
| Add doctor | Long single form | Three grouped sections with sticky photo preview, validation and reset |
| Doctor workspace | Basic cards | KPI dashboard, searchable/filterable appointments, call history accordion, portrait profile page |
| Legal pages | Long unstructured text | `LegalLayout` with on-page navigation; all sections and wording preserved |
| Failure states | Blank screen on render error | `ErrorBoundary` recovery card; skeleton loaders; explicit empty states |
| Icons | Mixed / missing in admin | Consistent stroke icon set in both apps (patient `react-icons/lu`, admin inline `Icon`) |

No features were removed. Every button, form and link maps to an existing API call or route.

---

## 6. Accessibility & Performance Notes

- **Landmarks & headings:** one visible `h1` per page (verified programmatically across all 18 audited routes); `header`, `main`, `nav`, `footer`; skip link in the patient app; `aria-label` on primary, mobile, admin and doctor navigation.
- **Controls:** icon-only buttons have `aria-label` + `title`; availability switch uses `role="switch"` + `aria-checked`; filter chips expose `aria-pressed`; current nav links use `aria-current="page"`.
- **Forms:** every input has a `<label htmlFor>`; error/success feedback via toasts and inline messages; password visibility toggle with dynamic label; `autocomplete` hints retained.
- **Focus & motion:** global `:focus-visible` outline in primary; `prefers-reduced-motion` collapses animations and smooth scrolling; touch targets are ≥40–44 px on mobile.
- **Charts:** wrapped in `figure` → `figcaption` plus an accessible container (`role="img"`, `aria-label`) and text summaries/legends; colours switch with the theme via `CHART_THEMES` (concrete hex values required by Recharts SVG props).
- **Images:** meaningful doctor photos have descriptive `alt`; decorative icons/graphics use `alt=""` / `aria-hidden`. The automated audit found 0 images without `alt`, 0 unnamed buttons/links, 0 unlabelled visible fields and 0 duplicate IDs across the 18 pages.
- **Performance:** no new runtime dependencies; no external font/script/image origins added (audit recorded only the API origin and Cloudinary for images); route-level `lazy()` code splitting preserved in the patient app; admin pages stay lazily loaded; heavy ZEGO SDK and charts are isolated in their existing chunks; pure helpers moved to `utils/display.js` are tree-shakeable and unit-tested.

---

## 7. Verification Evidence (local, 2026-12-26)

All checks below were run against the current working tree (redesign changes on top of `f60f23c`), with the local QA harness: the real Express API with in-memory MongoDB and a Cloudinary-compatible upload stub on `localhost:4100`, built apps previewed on `localhost:5173` (patient) and `localhost:5174` (admin). **None of this verifies the live Render API or production services.**

### 7.1 Lint, unit tests, production builds

| App | Lint | Unit tests | Production build |
|---|---|---|---|
| `frontend/` | `npm run lint` → 0 problems | `npm test` → **37 passed** (10 files; was 27/8) | `npm run build` → success |
| `admin/` | `npm run lint` → 0 problems | `npm test` → **20 passed** (6 files; was 13/5) | `npm run build` → success |
| `backend/` | — | untouched; baseline **112 passed** (32 suites) | — |

New tests: `frontend/src/test/theme.test.js`, `frontend/src/test/display.test.js`, `admin/src/test/theme.test.js` (theme persistence/resolution/apply helpers, initials, address formatting, call duration). No existing test or assertion was modified or removed.

### 7.2 End-to-end (Playwright, local harness)

`/tmp/careos-qa/qa-e2e.mjs` (not committed — local QA script):

```
workflows:        24 / 24 passed
checks:          271 / 271 passed
viewport checks:  90 / 90 passed   (375, 390, 768, 1024, 1280, 1440 px)
console errors:    2 total — 1 ZEGO sandbox + 1 expected admin wrong-password 401; 0 unexpected
screenshots:      28 (local review)
```

The E2E suite drives the real flows end to end through the redesigned UI: admin sign-in (wrong password rejected first), add doctor with photo upload + validation toasts, toggle availability, patient register/sign out/sign in, browse/filter doctors, doctor details, booking, cancel + rebook, profile update with photo, contact messages, doctor sign-in, dashboard, video-token request and completion, doctor profile update, patient review, admin dashboard, appointment filters, review hide/restore, review delete, message reply/delete, and the responsive checks. All original selectors/roles/texts were preserved, so the redesign did not require weakening any assertion.

### 7.3 Redesign design audit

`/tmp/careos-qa/qa-design-audit.mjs` (not committed) visited 18 routes across 6 widths in light mode and 2 widths in dark mode:

| Route group | Routes |
|---|---|
| Patient public | `/`, `/doctors`, `/about`, `/contact`, `/login` |
| Patient signed-in | `/my-appointments`, `/my-profile`, `/my-messages`, `/contact` |
| Admin | `/admin-dashboard`, `/all-appointments`, `/add-doctor`, `/doctor-list`, `/messages`, `/reviews` |
| Doctor | `/doctor-dashboard`, `/doctor-appointments`, `/doctor-profile` |

```
audits run:       144  (108 light across 375–1440 px + 36 dark at 375/1440 px)
audits failed:      0
  - horizontal overflow > 1 px:        none (max 0 px)
  - visible h1 missing/mismatched:     none
  - <header> missing:                  none (patient public pages, admin, doctor)
  - images without alt:                none
  - unnamed buttons/links:             none
  - unlabeled visible form fields:     none
  - duplicate element IDs:             none
  - pages missing <title>/description: none
  - external origins requested:        API + res.cloudinary.com only
  - theme toggle missing/broken:       none; dark class, data-theme, color-scheme,
                                       localStorage careos-theme and theme-color
                                       all update and persist
console errors:     0
page errors:        0
screenshots:       81 PNGs (light 375/768/1440, dark 375/1440) in
                   /tmp/careos-qa/shots-redesign/ (local evidence, not committed)
```

The audit toggles dark mode through the real UI button and confirms that the body background leaves the light canvas colour, that the toggle label flips to "Switch to light theme", and that selection survives navigation.

`qa-design-audit.mjs` also verified `color-scheme` and `data-theme` on both themes, that every page renders real content (not empty shells), and that the only cross-origin requests are the configured API and Cloudinary (the QA stubs).

### 7.4 CSP and configuration

- `frontend/vercel.json`, `admin/vercel.json`, `frontend/index.html`, `admin/index.html` are **unchanged** (no diff).
- No inline theme bootstrap script was added; theme initialisation runs in `main.jsx` via `initTheme()` before React renders.
- No new font/script/image/connect origins are required; fonts are local system stacks and icons are inline SVG / bundled `react-icons/lu` (patient only).
- No `.env` files were created or committed; no secrets or QA credentials exist in the diff (automated scan returned no matches).

### 7.5 Screenshot review

Screenshots were visually reviewed during implementation at desktop (1440), tablet (768) and mobile (375) in light mode, plus dark mode at 1440 and 375: patient home/doctors/login/appointments/profile/messages, admin dashboard/appointments/add-doctor/doctor-list/messages/reviews, doctor dashboard/appointments/profile, plus E2E flow shots (add-doctor success, appointment booked, profile updated, review submitted, completed appointment, video room). No layout breakage, clipped text or contrast problems were found in the reviewed set; the one overflow issue discovered during review (the 2-column speciality grid on 375 px) was fixed in `SpecialityMenu.jsx` and re-verified to 0 px.

---

## 8. Limitations & Unverified Items

- **Render API is unreachable** (`https://careos-ljoq.onrender.com`). All verification above ran against a local harness (real backend code + in-memory MongoDB + upload stub + ZEGO sandbox credentials). The redesign does not change any code that talks to production.
- **Live production workflows remain unverified:** real Cloudinary uploads, real two-browser ZEGO video, live sign-in/booking on the deployed Vercel apps, and live security probes cannot be exercised until Render is restored. No production settings, environment variables, infrastructure or data were changed.
- **ZEGO video UI:** the redesigned `VideoCallRoom.jsx` wrapper was exercised through the local token/complete flow and screenshotted in its sandbox error state, but a real two-party video session was not verified in this round.
- **Visual QA is screenshot/manual + automated DOM audit**, not pixel-diff regression or screen-reader testing with real assistive technology.
- **QA scripts and screenshots live outside the repo** (`/tmp/careos-qa/`) and are intentionally not committed, consistent with prior audit rounds.
- **Charts** are theme-aware via Recharts SVG props (`CHART_THEMES`), but chart animation and rendering under real data volumes were only exercised with QA data.

---

## 9. Files Changed (summary)

- **Patient app:** `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/src/main.jsx`, `frontend/src/App.jsx`; `context/ThemeContext.{js,jsx}`, `utils/{theme,display}.js`; `components/{Navbar,Footer,ErrorBoundary,Header,SpecialityMenu,TopDoctors,Banner,ReviewSection,RelatedDoctor,VideoCallRoom,LegalLayout}.jsx`; `components/ui/{Brand,DoctorCard,StatusBadge,ThemeToggle}.jsx`; `pages/{Home,Doctors,Appointment,Login,MyAppointments,MyProfile,MyMessages,Contact,About,Careers,PrivacyPolicy,Terms,NotFound}.jsx`; tests `src/test/{theme,display}.test.js`.
- **Admin & doctor workspace:** `admin/tailwind.config.js`, `admin/src/index.css`, `admin/src/main.jsx`, `admin/src/App.jsx`; `context/ThemeContext.{js,jsx}`, `utils/{theme,display}.js`; `components/{Icon,Brand,ThemeToggle,Avatar,StatusBadge,Navbar,Sidebar,VideoCallRoom}.jsx`; `pages/Login.jsx`; `pages/Admin/{Dashboard,AllApointments,AddDoctor,DoctorsList,Messages,Reviews}.jsx`; `pages/Doctor/{DoctorDashboard,DoctorAppointments,DoctorProfile}.jsx`; test `src/test/theme.test.js`.
- **Docs:** this file and `README.md` (test counts, design note, documentation index).
- **Unchanged:** `backend/`, all routes and redirects, auth/permissions, API helpers, `vercel.json` CSP in both apps, `index.html` files, existing tests. (Unused legacy asset exports were pruned in the follow-up cleanup — see §11.)

---

## 10. Owner Actions / Next Steps

1. Restore the Render API service and confirm `GET https://careos-ljoq.onrender.com/api/health` returns `200` with `"database":"up"` (see `docs/CAREOS_DEPLOYMENT_GUIDE.md`).
2. After Vercel deploys the redesign commit, re-run live smoke checks (patient sign-in/booking, admin add-doctor toggle, doctor profile) and a two-browser ZEGO video call.
3. Verify the deployed CSP headers still match `vercel.json` and check the browser console for CSP violations on both Vercel apps.
4. Optionally run a screen-reader pass and real-device check (iOS Safari / Android Chrome) on the key patient booking flow.

---

## 11. Follow-up Cleanup & Declutter Pass (2026-12-26)

A second pass removed dead files/exports and trimmed redundant UI so the product reads more clearly. Every feature, route, API call, auth rule and existing test was kept.

### 11.1 Removed from the repository

| Item | Why it was safe to remove |
|---|---|
| `admin/src/assets/` (15 files: asset map + 14 legacy icons/logos) | Not imported anywhere in `admin/src` (including tests). The admin UI uses inline-SVG `Brand`, `Icon` and `Avatar` components. |
| 8 unused patient asset files: `logo.png`, `group_profiles.webp`, `profile_pic.webp`, `arrow_icon.svg`, `menu_icon.svg`, `cross_icon.png`, `dropdown_icon.svg`, `verified_icon.svg` | Never referenced by the UI after the redesign (brand/logo/menu/verified marks are inline SVG). Their imports/exports were dropped from `frontend/src/assets/assets.js`, which now exports only the four images the UI renders (`appointment_img`, `header_img`, `contact_image`, `about_image`) plus `specialityData`, `specialities` and `formatSlotDate`. |
| 11 unused icon paths in `admin/src/components/Icon.jsx` | No reference in `admin/src` (including dynamically supplied names). |
| `formatCallDuration` in `admin/src/utils/display.js` | Unused in the admin/doctor workspace and untested; the tested patient copy in `frontend/src/utils/display.js` is unchanged. |

Docs were reviewed and intentionally kept: they are the verification/audit records linked from the README. `assets/preview.jpg` remains because the README embeds it.

### 11.2 UI simplified

- **Patient navbar:** added `whitespace-nowrap` to nav links and moved the desktop-nav breakpoint from `md` to `lg`, so 768–1023 px tablets use the mobile drawer instead of squeezing "Find doctors" onto two lines (fixed the wrap measured at 768–800 px). At 1024 px and above all four links stay on one line with zero overflow.
- **Footer:** removed the redundant "Care, simplified." pill and the second tagline line; removed a duplicate "Patient reviews" link that pointed at the same page as "Doctor appointments".
- **Contact page:** removed the photo overlay caption, the three-card info stack and the careers promo card; replaced them with one compact "Before you write" card (reply time, message history, emergency note). The form is unchanged.
- **Admin dashboard:** removed the "Overview" eyebrow, subtitle, "Last 6 months" badge and the "Quick actions" panel (it repeated the sidebar links); the bookings chart now spans the full content width.
- **Admin sidebar:** removed the decorative "Admin workspace" / "Doctor workspace" promo card at the bottom of the rail.
- **Doctor dashboard:** removed the "Overview" eyebrow, subtitle and the two bottom CTA cards ("Start a consultation", "Keep your profile fresh"), which duplicated the sidebar and header button.
- **Add doctor:** removed the three-item checklist under the photo uploader; the same guidance is already in the page intro, placeholders and form footer.

### 11.3 Re-verification (local harness, post-cleanup)

| Check | Result |
|---|---|
| `frontend` lint / unit tests / build | 0 problems / **37 passed** (10 files) / success |
| `admin` lint / unit tests / build | 0 problems / **20 passed** (6 files) / success |
| Local E2E (`qa-e2e.mjs`) | **24/24 workflows, 271/271 checks, 90/90 viewport checks**; 2 console errors (1 ZEGO sandbox, 1 expected admin wrong-password 401), 0 unexpected |
| Design audit (`qa-design-audit.mjs`) | **144/144** audits, 0 failures, 0 console/page errors |
| Tablet navbar probe | 768/800/840/900/960 → drawer, no wrap, 0 overflow; 1024/1180/1280/1440 → all links 33 px high, 0 overflow |

Screenshots were reviewed for the changed pages (admin & doctor dashboards, contact, add-doctor, home/footer) at desktop and mobile plus dark mode. The Render API remains unreachable, so live production workflows are still unverified (see §8).
