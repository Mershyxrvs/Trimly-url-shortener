

<div align="center">

# ✂️ Trimly

**A loud, unapologetically maximalist URL shortener with QR codes & click analytics.**

Built with **React 18 · Vite · Tailwind CSS · Supabase** — wrapped in a dopamine-soaked design system.

[![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)

</div>

---

![url shortener 4](https://github.com/piyush-eon/url-shortener/assets/51760520/dc91a72a-6a96-4cbe-a58c-15c6986d3740)

## ✨ Features

- 🔗 **Instant short links** — paste any URL, get a tidy `trimly.in/<code>` back
- 🎯 **Custom aliases** — pick your own slug instead of a random code
- 📱 **QR codes** — auto-generated per link, downloadable in one click
- 📊 **Click analytics** — total clicks, time-series charts, device breakdowns & location stats
- 🔐 **Auth-gated dashboard** — email/password sign-up & login via Supabase Auth
- 🧭 **Public redirect handler** — catch-all `/:id` route resolves short links anywhere the app is hosted
- 🌈 **Maximalist design system** — neon palettes, layered shadows, pattern fills, floating shapes, and gradients *everywhere*

## 🛠️ Tech Stack

| Layer | Tools |
| --- | --- |
| Frontend | React 18, Vite, JavaScript |
| Styling | Tailwind CSS, shadcn/ui (hand-restyled), Lucide icons |
| Backend | Supabase — Auth, Postgres (`urls`, `clicks`), Storage (QRs, profile pics) |
| Charts | Recharts |
| Misc | `ua-parser-js` (device detection), `react-qrcode-logo`, Sonner toasts, Yup validation |

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- A [Supabase](https://supabase.com) project with:
  - `urls` and `clicks` tables
  - `qrs` and `profile_pic` storage buckets *(public)*

> ℹ️ The database schema is managed directly in the Supabase dashboard — no local migrations ship with this repo.

### Setup

```bash
# 1. Clone & enter
git clone <your-repo-url>
cd url-shortener

# 2. Install dependencies
npm install

# 3. Configure environment (.env at project root)
VITE_SUPABASE_URL=<your-supabase-project-url>
VITE_SUPABASE_KEY=<your-supabase-anon-key>

# 4. Run it
npm run dev
```

Open **http://localhost:5173** 🎉

> Vite only exposes variables prefixed with `VITE_`. If you change `.env`, restart the dev server.

## 📜 Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server (port 5173) |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint over `js/jsx` |

## 🗂️ Project Structure

```
src/
├── components/        # Feature UI (link cards, auth forms, stat charts…)
│   └── ui/            # shadcn primitives, restyled to the design system
├── db/                # Supabase API layer (auth, urls, clicks)
├── hooks/             # useFetch — reusable async data hook
├── layouts/           # App shell (header + outlet)
├── pages/             # Landing, Dashboard, Link detail, Auth, Redirect, 404
├── App.jsx            # Route table (createBrowserRouter)
└── index.css          # Pattern/text-shadow utilities & global styles
```

**Routing highlights** — defined in [`src/App.jsx`](src/App.jsx):

| Path | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/auth` | Public | Sign in / Sign up |
| `/dashboard` | Protected | Your links overview |
| `/link/:id` | Protected | Per-link analytics |
| `/:id` | Public | Short-link redirect handler |

## 🎨 Design System (Maximalism / Dopamine)

All visual tokens are centralized — reuse them, never hardcode hex values:

- **[`tailwind.config.js`](tailwind.config.js)** — `max-*` color palette (magenta / cyan / yellow / orange / purple), font stacks (`font-heading` Outfit, `font-body` DM Sans, `font-display` Bangers), `shadow-glow` & `shadow-multi(-lg/-sm)`, animation utilities (`animate-float`, `animate-wiggle`, …)
- **[`src/index.css`](src/index.css)** — pattern utilities (`.pattern-dots`, `.pattern-stripes`, `.pattern-checker`, `.pattern-mesh`), stacked text shadows (`.text-shadow-single → mega`), `.text-gradient`, plus a global `prefers-reduced-motion` guard
- **Decorative elements** — reuse [`src/components/floating-shapes.jsx`](src/components/floating-shapes.jsx) (already `aria-hidden`) instead of ad-hoc positioned icons

> ⚠️ The `src/components/ui/*` primitives are **hand-restyled** to this system — don't regenerate them via the shadcn CLI or swap in stock copies.

## 🙏 Credits

This project began as a build-along of
[**Full Stack URL Shortener with React JS, Tailwind CSS, Supabase & Shadcn UI**](https://youtu.be/geIwBIuo-ug)
by [Piyush Garg](https://github.com/piyush-eon) — then got re-skinned with its own maximalist identity.

---

<div align="center">
Made with 💥, ⚡, and far too many colors
</div>
