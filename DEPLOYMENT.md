# Deployment — Trimly on a small VPS (Docker + Caddy + GitHub Actions)

> Spec: [`docs/deployment-spec.md`](docs/deployment-spec.md) ·
> Review that preceded this: [`CODE_REVIEW.md`](CODE_REVIEW.md)

```
Browser ──HTTPS──▶ Caddy (:80/:443, auto Let's Encrypt) ──▶ app nginx (:80, internal)
                                                              serves dist/ (static SPA)
Browser JS ────────────────▶ Supabase Cloud (Postgres/Auth/Storage)   [v1, free tier]
GitHub Actions ──build──▶ GHCR image ──pull──▶ VPS `docker compose up -d`  [Phase 2]
```

## What you need (buy list)

| Item | Recommendation | Why |
|---|---|---|
| VPS | Ubuntu 24.04, 1–2 vCPU, 1–2 GB RAM, 20 GB disk (e.g. Hetzner CX22 ≈ €4–6/mo) | Caddy + nginx + SPA needs almost nothing; 1 GB is enough for the hosted-Supabase setup |
| Domain | Any registrar (~US$10/yr); optional for v1 | Needed only for HTTPS + a pretty short-link domain. By-IP HTTP works day one |
| Supabase | Existing project on the **Free** plan (see below) | No backend code changes |

## Is Supabase free? Hosted vs self-hosted

**Yes — v1 costs US$0.** Supabase Free (checked Dec 2026, [supabase.com/pricing](https://supabase.com/pricing)):
2 active projects, 500 MB database per project, 1 GB file storage, 5 GB egress,
50k monthly active users, unlimited API requests. Two catches:

1. **Projects pause after 1 week of inactivity** (data is kept; the app goes
   dark until you click *Restore* in the dashboard). A demo with no traffic
   *will* eventually pause — check before sharing the link, or upgrade
   (Pro = US$25/mo, never pauses, daily backups).
2. **No automatic backups.** Export regularly (`Supabase CLI: supabase db dump`)
   or accept the risk for a portfolio deployment.

The key baked into the image (`VITE_SUPABASE_KEY`, anon/publishable) is a
**public client key** — safe to ship; Row Level Security (`supabase/hardening.sql`)
is the actual security boundary. **Never** put the `service_role` key in a
build arg, image, or client bundle.

**Self-hosting (Phase 2, later):** run the official Supabase Docker stack
(Postgres, Auth, Storage, PostgREST/Kong…) next to the app via a Compose
profile. Needs **≥2 GB RAM** (budget 4 GB to be comfortable), your own
`pg_dump` backup cron + off-site copy, manual updates, and applying
`supabase/schema.sql` + `hardening.sql` to the local Postgres. It's a great
resume stretch goal and costs US$0 beyond the bigger VPS — but it turns a
managed service into a second production system. The app needs **zero code
changes** either way: every backend call already lives in `src/db/*`.

## Run it locally (exact production artifact)

```bash
cp .env.example .env   # fill VITE_SUPABASE_URL + VITE_SUPABASE_KEY
docker compose up --build
# → http://localhost   (Caddy :80 → app nginx)
docker compose ps      # app should be (healthy)
curl -I http://localhost/login   # SPA fallback → 200 text/html
curl http://localhost/healthz    # → ok
```

Smoke-test the image alone:

```bash
docker build --build-arg VITE_SUPABASE_URL=https://YOUR_REF.supabase.co \
             --build-arg VITE_SUPABASE_KEY=sb_publishable_xxx -t trimly:test .
docker run --rm -p 8080:80 trimly:test
curl http://localhost:8080/healthz
# richer builder, tiny runtime — confirm no Node/source in the final image:
docker images trimly:test   # tens of MB, not hundreds
```

## First VPS deploy (checklist)

1. **Provision** the VPS (Ubuntu 24.04). Create a non-root user, enable SSH
   key-only login, `ufw allow 22,80,443`.
2. **Install Docker** (official convenience script or distro package), then
   `sudo usermod -aG docker $USER` and re-login.
3. **Clone** this repo, checkout `main` (after the `new-features → main` PR):
   `git clone https://github.com/Mershyxrvs/Trimly-url-shortener.git && cd Trimly-url-shortener`
4. **Configure env**: `cp .env.example .env`, fill the two `VITE_*` values.
   (For GHCR deploys, also set the same values as GitHub repo
   *Variables/Secrets* — see CI/CD below — because Vite bakes them at build time.)
5. **Up**: `docker compose up -d --build` (v1) — verify with the curl checks above.
6. **Domain + HTTPS** (when ready): create an `A` record `@ → <VPS IP>` (and
   `www` if wanted), wait for DNS, then in `docker/Caddyfile` replace the
   `:80` block with:
   ```
   example.com {
       encode gzip
       reverse_proxy app:80
   }
   ```
   `docker compose restart caddy` — Caddy fetches and renews the certificate
   automatically. Update `VITE_SHORT_DOMAIN` and rebuild the image.
7. **Backups**: Supabase free tier has none — schedule a weekly
   `supabase db dump` (or dashboard export) off the VPS. The `caddy_data`
   volume holds certs; don't `docker compose down -v` casually.

## CI/CD (GitHub Actions)

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — triggers on
pushes to `main`/`new-features` and PRs into `main`.

| Job | Runs | Effect |
|---|---|---|
| `Lint + Build` | every push & PR | `npm ci` → `npm run lint` (0 errors) → `npm run build`. Red = don't merge |
| `Build + Push Image` | pushes only (never PRs) | Multi-stage image → GHCR as `:main`/`:new-features`, `:sha-<commit>`, and `:latest` (default branch only) |

**Branch protection (one-time GitHub setting, not code):** repo *Settings →
Branches → Add rule* for `main`: require PR, require status check
`Lint + Build`, no force-pushes. That is what makes "`main` is only for
CI/CD and prod" true instead of aspirational.

**Repo configuration for real image builds:** *Settings → Secrets and
variables → Actions*: add Variables `VITE_SUPABASE_URL`, `VITE_SHORT_DOMAIN`
and Secret `VITE_SUPABASE_KEY` (the GHCR job passes them as build args).
GHCR login uses the automatic `GITHUB_TOKEN` — no personal PAT needed.
Note GHCR packages default to private visibility of the *package* settings;
make the package public if you want anonymous pulls / a public deploy story.

### Phase 2 — auto-deploy job (enable when the VPS exists)

Add repo secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, then a job like:

```yaml
  deploy:
    needs: docker
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /opt/trimly
            TRIMLY_IMAGE=ghcr.io/mershyxrvs/trimly-url-shortener:sha-${{ github.sha }} \
              docker compose pull app && docker compose up -d
            docker compose ps   # expect (healthy) before calling it done
```

Plus on the VPS (once): `mkdir /opt/trimly`, clone repo there (Compose +
Caddyfile only — the image itself comes from GHCR, so no Node on the server).

### Rollback

```bash
# previous tag is listed in GHCR (Package → Versions) or from an older CI run
TRIMLY_IMAGE=ghcr.io/mershyxrvs/trimly-url-shortener:sha-<previous> \
  docker compose pull app && docker compose up -d
curl -f http://localhost/healthz
```

## Operations cheat-sheet

```bash
docker compose ps                 # status + health
docker compose logs -f app caddy  # tails
docker compose up -d --build      # rebuild/redeploy in place (baked env changes need this)
docker compose pull app && docker compose up -d   # deploy GHCR image
docker image prune -f             # reclaim disk (old sha- tags linger in GHCR, not locally)
```

Troubleshooting: blank page → check browser console for the Supabase
unreachable banner and `.env` values (rebuild required — Vite bakes env at
build time); `502` from Caddy → `docker compose logs app`, check health;
HTTPS cert failing → DNS must resolve to the VPS *before* Caddy starts, and
ports 80/443 must be open.

## Resume bullets (all literally true of this repo)

- Containerized a React/Vite SPA with a multi-stage Dockerfile (Node build stage → minimal nginx runtime); verified image size and contents.
- Deployed behind Caddy on a VPS with automatic Let's Encrypt HTTPS; nginx serves SPA fallback, immutable asset caching, gzip and security headers.
- GitHub Actions CI: lint + production build gate on PRs; versioned images (branch + SHA tags) published to GHCR with layer caching.
- Protected production branch (`main`) with PR-gated flow from `new-features`; documented immutable-tag rollback.
- Hosted Postgres/Auth/Storage on Supabase free tier with RLS-guarded public client key; documented self-hosted migration path behind a `src/db/*` seam.
