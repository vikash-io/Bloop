-- ITZU Phase B — Stage 1: Idempotent & Atomic Order Request RPC Migration
-- STATUS: Revised for review ONLY — NOT executed or applied yet.
-- Scope:
--   1. Add nullable `idempotency_key uuid` column to `public.orders`.
--   2. Create unique partial index `orders_user_idempotency_uidx` on `(user_id, idempotency_key)`.
--   3. Create `SECURITY INVOKER` function `public.create_order_request(...)` to insert
--      `public.orders` and all `public.order_items` rows in a single atomic transaction.
--   4. Check idempotency retry immediately after identity/key validation before item validation or locking.
--   5. Enforce combined quantity cap (1..10) per `(product_id, variant_id)` inside the RPC.
--   6. Lock referenced `public.products` rows with `FOR SHARE` in deterministic `id ASC` order
--      and reuse the exact same authoritative product snapshot values across header and line items.
--   7. Restrict execution strictly to `service_role` (revoked from `PUBLIC`, `anon`, `authenticated`).
-- Dependencies: Requires Phase A (`supabase/phase4_orders.sql`) applied.
-- Preserves all existing Phase A RLS policies, grants, sequences, and triggers untouched.

-- 1. Add idempotency key column and per-user unique partial index on public.orders
alter table public.orders
  add column if not exists idempotency_key uuid;

create unique index if not exists orders_user_idempotency_uidx
  on public.orders (user_id, idempotency_key)
  where idempotency_key is not null;

-- 2. Atomic single-transaction order creation RPC (SECURITY INVOKER, service_role only)
create or replace function public.create_order_request(
  p_user_id uuid,
  p_idempotency_key uuid,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address_line1 text,
  p_shipping_address_line2 text default '',
  p_shipping_city text default '',
  p_shipping_state text default '',
  p_shipping_postal_code text default '',
  p_shipping_country text default 'India',
  p_customer_notes text default '',
  p_items jsonb default '[]'::jsonb
)
returns table (
  order_id uuid,
  order_number text,
  status text,
  subtotal_amount numeric(12, 2),
  total_amount numeric(12, 2),
  created_at timestamptz,
  created boolean
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_existing public.orders%rowtype;
  v_inserted public.orders%rowtype;
  v_subtotal numeric(12, 2) := 0;
  v_item jsonb;
  v_grouped record;
  v_product record;
  v_product_id uuid;
  v_quantity integer;
  v_unit_price numeric(12, 2);
  v_line_total numeric(12, 2);
  v_item_count integer;
  v_resolved_items jsonb := '[]'::jsonb;
begin
  -- Validate required identity & idempotency parameters first
  if p_user_id is null then
    raise exception 'Customer user_id is required.' using errcode = '22023';
  end if;

  if p_idempotency_key is null then
    raise exception 'Idempotency key is required.' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.profiles pr
    where pr.id = p_user_id
  ) then
    raise exception 'Customer profile not found for user_id %.', p_user_id using errcode = '23503';
  end if;

  -- Early idempotency return before validating items, locking products, or consuming sequences
  select o.*
    into v_existing
  from public.orders o
  where o.user_id = p_user_id
    and o.idempotency_key = p_idempotency_key;

  if found then
    return query
    select
      v_existing.id,
      v_existing.order_number,
      v_existing.status,
      v_existing.subtotal_amount,
      v_existing.total_amount,
      v_existing.created_at,
      false;
    return;
  end if;

  -- Validate non-empty JSON array of line items
  if p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be a JSON array.' using errcode = '22023';
  end if;

  v_item_count := pg_catalog.jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > 50 then
    raise exception 'Order must contain between 1 and 50 line items.' using errcode = '22023';
  end if;

  -- Validate individual item types before grouping
  for v_item in
    select value
    from pg_catalog.jsonb_array_elements(p_items)
  loop
    if v_item is null or pg_catalog.jsonb_typeof(v_item) <> 'object' then
      raise exception 'Each order item must be a JSON object.' using errcode = '22023';
    end if;

    begin
      v_product_id := nullif(pg_catalog.btrim(coalesce(v_item->>'product_id', '')), '')::uuid;
    exception
      when invalid_text_representation then
        raise exception 'Invalid product_id in order items.' using errcode = '22023';
    end;

    if v_product_id is null then
      raise exception 'Each order item requires a valid product_id.' using errcode = '22023';
    end if;

    begin
      v_quantity := (v_item->>'quantity')::integer;
    exception
      when invalid_text_representation or numeric_value_out_of_range then
        raise exception 'Invalid quantity for product %.', v_product_id using errcode = '22023';
    end;

    if v_quantity is null or v_quantity < 1 or v_quantity > 10 then
      raise exception 'Quantity per product line must be between 1 and 10 units.' using errcode = '22023';
    end if;
  end loop;

  -- Pass 1: Aggregate duplicate (product_id, variant_id) lines, enforce combined cap <= 10,
  -- lock product rows FOR SHARE in deterministic id ASC order, and capture one authoritative snapshot.
  for v_grouped in
    select
      pg_catalog.btrim(elem->>'product_id')::uuid as product_id,
      coalesce(nullif(pg_catalog.btrim(coalesce(elem->>'variant_id', '')), ''), 'standard') as variant_id,
      sum((elem->>'quantity')::integer)::integer as combined_quantity,
      max(nullif(pg_catalog.btrim(coalesce(elem->>'variant_name', '')), '')) as variant_name,
      max(nullif(pg_catalog.btrim(coalesce(elem->>'product_slug', '')), '')) as product_slug,
      max(nullif(pg_catalog.btrim(coalesce(elem->>'sku_prefix', '')), '')) as sku_prefix,
      max(nullif(coalesce(elem->>'product_image', ''), '')) as product_image
    from pg_catalog.jsonb_array_elements(p_items) as elem
    group by
      pg_catalog.btrim(elem->>'product_id')::uuid,
      coalesce(nullif(pg_catalog.btrim(coalesce(elem->>'variant_id', '')), ''), 'standard')
    order by
      pg_catalog.btrim(elem->>'product_id')::uuid asc,
      coalesce(nullif(pg_catalog.btrim(coalesce(elem->>'variant_id', '')), ''), 'standard') asc
  loop
    if v_grouped.combined_quantity < 1 or v_grouped.combined_quantity > 10 then
      raise exception 'Combined quantity for product % (variant %) must not exceed 10 units.',
        v_grouped.product_id,
        v_grouped.variant_id
        using errcode = '22023';
    end if;

    -- Lock product row FOR SHARE until transaction finishes to prevent concurrent price/availability drift
    select p.id, p.name, p.slug, p.sku_prefix, p.price, p.availability_status
      into v_product
    from public.products p
    where p.id = v_grouped.product_id
    for share;

    if not found then
      raise exception 'Product % does not exist.', v_grouped.product_id using errcode = '22023';
    end if;

    -- Allow Available, Pre-Order, Coming Soon (and legacy NULL mapped to Coming Soon); reject unavailable/discontinued
    if v_product.availability_status is not null
       and v_product.availability_status not in ('Available', 'Pre-Order', 'Coming Soon') then
      raise exception 'Product "%" is currently not available for order requests (%).',
        v_product.name,
        v_product.availability_status
        using errcode = '22023';
    end if;

    v_unit_price := pg_catalog.round(v_product.price::numeric, 2);
    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Product "%" has an invalid price.', v_product.name using errcode = '22023';
    end if;

    v_line_total := pg_catalog.round(v_unit_price * v_grouped.combined_quantity, 2);
    v_subtotal := v_subtotal + v_line_total;

    v_resolved_items := v_resolved_items || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'product_id', v_product.id,
        'product_name', v_product.name,
        'product_slug', coalesce(v_grouped.product_slug, coalesce(v_product.slug, '')),
        'sku_prefix', coalesce(v_grouped.sku_prefix, coalesce(v_product.sku_prefix, '')),
        'product_image', coalesce(v_grouped.product_image, ''),
        'variant_id', v_grouped.variant_id,
        'variant_name', coalesce(v_grouped.variant_name, 'Standard Edition'),
        'unit_price', v_unit_price,
        'quantity', v_grouped.combined_quantity,
        'line_total', v_line_total
      )
    );
  end loop;

  -- Insert order header (concurrency-safe idempotency via partial unique index)
  insert into public.orders (
    user_id,
    idempotency_key,
    customer_name,
    customer_email,
    customer_phone,
    shipping_address_line1,
    shipping_address_line2,
    shipping_city,
    shipping_state,
    shipping_postal_code,
    shipping_country,
    subtotal_amount,
    total_amount,
    customer_notes
  )
  values (
    p_user_id,
    p_idempotency_key,
    pg_catalog.btrim(coalesce(p_customer_name, '')),
    pg_catalog.btrim(coalesce(p_customer_email, '')),
    pg_catalog.btrim(coalesce(p_customer_phone, '')),
    pg_catalog.btrim(coalesce(p_shipping_address_line1, '')),
    coalesce(p_shipping_address_line2, ''),
    pg_catalog.btrim(coalesce(p_shipping_city, '')),
    pg_catalog.btrim(coalesce(p_shipping_state, '')),
    pg_catalog.btrim(coalesce(p_shipping_postal_code, '')),
    coalesce(nullif(pg_catalog.btrim(coalesce(p_shipping_country, '')), ''), 'India'),
    v_subtotal,
    v_subtotal,
    coalesce(p_customer_notes, '')
  )
  on conflict (user_id, idempotency_key)
    where idempotency_key is not null
  do nothing
  returning *
    into v_inserted;

  -- If a concurrent duplicate request committed first, return that existing order
  if not found then
    select o.*
      into v_existing
    from public.orders o
    where o.user_id = p_user_id
      and o.idempotency_key = p_idempotency_key;

    if not found then
      raise exception 'Unable to resolve idempotent order record.' using errcode = 'P0001';
    end if;

    return query
    select
      v_existing.id,
      v_existing.order_number,
      v_existing.status,
      v_existing.subtotal_amount,
      v_existing.total_amount,
      v_existing.created_at,
      false;
    return;
  end if;

  -- Pass 2: Insert all immutable order_items from the exact locked Pass 1 snapshots
  insert into public.order_items (
    order_id,
    product_id,
    product_name,
    product_slug,
    sku_prefix,
    product_image,
    variant_id,
    variant_name,
    unit_price,
    quantity,
    line_total
  )
  select
    v_inserted.id,
    (item->>'product_id')::uuid,
    item->>'product_name',
    item->>'product_slug',
    item->>'sku_prefix',
    item->>'product_image',
    item->>'variant_id',
    item->>'variant_name',
    (item->>'unit_price')::numeric(12, 2),
    (item->>'quantity')::integer,
    (item->>'line_total')::numeric(12, 2)
  from pg_catalog.jsonb_array_elements(v_resolved_items) as item;

  return query
  select
    v_inserted.id,
    v_inserted.order_number,
    v_inserted.status,
    v_inserted.subtotal_amount,
    v_inserted.total_amount,
    v_inserted.created_at,
    true;
end;
$$;

-- 3. Restrict RPC execution strictly to service_role
revoke all on function public.create_order_request(
  uuid, uuid, text, text, text, text, text, text, text, text, text, text, jsonb
) from public, anon, authenticated;

grant execute on function public.create_order_request(
  uuid, uuid, text, text, text, text, text, text, text, text, text, text, jsonb
) to service_role;
