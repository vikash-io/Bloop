-- BLOOP Phase 1 Minimal Admin RLS Migration
-- STATUS: Prepared locally — NOT executed or applied yet.
-- Scope:
--   1. Admin helper function inside non-exposed `private` schema
--   2. Least-privilege table grants + admin CRUD RLS on `public.products`
--   3. Admin read-only RLS policy on `public.profiles` (preserves customer isolation & triggers)
--   4. Admin SELECT grant + read-only RLS policy on `public.support_requests`
-- Contains ZERO future tables (orders, product_media, site_content, store_settings)
-- and ZERO destructive table/data modifications.

-- 1. Non-exposed schema & security-definer admin helper
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- 2. Enforce least-privilege table grants on public.products (preserve public SELECT)
revoke all on table public.products from anon, authenticated;
grant select on table public.products to anon;
grant select, insert, update, delete on table public.products to authenticated;

-- 3. Admin CRUD RLS policies on public.products (existing "Public can view products" SELECT preserved)
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using ((select private.is_admin()));

-- 4. Admin read-only access to customer profiles (existing self-SELECT/UPDATE & role triggers preserved)
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using ((select private.is_admin()));

-- 5. Grant SELECT to authenticated and allow verified admins to read support_requests
--    (existing public/anon INSERT grant and policy remain untouched)
grant select on table public.support_requests to authenticated;

drop policy if exists "Admins can read support requests" on public.support_requests;
create policy "Admins can read support requests"
  on public.support_requests
  for select
  to authenticated
  using ((select private.is_admin()));
