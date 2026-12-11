-- ITZU Phase A: Secure Orders & Order Items Database Migration
-- STATUS: Revised for review ONLY — NOT executed or applied yet.
-- Scope:
--   1. Create `public.orders` and `public.order_items` for manual confirmation order requests (no payment gateway).
--   2. Preserve immutable product/variant/price snapshots on `order_items` with fixed `numeric(12, 2)` currency precision.
--   3. Generate non-truncating, sequence-backed `ITZ-YYYYMMDD-NNNNN` order numbers (`01001`..`99999`, `100000`+).
--   4. Create indexes for customer order history, admin filtering, and foreign keys.
--   5. Enforce least-privilege grants (`service_role` SELECT + INSERT only; NO direct customer INSERT/UPDATE/DELETE; Admin UPDATE restricted to `status` and `admin_notes`) & strict RLS via `private.is_admin()`.
-- Dependencies: Requires existing `private` schema, `public.profiles`, `public.products`, and `private.is_admin()`.
-- Preserves all existing tables, triggers, functions, grants, and policies untouched.

-- 1. Private sequence and non-truncating formatter for human-readable order numbers (non-exposed schema)
create sequence if not exists private.order_number_seq
  as bigint
  start with 1001
  increment by 1
  no minvalue
  no maxvalue
  cache 1;

revoke all on sequence private.order_number_seq from public, anon, authenticated;
grant usage on schema private to service_role;
grant usage, select on sequence private.order_number_seq to service_role;

create or replace function private.next_order_number()
returns text
language plpgsql
set search_path = ''
as $$
declare
  seq_val bigint;
begin
  seq_val := nextval('private.order_number_seq');
  return 'ITZ-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' ||
    case
      when seq_val < 100000 then lpad(seq_val::text, 5, '0')
      else seq_val::text
    end;
end;
$$;

revoke all on function private.next_order_number() from public, anon, authenticated;
grant execute on function private.next_order_number() to service_role;

-- 2. Create public.orders table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default private.next_order_number()
    check (char_length(trim(order_number)) between 6 and 40),
  user_id uuid not null references public.profiles(id) on delete restrict,

  -- Customer contact snapshot
  customer_name text not null check (char_length(trim(customer_name)) between 1 and 120),
  customer_email text not null check (char_length(trim(customer_email)) between 3 and 254),
  customer_phone text not null check (char_length(trim(customer_phone)) between 7 and 24),

  -- Delivery address snapshot
  shipping_address_line1 text not null check (char_length(trim(shipping_address_line1)) between 1 and 240),
  shipping_address_line2 text not null default '' check (char_length(shipping_address_line2) <= 240),
  shipping_city text not null check (char_length(trim(shipping_city)) between 1 and 100),
  shipping_state text not null check (char_length(trim(shipping_state)) between 1 and 100),
  shipping_postal_code text not null check (char_length(trim(shipping_postal_code)) between 3 and 20),
  shipping_country text not null default 'India' check (char_length(trim(shipping_country)) between 1 and 80),

  -- Server-computed monetary totals (INR, fixed 2-decimal precision matching currency snapshots)
  subtotal_amount numeric(12, 2) not null check (subtotal_amount >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0 and total_amount >= subtotal_amount),

  -- Order request status & manual coordination notes
  status text not null default 'pending' check (
    status in (
      'pending',
      'under_review',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled'
    )
  ),
  customer_notes text not null default '' check (char_length(customer_notes) <= 1000),
  admin_notes text not null default '' check (char_length(admin_notes) <= 1000),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Create public.order_items table (immutable historical product snapshots)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,

  -- Product, variant, and pricing snapshots at order creation
  product_name text not null check (char_length(trim(product_name)) between 1 and 140),
  product_slug text not null default '' check (char_length(product_slug) <= 140),
  sku_prefix text not null default '' check (char_length(sku_prefix) <= 32),
  product_image text not null default '' check (char_length(product_image) <= 500),
  variant_id text not null default 'standard' check (char_length(trim(variant_id)) between 1 and 60),
  variant_name text not null default 'Standard Edition' check (char_length(trim(variant_name)) between 1 and 100),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 50),
  line_total numeric(12, 2) not null check (line_total >= 0 and line_total = unit_price * quantity),

  created_at timestamptz not null default now()
);

-- 4. Indexes for customer order history, admin listing/filtering, and FK lookups
create index if not exists orders_user_created_idx
  on public.orders (user_id, created_at desc);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

create index if not exists orders_created_idx
  on public.orders (created_at desc);

create index if not exists order_items_order_created_idx
  on public.order_items (order_id, created_at asc);

create index if not exists order_items_product_id_idx
  on public.order_items (product_id);

-- 5. Keep updated_at current on public.orders modifications (SECURITY INVOKER)
create or replace function private.touch_orders_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.touch_orders_updated_at() from public, anon, service_role;
grant execute on function private.touch_orders_updated_at() to authenticated;

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
  before update on public.orders
  for each row
  execute function private.touch_orders_updated_at();

-- 6. Enable RLS & enforce strict least-privilege grants
--    Notice: NO direct INSERT or DELETE grants are issued to anon or authenticated.
--    Only SELECT is granted to authenticated on orders/order_items, plus column-restricted UPDATE (status, admin_notes)
--    on orders for verified Admins (`updated_at` is maintained automatically by `set_orders_updated_at`).
--    `service_role` is explicitly revoked of default table privileges (UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER)
--    and granted ONLY SELECT and INSERT on both tables for server-side order creation.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on table public.orders from public, anon, authenticated, service_role;
revoke all on table public.order_items from public, anon, authenticated, service_role;

grant select on table public.orders to authenticated;
grant update (status, admin_notes) on table public.orders to authenticated;
grant select on table public.order_items to authenticated;

grant select, insert on table public.orders to service_role;
grant select, insert on table public.order_items to service_role;

-- 7. Row-Level Security policies for public.orders
drop policy if exists "Customers can view own orders" on public.orders;
create policy "Customers can view own orders"
  on public.orders
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins can view all orders" on public.orders;
create policy "Admins can view all orders"
  on public.orders
  for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "Admins can update order status and notes" on public.orders;
create policy "Admins can update order status and notes"
  on public.orders
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 8. Row-Level Security policies for public.order_items
drop policy if exists "Customers can view own order items" on public.order_items;
create policy "Customers can view own order items"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can view all order items" on public.order_items;
create policy "Admins can view all order items"
  on public.order_items
  for select
  to authenticated
  using ((select private.is_admin()));
