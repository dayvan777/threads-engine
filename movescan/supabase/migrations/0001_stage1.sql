-- MOVESCAN stage 1: AI scan, waitlist, provider interest, admin.
-- Every table has RLS on and NO policies: only the service role (server) reads/writes.

create extension if not exists pgcrypto;

create table public.scans (
  id uuid primary key default gen_random_uuid(),
  share_slug text not null unique,
  edit_token_hash text not null,
  device_id text not null,
  ip_hash text not null,
  locale text not null check (locale in ('de','en')),
  country text check (country ~ '^[A-Z]{2}$'),
  status text not null default 'created'
    check (status in ('created','analyzing','done','failed','queued')),
  fail_reason text,
  frame_count int not null check (frame_count between 1 and 30),
  items jsonb,
  totals jsonb,
  model text,
  cost_usd numeric(12,6) not null default 0,
  notify_email text,
  share_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  frames_deleted_at timestamptz
);
create index scans_device_created on public.scans (device_id, created_at);
create index scans_ip_created on public.scans (ip_hash, created_at);
create index scans_status on public.scans (status);

create table public.ai_spend (
  day date primary key,
  usd numeric(12,6) not null default 0,
  reserved_usd numeric(12,6) not null default 0
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  country text not null check (country ~ '^[A-Z]{2}$'),
  plz text check (plz ~ '^\d{5}$'),
  move_month text check (move_month ~ '^\d{4}-\d{2}$'),
  locale text not null,
  scan_id uuid references public.scans(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (email, country)
);

create table public.provider_interest (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('helper','driver','company')),
  name text not null,
  email text not null unique,
  phone text not null,
  plz text not null check (plz ~ '^\d{5}$'),
  vehicle text check (vehicle in ('car','van_3_5t','truck_7_5t','truck_over_7_5t')),
  created_at timestamptz not null default now()
);

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.scans enable row level security;
alter table public.ai_spend enable row level security;
alter table public.waitlist enable row level security;
alter table public.provider_interest enable row level security;
alter table public.admins enable row level security;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger scans_touch before update on public.scans
  for each row execute function public.touch_updated_at();

-- Atomically claim a scan for a (paid) analysis. Returns false if someone else holds it.
create or replace function public.claim_scan_for_analysis(p_id uuid) returns boolean
language sql security definer set search_path = public as $$
  with u as (
    update scans set status = 'analyzing'
    where id = p_id and status in ('created','failed','queued')
    returning 1
  ) select exists (select 1 from u);
$$;

-- Atomically reserve budget for a day; false when the cap would be exceeded.
create or replace function public.reserve_ai_budget(p_day date, p_amount numeric, p_cap numeric)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  insert into ai_spend(day) values (p_day) on conflict (day) do nothing;
  with u as (
    update ai_spend set reserved_usd = reserved_usd + p_amount
    where day = p_day and usd + reserved_usd + p_amount <= p_cap
    returning 1
  ) select exists (select 1 from u) into ok;
  return ok;
end $$;

-- Replace a reservation with the actual cost.
create or replace function public.settle_ai_budget(p_day date, p_reserved numeric, p_actual numeric)
returns void language sql security definer set search_path = public as $$
  update ai_spend
  set reserved_usd = greatest(0, reserved_usd - p_reserved), usd = usd + p_actual
  where day = p_day;
$$;

create or replace function public.increment_share(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update scans set share_count = share_count + 1 where id = p_id;
$$;

revoke execute on function public.claim_scan_for_analysis(uuid) from public, anon, authenticated;
revoke execute on function public.reserve_ai_budget(date, numeric, numeric) from public, anon, authenticated;
revoke execute on function public.settle_ai_budget(date, numeric, numeric) from public, anon, authenticated;
revoke execute on function public.increment_share(uuid) from public, anon, authenticated;

-- Private bucket for temporary frames (deleted after 24h by cron).
insert into storage.buckets (id, name, public) values ('scan-frames', 'scan-frames', false)
  on conflict (id) do nothing;
