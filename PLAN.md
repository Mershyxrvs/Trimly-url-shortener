# PLAN.md — Trimly roadmap & delivery plan

Engineering-facing roadmap for the Trimly URL shortener. It covers what's shipped, what's next, and the big-ticket item: migrating the backend from **Supabase → AWS** without rewriting the frontend.

- For *how the app is built and maintained*, see [`PROCESS.md`](./PROCESS.md).
- For *what the app is*, see [`README.md`](./README.md).
- For *repo orientation*, see [`AGENTS.md`](./AGENTS.md).

> **Status:** last reviewed October 2026. The tree currently has a large **uncommitted dopamine redesign** (dashboard, analytics, fallback layer, hardening) — see §1. Land that before starting new work.

---

## 1. Current state

### Shipped

| Area | State |
|---|---|
| Auth (email/password, profile pic, cross-tab sync) | ✅ Working |
| Link creation (7-char codes, custom slugs, reserved words) | ✅ Working |
| QR generation + storage + download | ✅ Working (best-effort) |
| Global dashboard (search, sort, card/table, bulk, CSV, pagination) | ✅ Working |
| Global + per-link analytics (7d/30d/All) | ✅ Working |
| Offline localStorage fallback + merge | ✅ Working |
| SPA fallbacks (Netlify / Vercel / Apache) | ✅ Included |
| DB schema + RLS hardening SQL | ✅ Authored (hand-run) |

### Known gaps

- **No tests, no typecheck.** Plain-JS project; verification is manual (see `PROCESS.md` §6).
- **No CI.** Build/lint/deploy are all manual.
- **No DB migrations.** Schema changes ship as hand-edited SQL run in the dashboard.
- **Bundle size.** Recharts is roughly half the bundle; there's no route-level code splitting yet.
- **Backend is Supabase-only.** The AWS migration is planned but not started.
- **Links are create-and-delete only.** No editing, expiry, or password protection.
- **Uncommitted work.** The redesign exists in the working tree; it needs to be committed and verified.

### Working-tree note

`git status` shows the redesign as modified/untracked across `src/pages`, `src/components`, `src/db`, `src/lib`, `src/hooks`, plus new files (`dashboard-charts.jsx`, `link-analytics.jsx`, `localFallback.js`, `vercel.json`, `public/_redirects`). **Step 0** below is to review, QA, and commit this.

---

## 2. North star

> Trimly should be a fast, dependable, self-hostable shortener whose analytics are trustworthy and whose backend can be replaced without touching a single React component.

That implies, in priority order:

1. **Correctness first.** Links always resolve; clicks are always recorded when possible; the visitor is never blocked by analytics.
2. **Trustworthy analytics.** Deduplicate, handle bots/geo failures, and make the numbers match what owners expect.
3. **A clean seam.** Keep `src/db/*` as the only backend surface until the AWS swap.
4. **Confidence to change.** Add tests + CI so features can land without regressions.
5. **Localized backend swap.** Move to AWS behind the same module API.

---

## 3. Milestones

| # | Milestone | Outcome | Target |
|---|---|---|---|
| M0 | Land the redesign | Working tree committed, lint/build clean, QA passed | Now |
| M1 | Testing & CI | Vitest + Playwright, GitHub Actions on PR | Next |
| M2 | Migrations + dev ergonomics | Reproducible DB setup, no hand-run SQL drift | Next |
| M3 | Link lifecycle | Edit, expire, password-protect links | Soon |
| M4 | Performance | Route-level code splitting, smaller charts bundle | Soon |
| M5 | Hardened public path | Stricter anon read, rate limiting, abuse protection | Later |
| M6 | AWS migration | Lambda + API Gateway + S3 behind `src/db/*` | Later |

---

## 4. Near-term work (M0 → M1)

### M0 — Land the redesign *(immediate)*

- [ ] Review the working-tree diff end-to-end (`git diff`).
- [ ] Run the `PROCESS.md` §6 manual QA checklist on the changed surfaces (dashboard, analytics, fallback, redirect).
- [ ] Confirm `npm run lint` is error-free and `npm run build` succeeds.
- [ ] Commit in logical slices (fallback layer → analytics components → dashboard → docs/config), following the commit conventions in `PROCESS.md` §2.
- [ ] Push and smoke-test a preview deploy.

### M1 — Testing & CI

**Goal:** catch regressions automatically; make refactors safe.

- [ ] Add **Vitest** + Testing Library for unit tests. Highest-value first targets:
  - `src/db/apiUrls.js` — code generation, reserved-word rejection, collision retry, PostgREST escaping.
  - `src/db/localFallback.js` — fallback detection (`isMissingTableError` / `isAuthKeyError`), store merge behavior.
  - `src/lib/utils.js` — `getShortBase` / `getShortUrl` / `getShortHostLabel` with and without `VITE_SHORT_DOMAIN`.
  - `src/hooks/use-fetch.js` — loading/error/data transitions and the arg-vs-default resolution.
- [ ] Add **Playwright** for end-to-end smoke tests:
  - create a link → redirect works → click recorded;
  - broken code → branded 404;
  - logged-out `/dashboard` → redirect to `/auth`;
  - offline fallback path (Supabase key blanked).
- [ ] Add a **GitHub Actions** workflow: install → lint → test → build on every PR; block merge on failure.
- [ ] Add `npm test` / `npm run test:e2e` scripts.
- [ ] Update `AGENTS.md` — remove "no tests" once this lands.

### M2 — Migrations & dev ergonomics

- [ ] Introduce a `supabase/migrations/` folder with timestamped SQL, keeping `schema.sql`/`hardening.sql` as the documented "apply in order" path until tooling lands.
- [ ] Add the Supabase CLI (`supabase db push` / `db reset`) for reproducible local + remote setup.
- [ ] Add a seed script for demo data.
- [ ] Document the DB-change workflow in `PROCESS.md` §4.1 and remove the "hand-run SQL" caveat.

---

## 5. Product roadmap (M3 → M4)

### M3 — Link lifecycle

- [ ] **Edit links** — title, original URL, custom slug (re-checking reserved words + uniqueness). SQL is already in place; this is UI + a db function.
- [ ] **Expiring links** — nullable `expires_at`; the redirect respects it and the 404 page explains expiry.
- [ ] **Password-protected links** — hashed password on the row; a gate page before redirect.
- [ ] **QR customization** — colors/logo options before download.
- [ ] Surface link status (active / expired / protected) in the dashboard table + card views.

### M4 — Performance

- [ ] Route-level code splitting via `React.lazy` + dynamic imports (Recharts only loads on analytics routes).
- [ ] Lazy-load Recharts inside the analytics components.
- [ ] Self-host fonts to remove the Google Fonts round-trip.
- [ ] Add bundle-size tracking; set a budget and fail CI on regressions.

---

## 6. Hardening (M5)

- [ ] Replace the broad `anon` read policy with the `security definer` RPC already sketched in `hardening.sql` (`get_long_url`), and switch `getLongUrl()` to `supabase.rpc(...)`.
- [ ] Tighten storage writes to per-user folders (`${user.id}/...`) using the commented-out `storage_write_own_folder` policy; update the QR upload path accordingly.
- [ ] Rate limiting on link creation (per user) and on the public redirect/click-write path.
- [ ] Bot filtering so analytics aren't polluted by crawlers/prefetchers.
- [ ] Click deduplication (e.g., same visitor within a short window) — define the rule first, then implement.
- [ ] Add a `LICENSE` file and a basic `SECURITY.md` / disclosure contact.

---

## 7. Supabase → AWS migration (M6)

**Why:** move off a managed third-party Postgres/storage to owned infrastructure. **Constraint:** the frontend must not change — everything flows through `src/db/*`.

### Target architecture

- **API Gateway + Lambda** for the API (`create`, `resolve`, `list`, `delete`, `recordClick`).
- **DynamoDB** (or RDS Postgres if relational needs grow) for links + clicks.
- **S3** for QR images and profile pictures (replacing Supabase Storage).
- **Cognito** (or a JWT issuer) for auth, replacing Supabase Auth.
- **Infrastructure as code** (CDK or Terraform) for all of the above.

### Phased approach

| Phase | Work | Exit criteria |
|---|---|---|
| 6.0 | Define the API contract that mirrors today's `src/db/*` functions (same inputs/outputs). | Contract documented and reviewed. |
| 6.1 | Build the AWS backend + IaC, deploy to a staging stack. | Endpoints pass contract tests. |
| 6.2 | Add a fetch-based `src/db/aws/` implementation behind the same function signatures. | Unit tests pass against both implementations. |
| 6.3 | Add a backend selector (env flag) so the app can run on either. | Staging runs on AWS with the same QA checklist. |
| 6.4 | Data migration: export Postgres → import DynamoDB/S3. | Row/object counts reconcile; codes resolve identically. |
| 6.5 | Cut over, monitor, keep Supabase in read-only fallback for a rollback window. | No regression in redirect or analytics. |
| 6.6 | Remove the Supabase client + `localFallback` Supabase-specific logic. | Only the AWS client remains. |

### Risks

- **Auth migration is the hardest part.** Supabase-issued sessions won't carry to Cognito; plan a forced re-login or a migration flow.
- **Analytics query shape changes.** Postgres aggregations must be reimplemented; keep the UI's data shape constant.
- **Cold starts.** Provisioned concurrency or SnapStart may be needed on the resolve endpoint since it's latency-critical.
- **Cost.** DynamoDB + Lambda is cheap at low volume but watch request/item pricing at scale.

### Guardrail

Do not start M6 until **M1 (tests + CI)** is done — otherwise the migration has no safety net.

---

## 8. Risks & mitigations (overall)

| Risk | Impact | Mitigation |
|---|---|---|
| No automated tests | Regressions ship silently | M1 Vitest + Playwright + CI |
| Hand-run SQL drift | Environments diverge | M2 migrations + Supabase CLI |
| Broad `anon` read on `urls` | Column exposure | M5 security-definer RPC |
| Recharts bundle size | Slow first load | M4 code splitting |
| Analytics polluted by bots/repeats | Untrustworthy numbers | M5 bot filtering + dedup rule |
| Supabase project paused / quota | App unusable | Already mitigated by localStorage fallback + auth banner; add monitoring |
| Uncommitted redesign | Work at risk | M0 commit now |

---

## 9. Open questions

1. **Analytics trust rules** — what counts as a click? Do we filter bots by user-agent, dedupe by IP/session, or both? Decide before M5.
2. **Auth on AWS** — Cognito vs. a bring-your-own JWT issuer. Affects the 6.x effort significantly.
3. **Datastore** — DynamoDB vs. RDS Postgres. DynamoDB keeps Lambda simple; Postgres preserves existing aggregation queries.
4. **Custom domains** — per-user domains, or a single shared domain with a `VITE_SHORT_DOMAIN` override?
5. **Public signup** — keep open, or gate with invite/approval once abuse protection lands?
6. **License** — pick and add before distributing.

---

## 10. Next actions (start here)

1. Review and commit the redesign (M0).
2. Add Vitest + the first db/util tests (M1).
3. Add the GitHub Actions workflow (M1).
4. Add a `supabase/migrations/` folder + Supabase CLI workflow (M2).
5. Then pick up M3 (edit/expire links) or M4 (code splitting), whichever delivers more user value.
