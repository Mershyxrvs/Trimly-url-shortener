# PROCESS.md — How Trimly is built

This document describes the **engineering process** for the Trimly URL shortener: the dev loop, conventions, the backend boundary, the manual QA checklist, and how changes ship. It's written for whoever is picking up the repo next — human or agent.

- For *what the app is*, see [`README.md`](./README.md).
- For *what's planned*, see [`PLAN.md`](./PLAN.md).
- For a fast orientation brief, see [`AGENTS.md`](./AGENTS.md).

---

## 1. Guiding principles

These are the rules that keep the codebase coherent. Follow them; they're load-bearing.

1. **One backend boundary.** All Supabase calls live in `src/db/*`. UI components never import the Supabase client directly. The only exception is `src/context.jsx`, which needs `onAuthStateChange` for auth sync. This is what makes the planned Supabase → AWS swap a one-folder change.
2. **Tokens over hex.** Never hardcode colors, shadows, fonts, or animation timings. Use the `max-*` palette, `shadow-*`, and `animate-*` tokens from `tailwind.config.js`, or the pattern/text-shadow utilities in `src/index.css`.
3. **Best-effort side effects.** QR uploads, geo lookup, click recording, and storage cleanup must never break the primary action (creating a link / redirecting a visitor). Wrap them so failure degrades gracefully.
4. **The DB is the source of truth — but the app must survive without it.** Every read/write path that can hit a missing/unreachable Supabase falls back to `localFallback.js` and merges on the way back.
5. **Warnings are acceptable; errors are not.** `npm run lint` must exit clean of errors. The ~9 `react-hooks/exhaustive-deps` warnings are intentional mount-once effects — see §5.
6. **Plain JavaScript.** No TypeScript, no new typecheck step. Match the existing style (2-space indent, named exports in `db/`, default exports for components/pages).

---

## 2. Repo workflow

### Branching

Work directly on `main` for small changes; branch for anything that touches multiple layers. Names are kebab-case and descriptive:

```
feat/analytics-date-filters
fix/qr-upload-rollback
chore/testing-setup
```

### Commit conventions

Commits are prefixed by intent (matches the existing history):

| Prefix | Use for |
|---|---|
| `feat:` | New user-facing capability |
| `fix:` | Bug fix |
| `config:` | Env, build, tooling, deployment config |
| `assets:` | Images, SVG, fonts, branding |
| `docs:` | README / process / plan / SQL comments |
| `refactor:` | Internal change with no behavior change |
| `chore:` | Housekeeping |

Write the subject in the imperative, keep it under ~72 chars, and use the body for *why*. Group related file changes into one commit rather than committing file-by-file.

### Before you commit

```bash
npm run lint     # must be error-free
npm run build    # must succeed (catches import/alias mistakes)
```

There is no test suite yet, so **manual verification is the gate** (§6).

---

## 3. Local development loop

```bash
npm install
cp .env.example .env      # then fill in Supabase URL + anon key
npm run dev               # http://localhost:5173
```

- Vite only exposes `VITE_`-prefixed vars. **Restart the dev server after any `.env` change** — it does not hot-reload env.
- Short links use `window.location.origin` by default, so `localhost:5173/<code>` works without extra DNS. Set `VITE_SHORT_DOMAIN` to simulate a custom domain.
- To exercise analytics without a backend, just shorten and click links — the localStorage fallback records everything.

---

## 4. Adding a feature

Follow the layers top-to-bottom. This ordering keeps the backend boundary intact and the diff reviewable.

### 4.1 Data shape changes → SQL

If the change needs new columns/tables/buckets:

1. Add them to `supabase/schema.sql` (fresh-project bootstrap).
2. Add the corresponding indexes/policies to `supabase/hardening.sql` (idempotent, safe to re-run).
3. Note: there is **no migration tooling** — changes are hand-run in the Supabase SQL Editor. Document any manual step in the PR/commit body. (Replacing this is a roadmap item.)

### 4.2 Backend access → `src/db/*`

1. Add the function to the relevant module (`apiUrls.js`, `apiClicks.js`, `apiAuth.js`).
2. Wrap the Supabase call in `try/catch` and route recoverable failures (`shouldFallback(error)`) to the local mirror in `localFallback.js`.
3. Escape any user-supplied value that goes into a PostgREST filter (`escapeOrValue`).
4. Keep the return shape identical between the Supabase and local paths so the UI never branches on backend type.

### 4.3 Data fetching → `hooks/use-fetch.js`

Wrap the db function with `useFetch(cb)` to get `{ data, loading, error, fn }`. Trigger `fn(...)` from a `useEffect` keyed on the inputs.

> **Gotcha:** `useFetch` returns a **new `fn` on every render**. Do **not** add `fn` to effect dependency arrays — it causes infinite refetch loops. Add an inline `// eslint-disable-next-line react-hooks/exhaustive-deps` and depend only on the real inputs (`user?.id`, `urls`, etc.). This is why the exhaustive-deps warnings exist.

### 4.4 UI → `pages/` + `components/`

1. Build with design tokens only (`max-*`, `shadow-*`, `animate-*`, `.pattern-*`, `.text-shadow-*`).
2. Reuse `FloatingShapes` for decoration; mark purely decorative elements `aria-hidden`.
3. Reuse `components/ui/*` primitives. **Do not** regenerate them with the shadcn CLI — the styling is hand-authored.
4. For new links/CTAs, prefer `variant="destructive"` — it's the loud primary CTA app-wide.
5. Keep the Button variant API stable: `default | destructive | secondary | outline | ghost | link`.

### 4.5 Verify

Run the manual QA checklist (§6) for any surface you touched, then `npm run lint && npm run build`.

---

## 5. Conventions & gotchas

- **Paths:** the absolute workspace path contains spaces (`…/Code /oxalpha /url-shortener`). Quote all paths in shell commands.
- **Package manager:** use **npm**. Both `package-lock.json` and `yarn.lock` are tracked, but this workspace uses npm — do not introduce yarn/pnpm commands.
- **Imports:** use the `@/` alias (→ `src/`) configured in both `vite.config.js` and `jsconfig.json`.
- **Routing:** all routes live in `src/App.jsx` (`createBrowserRouter`). The root-level catch-all `/:id` is the public short-link redirect; protected pages are wrapped in `<RequireAuth>`. Adding a route means adding it there, and thinking about whether the slug should be reserved (`RESERVED_CODES` in `apiUrls.js`).
- **Reserved slugs:** any new top-level route segment must be added to `RESERVED_CODES` so users can't create a custom slug that shadows it.
- **Lint config:** `react/prop-types` is off, `env.node` is on for CommonJS config files. Keep it that way.
- **Fallback codes:** link codes use the unambiguous alphabet `abcdefghijkmnpqrstuvwxyz23456789` (no `0/O/1/l`) so they survive being typed by hand.
- **Notifications:** use `sonner`'s `toast` for user feedback; it's themed globally in `App.jsx`.

---

## 6. Manual QA checklist

No automated tests exist yet, so this is the release gate. Run the relevant slices before merging anything user-facing.

### Auth

- [ ] Sign up with name/email/password → lands on `/dashboard`.
- [ ] Signup with a profile picture uploads and renders in the header avatar.
- [ ] Signup **without** a picture still works (bucket may be absent).
- [ ] Log in / log out; logging out in one tab reflects in another (auth sync).
- [ ] `/dashboard` and `/link/:id` redirect to `/auth` when logged out.

### Link creation

- [ ] Shorten from the landing page → auth → dialog pre-filled → create.
- [ ] Validation fires for bad URLs, missing title, oversized title, and bad custom slugs.
- [ ] Reserved custom slugs (`dashboard`, `auth`, `link`, …) are rejected.
- [ ] Duplicate custom slug is rejected with a friendly message.
- [ ] Auto-generated code is 7 chars and collision-checked.
- [ ] Invalid Supabase key / missing tables → link is created via localStorage fallback.
- [ ] QR appears, is downloadable, and the create dialog rolls back cleanly if QR upload fails.

### Dashboard

- [ ] Stats (Links Created / Total Clicks / Avg) and sparkline render.
- [ ] Search matches title, custom slug, short code, and original URL.
- [ ] Sort by newest / oldest / most clicks / title A–Z.
- [ ] Card ↔ table toggle persists across reloads (`trimly_view`).
- [ ] Bulk select: copy-all, CSV export, and delete-with-confirm work.
- [ ] Single delete removes the link and its clicks; storage cleanup is best-effort only.
- [ ] "Load more" pages through results; empty search shows the "no links match" state.
- [ ] Refresh button refetches; error state shows "Try Again".
- [ ] Analytics range toggle (7d/30d/All) updates every chart.

### Redirect

- [ ] Valid code redirects to the original URL.
- [ ] The click is recorded (device + city/country) when the DB is available.
- [ ] A slow/unreachable geo API does not delay the redirect beyond ~2s.
- [ ] Unknown/broken code renders the branded "Link not found" 404 (no infinite spinner).
- [ ] Unknown arbitrary route renders the generic 404.

### Cross-cutting

- [ ] No console errors during a normal session.
- [ ] `prefers-reduced-motion` disables animations.
- [ ] Decorative shapes are hidden from assistive tech.
- [ ] Layout holds at mobile, tablet, and desktop widths.

---

## 7. Deployment process

1. `npm run lint && npm run build` — both must pass.
2. Confirm the target host has the SPA fallback in `dist/`:
   - Netlify / Cloudflare Pages → `_redirects`
   - Vercel → `vercel.json`
   - Apache → `.htaccess`
3. Set build env vars on the host (`VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, optional `VITE_SHORT_DOMAIN`).
4. Deploy `dist/`.
5. **Smoke test in production:**
   - create a link, open the short URL, confirm the redirect;
   - open `/dashboard` and confirm analytics update;
   - hit a random `/:code` and confirm the 404.

Because there's no CI yet, steps 1–5 are manual. Automating them is a roadmap item in [`PLAN.md`](./PLAN.md).

---

## 8. Definition of done

A change is done when:

- [ ] It satisfies the guiding principles in §1.
- [ ] Backend calls stay inside `src/db/*` and have a fallback path.
- [ ] Styling uses tokens only — no new hardcoded hex.
- [ ] `npm run lint` reports **zero errors**.
- [ ] `npm run build` succeeds.
- [ ] The relevant manual QA slice passes.
- [ ] Any required SQL/manual step is documented in the commit/PR body.
- [ ] Docs are updated if behavior, setup, or conventions changed.

---

## 9. Maintenance notes

- **Dependency bumps:** `recharts`, `react-router-dom`, and `@supabase/supabase-js` are the ones most likely to break. Bump one at a time and re-run the redirect + analytics QA slices.
- **The 9 lint warnings are expected.** If the count grows, investigate — don't blanket-silence with a config change.
- **`dist/` is gitignored** and regenerated per build; never edit it by hand.
- **`.env` is gitignored.** Only `.env.example` is tracked. Never commit real keys — see the security notes in `README.md`.
- **Legacy chart components** (`device-stats.jsx`, `location-stats.jsx`) are standalone leftovers; the live analytics use `link-analytics.jsx` and `dashboard-charts.jsx`. Keep them consistent if either is touched, or fold them into the newer components as part of cleanup.
