-- BLOOP Phase 3: Persist Full Storefront Product Content on public.products
-- Preserves existing id, name, price columns, existing rows, RLS policies, and Phase 1/2 grants.
-- Adds nullable columns for storefront fields so no Admin input is ever silently discarded.

alter table public.products
  add column if not exists slug text,
  add column if not exists sku_prefix text,
  add column if not exists category text,
  add column if not exists availability_status text,
  add column if not exists tagline text,
  add column if not exists short_description text,
  add column if not exists full_description text,
  add column if not exists highlights jsonb,
  add column if not exists features jsonb,
  add column if not exists in_the_box jsonb,
  add column if not exists specifications jsonb,
  add column if not exists additional_information text,
  add column if not exists variants jsonb,
  add column if not exists updated_at timestamptz not null default now();

-- Data integrity checks without altering existing rows
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'products_availability_status_check'
  ) then
    alter table public.products
      add constraint products_availability_status_check
      check (
        availability_status is null
        or availability_status in ('Available', 'Coming Soon', 'Pre-Order')
      );
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'products_highlights_array_check'
  ) then
    alter table public.products
      add constraint products_highlights_array_check
      check (highlights is null or jsonb_typeof(highlights) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'products_features_array_check'
  ) then
    alter table public.products
      add constraint products_features_array_check
      check (features is null or jsonb_typeof(features) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'products_in_the_box_array_check'
  ) then
    alter table public.products
      add constraint products_in_the_box_array_check
      check (in_the_box is null or jsonb_typeof(in_the_box) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'products_specifications_array_check'
  ) then
    alter table public.products
      add constraint products_specifications_array_check
      check (specifications is null or jsonb_typeof(specifications) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'products_variants_array_check'
  ) then
    alter table public.products
      add constraint products_variants_array_check
      check (variants is null or jsonb_typeof(variants) = 'array');
  end if;
end $$;

-- Unique index on non-null product slugs for deterministic routing
create unique index if not exists products_slug_uidx
  on public.products (slug)
  where (slug is not null);

-- Keep updated_at current on product updates
create or replace function private.touch_products_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.touch_products_updated_at() from public, anon;
grant execute on function private.touch_products_updated_at() to authenticated;

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row
  execute function private.touch_products_updated_at();
