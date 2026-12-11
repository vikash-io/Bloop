-- BLOOP Phase 2: Product Media Metadata Table & Supabase Storage Bucket
-- STATUS: Prepared locally — NOT executed or applied yet.
-- Dependencies: Requires Phase 1 migration (`private.is_admin()`, `public.products`) to be applied first.
-- Preserves all Phase 1 policies, profile triggers, and customer isolation.
-- Contains ZERO destructive changes to existing tables, products, profiles, triggers, or policies.

-- 1. Create public.product_media table
create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null unique check (char_length(trim(storage_path)) > 0),
  public_url text not null check (char_length(trim(public_url)) > 0),
  alt_text text not null default '' check (char_length(alt_text) <= 300),
  is_primary boolean not null default false,
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now()
);

-- 2. Indexes for FK lookups, gallery sorting, and single-primary-per-product invariant
create index if not exists product_media_product_order_idx
  on public.product_media (product_id, display_order, created_at);

create unique index if not exists product_media_one_primary_idx
  on public.product_media (product_id)
  where (is_primary = true);

-- 3. Atomic single-primary enforcement trigger inside non-exposed `private` schema
create or replace function private.sync_single_primary_product_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_primary then
    perform pg_advisory_xact_lock(hashtext(new.product_id::text));
    update public.product_media
    set is_primary = false
    where product_id = new.product_id
      and id is distinct from new.id
      and is_primary = true;
  end if;
  return new;
end;
$$;

revoke all on function private.sync_single_primary_product_media() from public, anon;
grant execute on function private.sync_single_primary_product_media() to authenticated;

drop trigger if exists ensure_single_primary_product_media on public.product_media;
create trigger ensure_single_primary_product_media
  before insert or update of product_id, is_primary
  on public.product_media
  for each row
  when (new.is_primary = true)
  execute function private.sync_single_primary_product_media();

-- 4. Enable RLS and enforce least-privilege table grants
alter table public.product_media enable row level security;

revoke all on table public.product_media from public, anon, authenticated;
grant select on table public.product_media to anon;
grant select, insert, update, delete on table public.product_media to authenticated;

-- 5. Row-Level Security policies for public.product_media
drop policy if exists "Public can view product media" on public.product_media;
create policy "Public can view product media"
  on public.product_media
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_id
    )
  );

drop policy if exists "Admins can insert product media" on public.product_media;
create policy "Admins can insert product media"
  on public.product_media
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins can update product media" on public.product_media;
create policy "Admins can update product media"
  on public.product_media
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins can delete product media" on public.product_media;
create policy "Admins can delete product media"
  on public.product_media
  for delete
  to authenticated
  using ((select private.is_admin()));

-- 6. Create public Supabase Storage bucket for product images (5 MB limit, raster images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-media',
  'product-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 7. Storage RLS policies on storage.objects for bucket 'product-media'
drop policy if exists "Public can view product media files" on storage.objects;
create policy "Public can view product media files"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-media');

drop policy if exists "Admins can upload product media files" on storage.objects;
create policy "Admins can upload product media files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-media'
    and (select private.is_admin())
  );

drop policy if exists "Admins can update product media files" on storage.objects;
create policy "Admins can update product media files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-media'
    and (select private.is_admin())
  )
  with check (
    bucket_id = 'product-media'
    and (select private.is_admin())
  );

drop policy if exists "Admins can delete product media files" on storage.objects;
create policy "Admins can delete product media files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-media'
    and (select private.is_admin())
  );
