-- Run this SQL in your Supabase project's SQL Editor (applied via migration create_support_requests)
-- to enable persistent write-only public support form submissions from /support.

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  product_slug text not null default 'general',
  topic text not null check (char_length(trim(topic)) between 1 and 120),
  message text not null check (char_length(trim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.support_requests enable row level security;

revoke all on table public.support_requests from anon, authenticated;
grant insert on table public.support_requests to anon, authenticated;

create policy "Allow public support submissions"
  on public.support_requests
  for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 1 and 120
    and char_length(trim(email)) between 3 and 254
    and char_length(trim(topic)) between 1 and 120
    and char_length(trim(message)) between 1 and 2000
  );
