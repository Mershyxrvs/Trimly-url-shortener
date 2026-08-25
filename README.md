# Trimly ⚡ — URLs, but shorter

A full-stack URL shortener with custom slugs, QR codes, and click analytics — wrapped in an unapologetically loud **Maximalism / Dopamine** UI.

Made with 💗 by **Mershy**

---

## ✨ Features

- 🔗 **Shorten anything** — auto-generated 7-char codes (crypto-random, collision-checked)
- 🏷️ **Custom slugs** — validated, lowercase-normalized, reserved-word protected (`/auth`, `/dashboard`, …)
- 📱 **QR codes** — generated per link, stored in Supabase Storage, downloadable
- 📊 **Click analytics** — per-link totals, city/country breakdowns, device splits (Recharts)
- 🔐 **Auth** — Supabase email/password with profile pictures; session synced across tabs
- 💥 **Branded 404s** — broken short links and unknown routes get the dopamine treatment too

## 🛠 Tech Stack

| Layer | Tools |
|---|---|
| Frontend | React 18 · Vite · Tailwind CSS v3 |
| UI | shadcn/ui primitives (hand-restyled) · lucide-react · sonner · Recharts |
| Backend | Supabase — Auth · Postgres · Storage |
| Routing | react-router-dom v6 (data router) |

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A free [Supabase](https://supabase.com) project

### Setup

```bash
git clone <your-repo-url> trimly
cd trimly
npm install
```

Create `.env` in the project root:

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_KEY=<your-anon-key>
```

Initialize the database — open **Supabase Dashboard → SQL Editor** and run:

1. [`supabase/schema.sql`](supabase/schema.sql) — creates `urls` + `clicks` tables and storage buckets *(fresh projects only)*
2. [`supabase/hardening.sql`](supabase/hardening.sql) — unique indexes, RLS policies, storage rules *(run this one regardless)*

Then enable **Authentication → Providers → Email**, and disable *"Confirm email"* for friction-free local testing.

```bash
npm run dev
```

🎉 http://localhost:5173 — sign up, shorten, share.

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at `localhost:5173` |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint (0 errors required; warnings tolerated) |

## 🗂 Project Structure

```
src/
├── components/
│   ├── ui/          # shadcn primitives, restyled to the design system
│   ├── create-link.jsx    # new-link dialog (validation + QR gen)
│   ├── link-card.jsx      # dashboard link rows (accent rotation)
│   └── floating-shapes.jsx# reusable decorative layer
├── db/              # Supabase API modules (auth, urls, clicks)
├── hooks/use-fetch.js
├── layouts/app-layout.jsx # global pattern layers + header + footer
├── pages/           # landing · auth · dashboard · link stats · redirect · 404
└── context.jsx      # auth state provider (onAuthStateChange sync)
supabase/            # hand-run SQL: schema bootstrap + hardening
```

## 🎨 Design System

Maximalism / Dopamine — five rotating accents on a cosmic-dark base. Tokens live centrally:

- **Palette / shadows / animations** → `tailwind.config.js` (`max-*` colors)
- **Patterns, text-shadow stacks, gradient text** → `src/index.css` utilities
- Rule of thumb: borders must clash, shadows must stack, restraint is a bug.

## 🗺 Roadmap

- [ ] Route-level code splitting (recharts is ~half the bundle)
- [ ] Edit links + analytics date filters
- [ ] Dashboard pagination & search beyond titles
- [ ] Tests (Vitest + Playwright) and CI
- [ ] **Backend migration: Supabase → AWS** (Lambda + API Gateway + S3) — the `src/db/*` module boundary is designed to make this swap localized

## 🙇 Credits

Built from the [RoadsideCoder tutorial](https://youtu.be/geIwBIuo-ug), then redesigned and hardened.

Made with 💗 by Mershy
