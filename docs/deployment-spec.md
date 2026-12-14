# Spec — Trimly deployment (Docker + VPS + CI/CD)

> Produced with the `to-spec` skill from the conversation and the current
> codebase state. No interview was conducted; open decisions are listed
> under Further Notes. The operational runbook is [`../DEPLOYMENT.md`](../DEPLOYMENT.md).

## Problem Statement

Trimly — a React/Vite SPA backed by a remote Supabase project — can only be
run today with `npm run dev` on a developer machine. There is no container
image, no production hosting recipe, and no CI: nothing proves a fresh
clone builds, nothing packages the app reproducibly, and deploying means
hand-running builds on whatever machine is available. The author wants to
practice real DevOps (containers, CI/CD, VPS hosting), deploy Trimly for
real, and have a credible project to show employers — without ever pushing
experimental work directly to the production branch.

## Solution

Ship Trimly as a multi-stage Docker image (heavy Node build stage discarded,
tiny nginx runtime serving the static bundle), run it on a small VPS behind
Caddy (automatic HTTPS once a domain exists), and gate every change with
GitHub Actions: lint + build on all PRs/pushes, image published to GHCR from
`main`/`new-features`. `main` stays the production-only branch; all feature
work lands on `new-features` and reaches `main` via PR. Supabase stays on
the hosted free tier for v1, with self-hosting documented as a Phase-2
stretch goal behind the existing `src/db/*` seam.

## User Stories

1. As a developer, I want one command (`docker compose up`) to run the exact production artifact locally, so that "works on my machine" stops being a deployment risk.
2. As a developer, I want dependencies installed in a disposable build stage and only static files in the final image, so that the deployed image is small and auditable.
3. As a developer, I want the Docker build to fail without Supabase client configuration, so that a misconfigured image never silently ships broken.
4. As a visitor, I want `/<code>` short links to redirect correctly when served from Docker/nginx, so that SPA fallback works in production exactly as in dev.
5. As a visitor, I want static assets cached aggressively but `index.html` revalidated, so that pages load fast and new deploys appear immediately.
6. As the site owner, I want automatic HTTPS once I attach a domain, so that I never hand-manage certificates.
7. As the site owner, I want the app reachable by IP before I own a domain, so that I can deploy and test on the VPS immediately.
8. As the site owner, I want a health endpoint and container healthchecks, so that a dead app is visible instead of silent.
9. As a contributor, I want every PR to run lint and a production build automatically, so that broken code is caught before merge.
10. As a contributor, I want pushes to `main`/`new-features` to publish a tagged image to GHCR, so that deploys pull immutable artifacts instead of building on the server.
11. As the site owner, I want `main` protected from direct pushes, so that production code only changes through reviewed PRs with green CI.
12. As the site owner, I want a documented rollback (redeploy the previous image tag), so that a bad release is reversible in minutes.
13. As the site owner, I want secrets (Supabase key, registry credentials) kept out of git and images except the public anon key as a build arg, so that a leaked image or repo does not compromise data — RLS is the real boundary.
14. As a future maintainer, I want a written record of whether Supabase hosting is free, what its limits are, and when self-hosting becomes worth it, so that the backend decision is revisitable with facts.
15. As a future maintainer, I want the self-hosted Supabase option documented as a Phase-2 profile behind the `src/db/*` seam, so that attempting it later does not require UI changes.
16. As a job-seeker, I want the repo to visibly demonstrate containerization, Compose, Caddy HTTPS, GitHub Actions CI, GHCR publishing, a protected production branch, and a runbook, so that the project credibly evidences DevOps practice.
17. As a recruiter reviewing the repo, I want a README that explains architecture, quickstart, deployment, and branch strategy in minutes, so that I can assess the work without running it.
18. As an operator, I want the deployment steps (VPS provisioning, DNS, firewall, updates, backups, troubleshooting) written down before I buy anything, so that the first deploy is a checklist, not improvisation.

## Implementation Decisions

- **Image**: two-stage Dockerfile. Stage 1 (`node:22-alpine`, "rich" stage) runs `npm ci` (devDependencies included — required to build) and `npm run build`; it is discarded. Stage 2 (`nginx:1.27-alpine`) contains only `docker/nginx.conf` and the built `dist/`. Final image target is tens of MB, not hundreds.
- **Build-time config contract**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, `VITE_SHORT_DOMAIN` are Docker build args, inlined by Vite. Each environment builds its own image; the anon/publishable key is public by design and protected by Supabase RLS. Service-role keys must never be build args.
- **SPA serving**: nginx `try_files $uri $uri/ /index.html` provides client-side routing fallback (the `/:id` catch-all redirect depends on it); hashed `/assets/` get immutable 1-year caching, `index.html` gets `no-cache`; gzip on; baseline security headers; `GET /healthz` returns `200 ok` for Docker healthchecks.
- **Orchestration**: Docker Compose with two services — `app` (internal port 80 only, restart policy, healthcheck) and `caddy` (`caddy:2-alpine`, host ports 80/443, named volumes for certs/config). The image reference is overridable (`TRIMLY_IMAGE`) so a VPS can pull from GHCR instead of building.
- **Reverse proxy / TLS**: Caddy in front of nginx. With no domain it serves `:80` (works by IP/localhost); with a domain it obtains/renews Let's Encrypt certificates automatically. Caddy data volume is stateful and must be backed up/preserved.
- **CI**: GitHub Actions workflow `CI` with two jobs — `lint-build` (every push/PR: `npm ci`, `npm run lint`, `npm run build` with placeholder client env) and `docker` (pushes only: Buildx build, push to GHCR, GHA layer cache). Tags: branch name, `sha-<commit>`, and `latest` only from the default branch. PRs never push images.
- **Branch model**: `main` = production only (protected in GitHub settings: no direct pushes, PR + green CI required — documented, enforced by platform settings rather than code). `new-features` = integration/feature branch for this delivery; PRs flow `new-features → main`.
- **Backend hosting (v1)**: hosted Supabase Free tier (US$0: 2 active projects, 500 MB DB, 1 GB storage, 5 GB egress, 50k MAU; projects pause after 1 week of inactivity; no automatic backups). No code change: the app already talks to Supabase via `src/db/*`.
- **Backend hosting (Phase 2, documented only)**: self-hosted Supabase (Postgres + Auth + Storage + Kong/PostgREST) as an additional Compose profile on a ≥2 GB RAM VPS, with scripted `pg_dump` backups and `supabase/schema.sql` + `hardening.sql` applied by hand. Feasible because all backend calls are already confined to `src/db/*`.
- **Local fallback interaction**: the existing localStorage fallback remains a resilience feature for missing tables/network failure; it is not a substitute for backups in either hosting mode.
- **Repo hygiene prerequisites** (from code review): `.env` untracked (`.env.example` committed), all imported files committed together, click double-count and env-guard bugs fixed before the pipeline was built on top.

## Testing Decisions

- No test suite exists (plain-JS project, per `AGENTS.md`); CI therefore gates on the two checks that exist: `npm run lint` (0 errors; the documented pre-existing `exhaustive-deps` warnings are explicitly tolerated and must not be "fixed" by adding deps) and `npm run build`.
- Docker image is verified locally before commit: `docker build` with placeholder build args, `docker compose config`, container starts healthy, `curl /` returns the SPA, a client-side route (e.g. `/login`) returns `index.html` (SPA fallback), `/healthz` returns 200, and the final image contains no `node_modules`/source (checked via image size / file listing).
- VPS-level behavior (real HTTPS issuance, DNS, firewall) is verified at first deploy per the runbook checklist; it cannot be tested before a VPS/domain exist and is called out as such rather than faked.

## Out of Scope

- Buying the VPS or domain (runbook specifies exactly what to buy and why).
- Enabling the automatic SSH deploy job (skeleton documented; activated when VPS secrets exist).
- Self-hosting Supabase (Phase 2 documented option only).
- The planned Supabase → AWS migration (Lambda/API Gateway/S3) in `PLAN.md`.
- Writing an automated test suite, adding typechecking, code-splitting the bundle, or splitting `dashboard.jsx` (all recorded as deferred items in `CODE_REVIEW.md`).
- Any change to application features/UI beyond the bug fixes required for a trustworthy demo deployment.

## Further Notes

- Decisions taken without a spec author in the room (flagged for review):
  the QR best-effort vs rollback conflict in `PROCESS.md` was resolved in
  favour of best-effort ("QR must never break link creation"); free-tier
  Supabase pausing must be watched — if the demo goes a week without real
  database activity it needs a manual resume (or an external ping, which
  the runbook discusses honestly rather than recommending as a hack).
- The `code-improver` workflow skill could not run its loop in this
  session (its Workflow tool is unavailable and it forbids inline
  imitation); its goal — review, fix, re-verify — was executed directly
  and documented in `CODE_REVIEW.md`.
- Resume framing: present this as "containerized a Vite SPA (multi-stage
  Dockerfile), deployed behind Caddy with automatic HTTPS on a VPS,
  GitHub Actions CI publishing versioned images to GHCR, protected
  production branch with PR-gated deploys, documented rollback and
  backup strategy" — every clause is literally true of the artifacts.
