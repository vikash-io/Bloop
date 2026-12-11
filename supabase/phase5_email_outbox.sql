-- ITZU Phase 5 — Stage 1: Transactional Email Outbox & Shipping Tracking Migration
-- STATUS: Prepared for review ONLY — NOT executed or applied yet.
-- Scope:
--   1. Add optional shipping tracking columns (`shipping_carrier`, `tracking_number`, `tracking_url`)
--      to `public.orders` and grant `authenticated` (admin RLS-gated) column-level UPDATE on them.
--   2. Create `public.order_email_logs` as a transactional outbox with `(order_id, event_type)`
--      uniqueness, retry metadata (`attempts`, `next_attempt_at`), and stale-lease recovery support.
--   3. Enable RLS on `public.order_email_logs`: NO anon or customer access; Admin `SELECT` via
--      `private.is_admin()`; `service_role` restricted to `SELECT, INSERT, UPDATE` only.
--   4. Add `AFTER INSERT OR UPDATE OF status` trigger `private.enqueue_order_email_outbox()` on
--      `public.orders` so every order creation, admin status transition, and customer cancellation
--      enqueues its outbox event atomically inside the SAME database transaction.
--   5. Add `service_role`-only `SECURITY INVOKER` `public.claim_order_email_outbox(...)` using
--      `FOR UPDATE SKIP LOCKED` for safe concurrent worker claiming and stale `'sending'` recovery.
-- Dependencies: Requires Phase A (`phase4_orders.sql`) and `private.is_admin()`.
-- Preserves all existing `create_order_request`, `cancel_customer_order`, RLS policies, and data.

-- 1. Optional shipping tracking columns on public.orders
alter table public.orders
  add column if not exists shipping_carrier text not null default '',
  add column if not exists tracking_number text not null default '',
  add column if not exists tracking_url text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_shipping_carrier_len_check'
  ) then
    alter table public.orders
      add constraint orders_shipping_carrier_len_check
      check (char_length(shipping_carrier) <= 100);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'orders_tracking_number_len_check'
  ) then
    alter table public.orders
      add constraint orders_tracking_number_len_check
      check (char_length(tracking_number) <= 120);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'orders_tracking_url_check'
  ) then
    alter table public.orders
      add constraint orders_tracking_url_check
      check (
        char_length(tracking_url) <= 500
        and (tracking_url = '' or tracking_url ~* '^https?://')
      );
  end if;
end $$;

-- Allow RLS-verified Admins to update tracking details alongside status & admin_notes
grant update (shipping_carrier, tracking_number, tracking_url)
  on table public.orders
  to authenticated;

-- 2. Create public.order_email_logs transactional outbox table
create table if not exists public.order_email_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_type text not null check (
    event_type in (
      'order_pending',
      'order_confirmed',
      'order_processing',
      'order_shipped',
      'order_delivered',
      'order_cancelled'
    )
  ),
  recipient_email text not null check (
    char_length(trim(recipient_email)) between 3 and 254
  ),
  status text not null default 'pending' check (
    status in ('pending', 'sending', 'sent', 'failed')
  ),
  attempts integer not null default 0 check (attempts >= 0),
  provider_message_id text check (
    provider_message_id is null or char_length(provider_message_id) <= 200
  ),
  error_message text check (
    error_message is null or char_length(error_message) <= 1000
  ),
  next_attempt_at timestamptz default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint order_email_logs_order_event_uidx unique (order_id, event_type)
);

-- Indexes for worker polling, stale 'sending' recovery, and admin detail view
create index if not exists order_email_logs_claim_idx
  on public.order_email_logs (status, next_attempt_at, created_at)
  where status in ('pending', 'failed', 'sending');

create index if not exists order_email_logs_order_created_idx
  on public.order_email_logs (order_id, created_at desc);

-- 3. Keep updated_at current on public.order_email_logs (SECURITY INVOKER)
create or replace function private.touch_order_email_logs_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.touch_order_email_logs_updated_at()
  from public, anon, authenticated;
grant execute on function private.touch_order_email_logs_updated_at()
  to service_role;

drop trigger if exists set_order_email_logs_updated_at on public.order_email_logs;
create trigger set_order_email_logs_updated_at
  before update on public.order_email_logs
  for each row
  execute function private.touch_order_email_logs_updated_at();

-- 4. Enable RLS & enforce strict least-privilege grants on public.order_email_logs
alter table public.order_email_logs enable row level security;

revoke all on table public.order_email_logs
  from public, anon, authenticated, service_role;

grant select on table public.order_email_logs to authenticated;
grant select, insert, update on table public.order_email_logs to service_role;

drop policy if exists "Admins can view order email logs" on public.order_email_logs;
create policy "Admins can view order email logs"
  on public.order_email_logs
  for select
  to authenticated
  using ((select private.is_admin()));

-- 5. Transactional outbox trigger on public.orders
--    Runs as minimal SECURITY DEFINER in non-exposed `private` schema because
--    authenticated admins update `public.orders` without holding direct INSERT
--    privileges on `public.order_email_logs`.
--    Only fires on INSERT or when `NEW.status IS DISTINCT FROM OLD.status`;
--    editing `admin_notes` or shipping fields alone never triggers an email.
create or replace function private.enqueue_order_email_outbox()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_type text;
begin
  if tg_op = 'UPDATE' and not (new.status is distinct from old.status) then
    return new;
  end if;

  v_event_type := case new.status
    when 'pending' then 'order_pending'
    when 'confirmed' then 'order_confirmed'
    when 'processing' then 'order_processing'
    when 'shipped' then 'order_shipped'
    when 'delivered' then 'order_delivered'
    when 'cancelled' then 'order_cancelled'
    else null -- e.g. 'under_review' does not send a customer email
  end;

  if v_event_type is null then
    return new;
  end if;

  insert into public.order_email_logs (
    order_id,
    event_type,
    recipient_email,
    status,
    next_attempt_at
  )
  values (
    new.id,
    v_event_type,
    new.customer_email,
    'pending',
    now()
  )
  on conflict (order_id, event_type) do nothing;

  return new;
end;
$$;

revoke all on function private.enqueue_order_email_outbox()
  from public, anon, authenticated, service_role;

drop trigger if exists enqueue_order_email_on_insert on public.orders;
create trigger enqueue_order_email_on_insert
  after insert on public.orders
  for each row
  execute function private.enqueue_order_email_outbox();

drop trigger if exists enqueue_order_email_on_status_change on public.orders;
create trigger enqueue_order_email_on_status_change
  after update of status on public.orders
  for each row
  when (new.status is distinct from old.status)
  execute function private.enqueue_order_email_outbox();

-- 6. Safe outbox claiming & stale-'sending' recovery RPC (SECURITY INVOKER, service_role only)
create or replace function public.claim_order_email_outbox(
  p_limit integer default 10,
  p_stale_after_minutes integer default 5,
  p_order_id uuid default null,
  p_max_attempts integer default 5
)
returns table (
  id uuid,
  order_id uuid,
  event_type text,
  recipient_email text,
  status text,
  attempts integer,
  created_at timestamptz
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 50));
  v_stale_mins integer := greatest(1, least(coalesce(p_stale_after_minutes, 5), 60));
  v_max_attempts integer := greatest(1, least(coalesce(p_max_attempts, 5), 10));
begin
  return query
  with candidates as (
    select l.id
    from public.order_email_logs l
    where (p_order_id is null or l.order_id = p_order_id)
      and l.attempts < v_max_attempts
      and (
        (
          l.status = 'pending'
          and (l.next_attempt_at is null or l.next_attempt_at <= pg_catalog.now())
        )
        or (
          l.status = 'failed'
          and (l.next_attempt_at is null or l.next_attempt_at <= pg_catalog.now())
        )
        or (
          l.status = 'sending'
          and l.updated_at <= (pg_catalog.now() - pg_catalog.make_interval(mins => v_stale_mins))
        )
      )
    order by l.created_at asc
    limit v_limit
    for update skip locked
  )
  update public.order_email_logs l
     set status = 'sending',
         attempts = l.attempts + 1,
         next_attempt_at = pg_catalog.now() + interval '5 minutes',
         error_message = null
    from candidates c
   where l.id = c.id
  returning
    l.id,
    l.order_id,
    l.event_type,
    l.recipient_email,
    l.status,
    l.attempts,
    l.created_at;
end;
$$;

revoke all on function public.claim_order_email_outbox(integer, integer, uuid, integer)
  from public, anon, authenticated;
grant execute on function public.claim_order_email_outbox(integer, integer, uuid, integer)
  to service_role;
