-- ============================================================
-- Trimly · Bootstrap schema for a FRESH Supabase project
-- Run: Dashboard → SQL Editor → paste entire file → Run
-- (Existing project? Skip this file, run hardening.sql instead.)
-- ============================================================

-- ---------- Tables ----------

create table if not exists public.urls (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  title        text not null,
  user_id      uuid not null references auth.users (id) on delete cascade,
  original_url text not null,
  custom_url   text,                -- nullable; unique via hardening.sql
  short_url    text not null,       -- unique via hardening.sql
  qr           text                 -- public URL of the stored QR image
);

create table if not exists public.clicks (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  url_id     uuid not null references public.urls (id) on delete cascade,
  city       text,
  country    text,
  device     text
);

-- Speed up the redirect lookup (WHERE short_url/custom_url = X)
create index if not exists urls_short_url_idx  on public.urls (short_url);
create index if not exists urls_custom_url_idx on public.urls (custom_url);
create index if not exists clicks_url_id_idx   on public.clicks (url_id);

-- ---------- Storage buckets ----------

insert into storage.buckets (id, name, public)
values ('qrs', 'qrs', true), ('profile_pic', 'profile_pic', true)
on conflict (id) do nothing;

-- ---------- Next step ----------
-- Run hardening.sql afterwards: unique constraints, RLS policies,
-- and storage access rules.
