# syntax=docker/dockerfile:1

# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 — deps + build (heavy, disposable)
# The full Node toolchain, devDependencies and source live ONLY here.
# Nothing from this stage reaches the final image except the built `dist/`.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies first (layer-cached unless the lockfile changes).
# `npm ci` installs exactly what package-lock.json pins, incl. devDeps
# (vite, tailwind...) which are required to build but must not ship.
COPY package.json package-lock.json ./
RUN npm ci

# Vite inlines VITE_* vars at build time — this is a static SPA, so each
# environment needs its own build. The anon/publishable key is safe to bake
# in (it is a public client key, protected by Supabase RLS); never pass
# service-role keys here.
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_KEY=""
ARG VITE_SHORT_DOMAIN=""
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_KEY=$VITE_SUPABASE_KEY \
    VITE_SHORT_DOMAIN=$VITE_SHORT_DOMAIN

COPY . .
RUN npm run build

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 — runtime (minimal, ~10s of MB)
# nginx:alpine serving the static bundle only. No Node, no node_modules,
# no source — the builder stage above is discarded entirely.
# ─────────────────────────────────────────────────────────────────────────────
FROM nginx:1.29-alpine AS runtime

# Pull patched Alpine OS packages (Trivy HIGH/CRITICAL gate in CI) — the
# published base image lags the Alpine security repos by weeks.
# Cache/index cleanup in the same layer keeps the upgrade from bloating the image.
RUN apk update && apk upgrade --no-cache && rm -rf /var/cache/apk/*

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
