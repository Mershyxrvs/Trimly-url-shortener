# AGENTS.md

## Commands

- Dev server: `npm run dev` (Vite, port 5173)
- Build: `npm run build`
- Lint: `npm run lint` — there are **no tests and no typecheck** (plain JS project)

## Architecture

- React 18 + Vite, JavaScript only. Path alias `@/` → `src/` (wired in both `vite.config.js` and `jsconfig.json`).
- Backend is a **remote Supabase project** (auth, `urls`/`clicks` tables, `qrs` + `profile_pic` storage buckets). No migration tooling — DB changes ship as hand-run SQL:
  - `supabase/schema.sql` — fresh-project bootstrap (tables + buckets)
  - `supabase/hardening.sql` — unique indexes, RLS policies, storage rules
  Apply via Supabase Dashboard → SQL Editor. RLS includes an anon-read policy on `urls` — required by the public redirect flow (`getLongUrl` runs unauthenticated).
- All routes live in `src/App.jsx` (`createBrowserRouter`). The root-level catch-all `/:id` is the public short-link redirect handler; protected pages are wrapped in `<RequireAuth>`.
- Both `package-lock.json` and `yarn.lock` are tracked. This workspace uses **npm**; don't introduce yarn commands.
- **Planned migration: Supabase → AWS** (Lambda + API Gateway + S3). Until then, keep ALL backend calls inside `src/db/*` modules — UI components must never import the supabase client directly (`src/context.jsx` is the only sanctioned exception, for auth-state sync). This keeps the future swap to fetch-based API clients confined to one folder.

## Environment

- `.env` (committed): `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` (anon key). Vite only exposes vars prefixed `VITE_`; changes require restarting the dev server.

## Design system (Maximalism / Dopamine)

- Tokens are centralized — reuse them, never hardcode hex values:
  - `tailwind.config.js`: `max-*` color palette (magenta/cyan/yellow/orange/purple), font stacks (`font-heading` Outfit, `font-body` DM Sans, `font-display` Bangers), `shadow-glow`, `shadow-multi(-lg/-sm)`, animation utilities (`animate-float`, `animate-wiggle`, …)
  - `src/index.css`: pattern utilities (`.pattern-dots`, `.pattern-stripes`, `.pattern-checker`, `.pattern-mesh`), text shadows (`.text-shadow-single|double|triple|mega`), `.text-gradient`, plus a global `prefers-reduced-motion` guard
- `src/components/ui/*` are shadcn primitives **hand-restyled** to this system. Do not regenerate them via the shadcn CLI or replace with stock copies — the styling lives in those files.
- Keep the Button CVA variant API unchanged (`default | destructive | secondary | outline | ghost | link`). `destructive` is deliberately styled as the loud primary CTA and is used by main CTAs app-wide.
- For decorative floating icons/emoji, reuse `src/components/floating-shapes.jsx` (already `aria-hidden`) instead of ad-hoc positioned elements.

## Lint conventions

- `eslint.config.js` (flat config, ESLint 9): `react/prop-types` is off (shadcn-style code ships without PropTypes), Node globals apply to config files, and `_`-prefixed unused catch vars are ignored (ESLint 8 semantics).
- ~9 pre-existing `react-hooks/exhaustive-deps` warnings are intentional mount-once data-fetch effects. Do not silence or "fix" them by adding deps — `useFetch` returns a new `fn` each render, so adding it causes infinite refetch loops. Warnings are acceptable; errors are not.

## Gotchas

- The absolute workspace path contains **spaces** (`…/Desktop/Code /oxalpha /url-shortener`) — quote all paths in shell commands.
- Short links render as `https://trimly.in/<code>` — a hardcoded brand string in `link-card.jsx` and `link.jsx`. Actual redirects work on whatever host serves the app.
