-- ITZU Phase B — Customer-Initiated Order Cancellation Migration
-- STATUS: Prepared for review ONLY — NOT executed or applied yet.
-- Scope:
--   1. Grant `service_role` column-level `UPDATE (status)` ONLY on `public.orders`
--      (preserves all restrictions on `admin_notes`, totals, items, and customer snapshots).
--   2. Grant `service_role` `EXECUTE` on `private.touch_orders_updated_at()` so
--      `set_orders_updated_at` updates `updated_at` automatically on cancellation.
--   3. Create `SECURITY INVOKER` function `public.cancel_customer_order(p_order_id uuid, p_user_id uuid)`
--      that atomically transitions `status` from `'pending'` to `'cancelled'` for the
--      owning customer and distinguishes `not_found` (404) from `not_pending` (409).
--   4. Restrict `EXECUTE` strictly to `service_role` (revoked from `PUBLIC`, `anon`, `authenticated`).
-- Dependencies: Requires Phase A (`phase4_orders.sql`) applied.

grant update (status) on table public.orders to service_role;
grant execute on function private.touch_orders_updated_at() to service_role;

create or replace function public.cancel_customer_order(
  p_order_id uuid,
  p_user_id uuid
)
returns table (
  cancelled boolean,
  reason text,
  order_id uuid,
  order_number text,
  status text,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_updated public.orders%rowtype;
  v_existing public.orders%rowtype;
begin
  if p_order_id is null or p_user_id is null then
    raise exception 'order_id and user_id are required.' using errcode = '22023';
  end if;

  -- Atomic conditional update: acquires row-level lock and succeeds ONLY if status = 'pending'
  update public.orders o
     set status = 'cancelled'
   where o.id = p_order_id
     and o.user_id = p_user_id
     and o.status = 'pending'
  returning o.*
    into v_updated;

  if found then
    return query
    select
      true,
      'cancelled'::text,
      v_updated.id,
      v_updated.order_number,
      v_updated.status,
      v_updated.updated_at;
    return;
  end if;

  -- Distinguish non-owned / non-existent order (404) from already-progressed / cancelled order (409)
  select o.*
    into v_existing
  from public.orders o
  where o.id = p_order_id
    and o.user_id = p_user_id;

  if not found then
    return query
    select
      false,
      'not_found'::text,
      null::uuid,
      null::text,
      null::text,
      null::timestamptz;
    return;
  end if;

  return query
  select
    false,
    'not_pending'::text,
    v_existing.id,
    v_existing.order_number,
    v_existing.status,
    v_existing.updated_at;
end;
$$;

revoke all on function public.cancel_customer_order(uuid, uuid)
  from public, anon, authenticated;

grant execute on function public.cancel_customer_order(uuid, uuid)
  to service_role;
