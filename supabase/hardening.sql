-- ============================================================
-- Trimly · Hardening: unique constraints, RLS, storage rules
-- Run: Dashboard → SQL Editor → paste entire file → Run
-- Safe to re-run (idempotent).
-- ============================================================

-- ---------- 0. Pre-flight (before the unique indexes) ----------

-- Normalize legacy mixed-case slugs FIRST: lookups are lowercased app-side
-- (src/db/apiUrls.js getLongUrl), so stored slugs must be lowercase too.
update public.urls
set custom_url = lower(custom_url)
where custom_url is not null
  and custom_url <> lower(custom_url);

-- Duplicate detectors — if either query returns rows, resolve them manually
-- (delete or rename the duplicates); otherwise the unique indexes in
-- section 1 will fail to create.
select custom_url, count(*) as dupes
from public.urls
where custom_url is not null
group by custom_url
having count(*) > 1;

select short_url, count(*) as dupes
from public.urls
group by short_url
having count(*) > 1;

-- ---------- 1. Unique constraints ----------
-- App-level checks exist; these are the race-proof backstop.
-- Violations surface to users as "That custom link is already taken".

create unique index if not exists urls_short_url_unique
  on public.urls (short_url);

create unique index if not exists urls_custom_url_unique
  on public.urls (custom_url)
  where custom_url is not null;

-- ---------- 2. Row Level Security: urls ----------

alter table public.urls enable row level security;

-- Owners manage their links
drop policy if exists "urls_select_own" on public.urls;
create policy "urls_select_own" on public.urls
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "urls_insert_own" on public.urls;
create policy "urls_insert_own" on public.urls
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "urls_update_own" on public.urls;
create policy "urls_update_own" on public.urls
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "urls_delete_own" on public.urls;
create policy "urls_delete_own" on public.urls
  for delete to authenticated
  using (auth.uid() = user_id);

-- REQUIRED for redirects: visitors resolve short codes without logging in,
-- so the anon role must read url rows. RLS is row-level only — this exposes
-- all rows' columns to any authenticated API call. Acceptable for this app;
-- for stricter setups see the security-definer option at the bottom.
drop policy if exists "urls_anon_resolve" on public.urls;
create policy "urls_anon_resolve" on public.urls
  for select to anon
  using (true);

-- ---------- 3. Row Level Security: clicks ----------

alter table public.clicks enable row level security;

-- Anyone (logged out) may record a click — the redirect page is public
drop policy if exists "clicks_anon_insert" on public.clicks;
create policy "clicks_anon_insert" on public.clicks
  for insert to anon, authenticated
  with check (true);

-- Only the link's owner may read its analytics
drop policy if exists "clicks_select_own" on public.clicks;
create policy "clicks_select_own" on public.clicks
  for select to authenticated
  using (
    exists (
      select 1 from public.urls
      where urls.id = clicks.url_id
        and urls.user_id = auth.uid()
    )
  );

-- ---------- 4. Storage access (qrs + profile_pic) ----------

drop policy if exists "storage_public_read_assets" on storage.objects;
create policy "storage_public_read_assets" on storage.objects
  for select
  using (bucket_id in ('qrs', 'profile_pic'));

drop policy if exists "storage_auth_write_assets" on storage.objects;
create policy "storage_auth_write_assets" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('qrs', 'profile_pic'));

-- Tighter alternative: per-user folder writes
-- create policy "storage_write_own_folder" on storage.objects
--   for insert to authenticated
--   with check (
--     bucket_id in ('qrs', 'profile_pic')
--     and (storage.foldername(name))[1] = auth.uid()::text
--   );
-- (requires uploading under `${user.id}/...` paths — app change needed)

-- ---------- 5. Verify ----------

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public' and tablename in ('urls', 'clicks')
order by tablename, policyname;

select indexname from pg_indexes
where schemaname = 'public' and tablename = 'urls'
order by indexname;

-- ============================================================
-- OPTIONAL strict redirect lookup (replaces `urls_anon_resolve`):
--
-- create or replace function public.get_long_url(code text)
-- returns table (id uuid, original_url text)
-- language sql stable security definer
-- set search_path = public
-- as $$
--   select id, original_url from public.urls
--   where short_url = lower(code) or custom_url = lower(code)
--   limit 1;
-- $$;
-- revoke all on function public.get_long_url(text) from public;
-- grant execute on function public.get_long_url(text) to anon;
--
-- then: drop policy "urls_anon_resolve" on public.urls;
-- and switch src/db/apiUrls.js getLongUrl() to supabase.rpc(...)
-- ============================================================
