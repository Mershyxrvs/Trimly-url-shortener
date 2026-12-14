# Code Review — `new-features` vs `origin/main` (9c117ee)

Two-axis review per the `code-review` skill: Standards and Spec run as
independent sub-agents, aggregated below without merging or reranking.
Fixed point `origin/main`, including the 10 local commits ahead of it and
the then-uncommitted working tree.

## Standards

### Hard violations (documented standard)

1. **Hardcoded hex / split token source** — `AGENTS.md` ("Tokens are
   centralized … never hardcode hex", `max-*` in `tailwind.config.js`).
   New `src/lib/theme.js` re-declared all seven `max-*` hexes verbatim,
   plus literals. Every consumer now depended on a second source of truth.
2. **Ad-hoc floating decoration** — `AGENTS.md` ("reuse
   `src/components/floating-shapes.jsx` … instead of ad-hoc positioned
   elements"). `src/components/empty-state.jsx` hand-positioned three
   icons with `absolute … animate-float`.

No violations found for: `src/db/*`-only backend calls (`context.jsx` is the
sole sanctioned exception), npm-only, `src/components/ui/*` untouched,
Button CVA variants unchanged. Lint: 0 errors, 6 warnings — `exhaustive-deps`
warnings are the sanctioned mount-once pattern per `AGENTS.md`; `fn`/`fnUrls`
were *not* added to deps. Build passes.

### Judgement calls (Fowler smells)

- **Duplicated Code**: `dashboard-charts.jsx` vs `link-analytics.jsx` are
  near-clones (same Recharts containers and aggregations, differ mainly in
  props). Extract one shared chart component. *(Deferred — see below.)*
- **Divergent Change**: `dashboard.jsx` (~592 lines) mixes stats, search
  sync, CSV export, bulk delete, table view, sparklines.
- **Shotgun Surgery**: the palette split (fixed, see Fixes).
- **Primitive Obsession / Data Clumps**: `range` as bare `7|30|"all"`;
  ad-hoc `_clicks` field on url objects. Minor.
- **Speculative Generality**: dual localStorage fallback layer plus untracked
  planning docs.

### Bugs

1. **Clicks double-counted** (`apiClicks.js`): successful remote insert also
   stored locally, getters merged both stores → every click counted 2×.
2. **Dead env guard** (`supabase.js`): `createClient(undefined, undefined)`
   throws before the missing-env warning; conversely the `< 80` chars
   "truncated" warning fired permanently on a valid 46-char publishable key.
3. **Untracked-but-imported files**: `theme.js`, `dashboard-charts.jsx`,
   `link-analytics.jsx`, `localFallback.js` imported by tracked code but
   untracked — a commit of the tracked diff alone would not build.

## Spec

Spec sources: `PLAN.md`, `AGENTS.md`, `PROCESS.md` (no GitHub issue exists
for this diff).

### (a) Missing / partial

1. **M0 not landed** — redesign still uncommitted, same untracked-imports
   build break as above.
2. **Fallback merge partial** — clicks merged, but `getUrls`/`getUrl`
   returned remote-only on success, so locally-created links vanished once
   Supabase responded.
3. **Known gaps unchanged**: no tests, no CI, Recharts statically imported
   (no `React.lazy`/code-splitting), no migrations folder, `getLongUrl`
   still uses broad anon select instead of the commented-out
   security-definer RPC.

### (b) Scope creep

- Branding assets, connection banner, and the `.env` credential swap are
  outside PLAN M0. `.env` also conflicts with "gitignored, never commit
  real keys" — `.env` was tracked in git.

### (c) Implemented but wrong

1. **Clicks double-counted** — breaks PLAN's "numbers match what owners
   expect" (same bug as Standards #1).
2. **QR rollback reversed** — working tree returns the link with `qr: null`
   instead of rolling back (commit `39f266d` intent), but `PROCESS.md`
   itself conflicts ("QR must never break the primary action" vs "rolls
   back cleanly if QR upload fails"). On `updateError` it also returned a
   `qr` value that was never saved to the DB row.
3. **Fallback detection inconsistent** — `shouldFallback` covered only
   missing-table/auth errors, not network "Failed to fetch"; delete/read
   paths failed hard offline.
4. **Redirect path correct** — `storeClicks` races a 2s ceiling then
   redirects; `getLongUrl` falls back locally. Residual risk:
   `escapeOrValue` only escaped `"`.

Cannot verify from spec: best-effort QR vs rollback — `PROCESS.md` lines
conflict; no issue spec resolves it.

## Fixes applied on this branch

| Finding | Fix |
|---|---|
| Clicks double-counted | `storeClicks` stores locally **only on failure** (existing geo reused, no second `getGeo()`); merged reads dedupe legacy local copies matching a remote row within 5s |
| Dead env guard + false truncation warning | Placeholder URL/key so `createClient` never throws before the warning; truncation check lowered to `< 40` chars for `sb_publishable_` keys (~46 real) |
| Untracked-but-imported files | All imported files committed together on `new-features` |
| `.env` tracked | `git rm --cached .env` (file stays local; `.env.example` committed) |
| Locally-created links vanish | `getUrls` merges local-only rows into remote results, sorted by `created_at` |
| Fallback misses network errors | `shouldFallback` now includes network errors (`isNetworkError`); delete/read paths fall back consistently |
| `escapeOrValue` partial | Also escapes backslashes |
| QR `updateError` returned unsaved `qr` | Returns `qr: null` (best-effort QR decision — see PROCESS conflict; keeping the link is the safer UX and matches "never break the primary action") |
| Split palette (hex duplicated) | Single source of truth `src/lib/palette.json`, read by both `tailwind.config.js` and `src/lib/theme.js` |
| Ad-hoc floating icons in empty-state | Replaced with shared `<FloatingShapes shapes={…}>` |

## Deferred (documented, not blocking this branch)

- Extract shared chart component from `dashboard-charts.jsx` /
  `link-analytics.jsx`; split `dashboard.jsx` by responsibility.
- Code-splitting (`React.lazy` for Recharts) — JS bundle is ~1.2 MB
  (gzip ~353 kB), single chunk.
- Tests + typecheck (project is plain JS by design per `AGENTS.md`).
- Security-definer RPC for `getLongUrl`; DB migrations folder.
- `junior_plan.md` / `DevOps_plans.md` left untracked intentionally
  (personal/brainstorm docs, superseded by `DEPLOYMENT.md`).

## Summary

- **Standards**: 2 hard violations (both fixed), 5 smell judgements
  (1 fixed, rest deferred), 3 bugs (all fixed). Worst remaining: chart
  duplication / dashboard size.
- **Spec**: 3 missing/partial (fixed or carried as known gaps), 1 scope
  creep item (`.env` tracking — fixed), 4 wrong-implementation items
  (all fixed). Worst issue was the click double-count.
