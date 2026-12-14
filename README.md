# Trimly ⚡ — URLs, but shorter

A full-stack URL shortener with custom slugs, QR codes, and click analytics — wrapped in an unapologetically loud **Maximalism / Dopamine** UI. Built with React + Vite, backed by Supabase, and designed so the backend can be swapped to AWS without touching the UI.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%C2%B7%20Postgres%20%C2%B7%20Storage-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Backend migration](https://img.shields.io/badge/migration-Supabase%20%E2%86%92%20AWS-FF9900?logo=amazonaws&logoColor=white)](#roadmap)

Made with 💗 by **Mershy**

---

## 📑 Table of Contents

- [What it is](#-what-it-is)
- [Features](#-features)
- [Tech stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting started](#-getting-started)
- [Supabase setup](#-supabase-setup)
- [Scripts](#-scripts)
- [Project structure](#-project-structure)
- [Design system](#-design-system)
- [Analytics & data model](#-analytics--data-model)
- [Offline fallback](#-offline-fallback)
- [Deployment](#-deployment)
- [Security notes](#-security-notes)
- [Troubleshooting](#-troubleshooting)
- [Roadmap](#-roadmap)
- [Project docs](#-project-docs)
- [Credits](#-credits)

---

## 🎯 What it is

Trimly turns long URLs into short, shareable links and gives owners a rich analytics dashboard for every click. It has two faces:

1. **The public redirect path** — anyone (no account required) hitting `/abc123k` is resolved and redirected to the original URL, with the click recorded best-effort so analytics never hold the visitor hostage.
2. **The owners' dashboard** — authenticated users create links, attach custom slugs, download QR codes, and explore click analytics across devices, locations, and time.

It ships as a pure client-side SPA: the browser talks to Supabase directly (Auth, Postgres, Storage), and all routing — including the short-link redirect — is handled by the React Router data router. SPA fallbacks for Netlify, Vercel, and Apache are included.

---

## ✨ Features

### Link management

- 🔗 **Shorten anything** — 7-character crypto-random codes from an unambiguous alphabet (no `0/O/1/l`), collision-checked before insert.
- 🏷️ **Custom slugs** — lowercase-normalized, regex-validated (3–30 chars, `[a-zA-Z0-9][a-zA-Z0-9-_]*`), and protected by a reserved-word list that can't shadow app routes.
- 📱 **QR codes** — generated per link with `react-qrcode-logo`, uploaded to the Supabase `qrs` bucket, and downloadable as PNG (with a data-URL fallback when storage isn't configured).
- 🧹 **Clean deletes** — removing a link also removes its click rows and best-effort cleans up the stored QR object.
- 🖼️ **Card ↔ table views** — the dashboard toggles between maximalist cards and a compact table (title, short URL, clicks, created date, actions).

### Dashboard controls

- 🔍 **Search** across title, custom slug, short code, and original URL.
- ↕️ **Sort** by newest, oldest, most clicks, or title A–Z.
- ☑️ **Bulk select** with copy-all, CSV export, and multi-delete (with confirmation).
- 📄 **Pagination** via "Load more" (6 at a time) and a **Recent** strip for the latest three links.
- 🔄 **Refresh** button plus skeleton loaders and graceful error states.

### Analytics

- 📊 **Global dashboard** — 7d / 30d / All range: KPI strip (In range, Peak day, Avg per day), clicks-over-time area chart, device pie, top-locations bar, hourly-spread bar, and a top-5 links leaderboard with progress bars. A 7-day sparkline sits on the "Total Clicks" stat card.
- 🔍 **Per-link stats** — KPI strip (Total, Today, Last 7d, Cities), the same four charts scoped to one link, and a recent-clicks table (last 20 rows).
- 🌍 **Geo + device capture** — city/country via `ipapi.co` (2s timeout, best-effort) and device type via `ua-parser-js`.

### Auth & resilience

- 🔐 **Email + password auth** with profile-picture upload; session synced across tabs using `onAuthStateChange`.
- 🛡️ **Offline / unconfigured fallback** — if Supabase tables or keys are missing, links and clicks transparently fall back to `localStorage`, and results are merged when the DB becomes available.
- 🌐 **Smart short domain** — uses `window.location.origin` by default so links work on localhost and previews; override with `VITE_SHORT_DOMAIN` for a custom domain.
- ♻️ **SPA routing** — `_redirects`, `vercel.json`, and `.htaccess` make `/:code` work on Netlify, Vercel, and Apache.
- 💥 **Branded error handling** — broken codes, unknown routes, and render crashes all get the same dopamine treatment.
- 🧹 **Hardened logic** — PostgREST filter escaping, RLS policies, unique DB indexes, QR best-effort writes, and blob-download fallbacks.

---

## 🛠 Tech Stack

| Layer | Tools |
|---|---|
| **Frontend** | React 18 · Vite 5 · Tailwind CSS v3 · JavaScript (no TypeScript) |
| **UI** | shadcn/ui primitives (hand-restyled) · Radix UI · lucide-react · sonner · react-spinners |
| **Charts** | Recharts (area / bar / pie / line) |
| **Backend** | Supabase — Auth · Postgres · Storage (`qrs`, `profile_pic`) |
| **Client libs** | `@supabase/supabase-js` · `react-qrcode-logo` · `ua-parser-js` · `yup` |
| **Routing** | react-router-dom v6 (data router, catch-all `/:id` redirect) |
| **Tooling** | ESLint · PostCSS · Autoprefixer · `tailwindcss-animate` |

> **Planned migration:** Supabase → AWS (Lambda + API Gateway + S3). All backend calls already live in `src/db/*`, so the swap stays confined to one folder.

---

## 🏗 Architecture

Trimly is a client-rendered SPA. There is no server of our own — the browser is the app and Supabase is the whole backend. That makes the `src/db/*` module boundary the single seam where a future fetch-based API client can replace the Supabase SDK.

```mermaid
flowchart LR
  subgraph Browser["Browser (React SPA)"]
    UI["UI components<br/>pages · components"]
    CTX["context.jsx<br/>auth state"]
    DB["src/db/*<br/>API boundary"]
    LF[("localStorage<br/>fallback mirror")]
  end
  subgraph Supabase
    AUTH["Auth"]
    PG[("Postgres<br/>urls · clicks")]
    ST["Storage<br/>qrs · profile_pic"]
  end

  UI --> DB
  CTX --> AUTH
  DB --> PG
  DB --> ST
  DB -. "tables/keys missing" .-> LF
```

### Routes

| Path | Access | Component | Purpose |
|---|---|---|---|
| `/` | public | `pages/landing.jsx` | Hero + shorten form + FAQ |
| `/auth` | public | `pages/auth.jsx` | Login / signup tabs |
| `/dashboard` | `RequireAuth` | `pages/dashboard.jsx` | Link list, controls, global analytics |
| `/link/:id` | `RequireAuth` | `pages/link.jsx` | Per-link detail + QR + stats |
| `/:id` | public | `pages/redirect-link.jsx` | Resolve code → record click → redirect |
| `*` | public | `pages/not-found.jsx` | Branded 404 |

### Redirect flow

1. `RedirectLink` calls `getLongUrl(id)` (`src/db/apiUrls.js`), which lowercases the code and resolves it against `short_url` or `custom_url` with a PostgREST `or` filter (values escaped).
2. On a hit, `storeClicks({ id, originalUrl })` (`src/db/apiClicks.js`) records device + geo, then `window.location.replace(originalUrl)`.
3. The redirect is decoupled from analytics: recording races a **2-second timeout**, so a slow/unreachable API never traps the visitor.
4. A miss renders the branded 404 instead of spinning forever.

### Backend boundary (`src/db/*`)

| Module | Responsibility |
|---|---|
| `supabase.js` | Creates the client from env vars; warns on missing/truncated keys. |
| `apiUrls.js` | Link CRUD, code generation, reserved-word + collision checks, QR upload/cleanup. |
| `apiClicks.js` | Click reads, geo + device capture, timeout-guarded redirect writes. |
| `apiAuth.js` | Login / signup / logout, profile-pic upload, connectivity check. |
| `localFallback.js` | localStorage mirror (`trimly_local_urls`, `trimly_local_clicks`) used when the DB is unavailable. |

**Rule:** UI components never import the Supabase client directly. `src/context.jsx` is the only sanctioned exception (it needs `onAuthStateChange`). This keeps the future AWS swap to a single folder.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+** (Vite 5 requirement)
- A Supabase project (free tier is fine) — optional, but required for cross-device persistence

### 1. Clone & install

```bash
git clone https://github.com/Mershyxrvs/Trimly-url-shortener.git
cd Trimly-url-shortener
npm install
```

### 2. Configure environment

Create `.env` in the project root (there's a `.env.example` to copy from):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_KEY=YOUR_ANON_OR_PUBLISHABLE_KEY

# Optional — only if you own a custom short domain.
# Defaults to window.location.origin so localhost/previews just work.
VITE_SHORT_DOMAIN=https://trimly.in
```

> Vite only exposes variables prefixed with `VITE_`, and env changes require **restarting the dev server**.

### 3. (Recommended) Set up the database

Open **Supabase Dashboard → SQL Editor** and run:

1. `supabase/schema.sql` — creates the `urls` + `clicks` tables and the `qrs` + `profile_pic` buckets. **Fresh projects only.**
2. `supabase/hardening.sql` — unique indexes, RLS policies, and storage rules. **Run regardless.** Idempotent, safe to re-run.

Then enable **Authentication → Providers → Email**, and disable **Confirm email** for friction-free local testing.

> Without running the SQL, the app still works via the localStorage fallback — you can shorten links and track clicks locally. The SQL is what enables cross-device persistence and real analytics.

### 4. Run it

```bash
npm run dev
```

The app runs at **http://localhost:5173**. Sign up, shorten, and share — short links use your current origin, so `localhost:5173/abc123k` resolves immediately. Set `VITE_SHORT_DOMAIN` once DNS points at your host.

---

## 🗄 Supabase setup

### Tables

```sql
urls (
  id uuid pk default gen_random_uuid(),
  created_at timestamptz default now(),
  title text not null,
  user_id uuid references auth.users(id) on delete cascade,
  original_url text not null,
  custom_url text,          -- unique when not null
  short_url text not null,  -- unique
  qr text                   -- public URL of the stored QR image
)

clicks (
  id uuid pk default gen_random_uuid(),
  created_at timestamptz default now(),
  url_id uuid references urls(id) on delete cascade,
  city text, country text, device text
)
```

### Storage buckets

| Bucket | Public | Used for |
|---|---|---|
| `qrs` | ✅ | Generated QR PNGs |
| `profile_pic` | ✅ | User avatars |

### Row Level Security

- `urls`: owners can select/insert/update/delete their own rows; **`anon` has read access** so the public redirect flow can resolve codes without logging in.
- `clicks`: **`anon` + `authenticated` may insert** (the redirect page is public); only the link owner can read its analytics.

> `hardening.sql` also includes a commented-out `security definer` RPC as a stricter alternative for the public read path. See [Security notes](#-security-notes).

---

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at `localhost:5173` (Vite) |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | ESLint over `.js`/`.jsx` (0 errors required; warnings tolerated) |

> There is **no test suite and no typecheck** — this is a plain-JS project. See [`PROCESS.md`](./PROCESS.md) for the manual QA checklist and [`PLAN.md`](./PLAN.md) for the testing/CI plan.

---

## 🗂 Project Structure

```
.
├── index.html                  # Vite entry, fonts, meta
├── vite.config.js              # React plugin + "@/" → src alias
├── jsconfig.json               # Editor-side "@/*" path mapping
├── tailwind.config.js          # Design tokens (max-* palette, shadows, animations)
├── postcss.config.js
├── components.json             # shadcn config (primitives are hand-restyled)
├── .eslintrc.cjs               # ESLint (prop-types off, react-refresh warn)
├── .env.example                # Env var template (never commit real keys)
├── vercel.json                 # Vercel SPA rewrite
├── .htaccess                   # Apache SPA rewrite (root)
│
├── public/
│   ├── _redirects              # Netlify SPA fallback
│   ├── .htaccess               # Apache SPA fallback (deploy output)
│   ├── logo.svg · favicon.svg · banner.svg
│   └── …                       # raster assets (logo, banners, qr)
│
├── supabase/
│   ├── schema.sql              # Fresh-project bootstrap (tables + buckets)
│   └── hardening.sql           # Unique indexes, RLS, storage rules
│
└── src/
    ├── main.jsx                # React root
    ├── App.jsx                 # createBrowserRouter + Toaster
    ├── context.jsx             # Auth provider (onAuthStateChange sync)
    ├── index.css               # Tokens, patterns, text-shadow utilities
    │
    ├── db/                     # ← the backend boundary (swap target)
    │   ├── supabase.js
    │   ├── apiUrls.js
    │   ├── apiClicks.js
    │   ├── apiAuth.js
    │   └── localFallback.js
    │
    ├── lib/utils.js            # cn() + getShortBase/getShortUrl/getShortHostLabel
    ├── hooks/use-fetch.js      # Fetch wrapper (loading/error/data + fn)
    │
    ├── layouts/app-layout.jsx  # Global pattern layers + header + footer
    ├── pages/                  # landing · auth · dashboard · link · redirect-link · not-found
    └── components/
        ├── ui/                 # shadcn primitives, restyled to the design system
        ├── create-link.jsx     # New-link dialog (validation + QR generation)
        ├── link-card.jsx       # Dashboard link row (accent rotation, copy, QR, delete)
        ├── dashboard-charts.jsx# Global analytics charts + top links
        ├── link-analytics.jsx  # Per-link charts + KPI strip + recent-clicks table
        ├── device-stats.jsx    # Standalone device pie
        ├── location-stats.jsx  # Standalone location line chart
        ├── empty-state.jsx     # Dashboard empty state
        ├── error.jsx · route-error.jsx
        ├── floating-shapes.jsx # Reusable decorative layer (aria-hidden)
        ├── header.jsx          # Nav + auth dropdown
        └── login.jsx · signup.jsx · require-auth.jsx
```

---

## 🎨 Design System

**Maximalism / Dopamine** — five rotating accents on a cosmic-dark base. Tokens are centralized; **never hardcode hex values**.

| Concern | Source of truth |
|---|---|
| Palette (`max-bg`, `max-muted`, `max-magenta`, `max-cyan`, `max-yellow`, `max-orange`, `max-purple`) | `tailwind.config.js` |
| Fonts (`font-heading` Outfit, `font-body` DM Sans, `font-display` Bangers) | `tailwind.config.js` + `index.html` |
| Shadows (`shadow-glow`, `shadow-multi`, `-lg`, `-sm`) | `tailwind.config.js` |
| Animations (`animate-float`, `animate-wiggle`, `animate-slide-up`, …) | `tailwind.config.js` |
| Patterns (`.pattern-dots`, `.pattern-stripes`, `.pattern-checker`, `.pattern-mesh`) | `src/index.css` |
| Text shadows (`.text-shadow-single/double/triple/mega`), `.text-gradient` | `src/index.css` |

Principles:

- **Borders must clash, shadows must stack, restraint is a bug.** Card accents rotate through five border treatments for controlled chaos.
- `src/components/ui/*` are shadcn primitives **hand-restyled** to this system — do not regenerate them via the shadcn CLI or replace them with stock copies.
- Keep the Button CVA variant API unchanged (`default | destructive | secondary | outline | ghost | link`). `destructive` is deliberately styled as the loud primary CTA and is used by main CTAs app-wide.
- Reuse `src/components/floating-shapes.jsx` (already `aria-hidden`) for decorative icons/emoji instead of ad-hoc positioned elements.
- A global `prefers-reduced-motion` guard in `src/index.css` disables animation for users who ask for it.

---

## 📊 Analytics & Data Model

**Global dashboard** (`dashboard-charts.jsx`)

- KPI strip: **In range**, **Peak day**, **Avg / day**.
- Four charts: clicks over time (area), devices (pie), top locations (horizontal bar), hourly spread (bar).
- **Top links in range** leaderboard (top 5) with progress bars.
- Range filter: **7d / 30d / All** (for "All", the timeline shows the last 14 distinct days).
- Empty state: "No click data yet" instead of broken axes.

**Per-link** (`link-analytics.jsx`)

- KPI strip: **Total**, **Today**, **Last 7d**, **Cities** (+ peak day line).
- The same four charts scoped to that link.
- **Recent clicks** table (last 20, newest first) with when / city·country / device.

**Click record shape:** `{ id, created_at, url_id, city, country, device }`.
Geo comes from `ipapi.co/json` (2s abort timeout); device from `ua-parser-js`. Both are strictly best-effort.

---

## 🛡 Offline Fallback

When Supabase tables or keys are missing/unreachable (`42P01`, `PGRST205`, invalid key, "Failed to fetch"), the app transparently switches to a localStorage mirror:

- Stored under `trimly_local_urls` and `trimly_local_clicks`.
- Row shapes mirror the Postgres schema, so the UI needs no changes.
- Reads merge both stores; writes go to whichever store is available.
- QR codes fall back to a data-URL string instead of a storage URL.

This means **shortening and click tracking work fully without any backend configured** — a key reason the app is easy to demo. `clearLocalData()` wipes the mirror.

---

## 🚀 Deployment

Build with `npm run build` → static output in `dist/`. Because short links live at `/:code`, the host must fall back to `index.html` for unknown paths. Trimly ships fallbacks for the common hosts:

| Host | File | Mechanism |
|---|---|---|
| **Docker + VPS** | `Dockerfile`, `docker-compose.yml`, `docker/` | Multi-stage image (Node build → slim nginx), Caddy front door with automatic HTTPS — see **[DEPLOYMENT.md](DEPLOYMENT.md)** |
| Netlify / Cloudflare Pages | `public/_redirects` | `/*  /index.html  200` |
| Vercel | `vercel.json` | rewrite all → `/index.html` |
| Apache | `.htaccess` + `public/.htaccess` | mod_rewrite to `index.html` |

CI/CD (GitHub Actions → GHCR) and the `main`/`new-features` branch model are documented in [DEPLOYMENT.md](DEPLOYMENT.md); the deployment spec is in [`docs/deployment-spec.md`](docs/deployment-spec.md).

Set `VITE_SHORT_DOMAIN` to your production domain to override `window.location.origin` in generated links.

---

## 🔐 Security Notes

- **Never commit real keys.** `.env` is gitignored; only `.env.example` is tracked. Use the Supabase **anon/publishable** key client-side — never the `service_role` key.
- **RLS is the real gate.** App-level checks (reserved words, collision detection) are UX; the unique indexes in `hardening.sql` are the race-proof backstop, and RLS enforces ownership.
- **Public redirect read.** The `anon` read policy on `urls` is required for logged-out redirects. RLS is row-level, so that policy exposes url columns to any anon API call. `hardening.sql` includes a commented-out `security definer` RPC (`get_long_url`) that limits exposure to just `id` + `original_url` — the recommended hardening path if you care about column privacy.
- **Input escaping.** PostgREST `or` filter values are escaped (`escapeOrValue`) to prevent filter injection via custom codes.

---

## 🧰 Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Blank page or `Missing VITE_SUPABASE_URL` warning | `.env` missing/incomplete — set both vars and **restart Vite**. |
| `VITE_SUPABASE_KEY looks truncated` | A publishable key (`sb_publishable_…`) was cut off while pasting; re-copy the full key from Dashboard → Project Settings → API Keys. |
| "Can't reach Supabase" banner on `/auth` | Project may be **paused** — unpause it in the Supabase Dashboard, then refresh. |
| Links disappear after refresh / no analytics | SQL not run — the app is using the localStorage fallback. Run `schema.sql` + `hardening.sql`. |
| `schema cache` / `could not find the table` errors | Tables/buckets not created (or PostgREST cache stale). Run the SQL and reload the schema cache. |
| QR codes missing | Storage bucket `qrs` not created or upload failed — links still work; QR is best-effort. |
| `/:code` 404s on deploy | Host isn't falling back to `index.html` — check the matching SPA fallback file for your host. |
| Copy button does nothing on plain HTTP | `navigator.clipboard` requires a secure context (HTTPS or localhost). |

---

## 🗺 Roadmap

**Shipped**

- [x] Custom slugs with reserved-word protection and 7-char crypto-random fallback
- [x] QR generation, storage upload, PNG download
- [x] Global + per-link analytics with 7d / 30d / All ranges
- [x] Dashboard search, sort, card/table views, bulk actions, CSV export, pagination
- [x] Offline localStorage fallback and store merging
- [x] Smart short domain + SPA fallbacks (Netlify / Vercel / Apache)
- [x] Supabase connection check + unreachable-project banner

**Next**

- [ ] Route-level code splitting (Recharts is roughly half the bundle)
- [ ] Edit links (title, original URL, custom slug, expiry)
- [ ] Tests (Vitest + Playwright) and CI
- [ ] Postgres migrations folder + `supabase db` workflow (replace hand-run SQL)

**Later**

- [ ] Password-protected and expiring links
- [ ] Custom-domain management per user
- [ ] Rate limiting / abuse protection on the public create + redirect paths
- [ ] Backend migration: **Supabase → AWS** (Lambda + API Gateway + S3) — the `src/db/*` boundary is built to make this localized

See [`PLAN.md`](./PLAN.md) for the detailed, phased roadmap.

---

## 📘 Project Docs

| File | What's inside |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | Orientation for coding agents: commands, architecture rules, gotchas |
| [`PROCESS.md`](./PROCESS.md) | Engineering workflow: dev loop, conventions, QA checklist, release process |
| [`PLAN.md`](./PLAN.md) | Roadmap and delivery plan, including the Supabase → AWS migration |
| [`supabase/schema.sql`](./supabase/schema.sql) · [`supabase/hardening.sql`](./supabase/hardening.sql) | Hand-run database setup |

---

## 🙇 Credits

Built from the RoadsideCoder URL-shortener tutorial, then redesigned and hardened into its own thing.

Made with 💗 by **Mershy**.

_License: not yet specified — add a `LICENSE` file before distributing._
