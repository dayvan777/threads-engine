-- MOVESCAN marketplace (Festpreis): firms with tariffs, quote requests, offers, bookings.
-- Every table has RLS on and NO policies: only the service role (server) reads/writes.
-- Idempotent where practical (safe to re-run).

create table if not exists public.firms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null,
  legal_name text not null,
  city text not null,
  depot_plz text not null check (depot_plz ~ '^[0-9]{5}$'),
  service_radius_km int not null check (service_radius_km between 1 and 500),
  tariff jsonb not null,
  auto_send boolean not null default true,
  owner_user_id uuid unique references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  -- set when the scan came via a firm's customer link
  firm_id uuid references public.firms(id),
  -- MoveDetails + from/to { street, plz }
  details jsonb not null,
  -- { earliest: date, latest: date }
  move_window jsonb not null,
  -- { name, phone, email }
  contact jsonb not null,
  consent_text text not null,
  consent_at timestamptz not null,
  status text not null default 'open' check (status in ('open','booked','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.quote_requests(id) on delete cascade,
  firm_id uuid not null references public.firms(id),
  quote jsonb not null,
  total_cents int not null check (total_cents >= 0),
  earliest_date date,
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined','expired')),
  valid_until timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (request_id, firm_id)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null unique references public.offers(id) on delete cascade,
  move_date date not null,
  status text not null default 'requested' check (status in ('requested','confirmed','cancelled')),
  created_at timestamptz not null default now()
);

-- A scan started from a firm's customer link.
alter table public.scans add column if not exists firm_id uuid references public.firms(id);

create index if not exists quote_requests_scan on public.quote_requests (scan_id);
create index if not exists quote_requests_firm on public.quote_requests (firm_id);
create index if not exists quote_requests_status on public.quote_requests (status);
create index if not exists offers_request on public.offers (request_id);
create index if not exists offers_firm on public.offers (firm_id);
create index if not exists offers_status on public.offers (status);
create index if not exists bookings_status on public.bookings (status);
create index if not exists scans_firm on public.scans (firm_id);
-- firms.owner_user_id and bookings.offer_id are indexed by their unique constraints.

alter table public.firms enable row level security;
alter table public.quote_requests enable row level security;
alter table public.offers enable row level security;
alter table public.bookings enable row level security;

drop trigger if exists firms_touch on public.firms;
create trigger firms_touch before update on public.firms
  for each row execute function public.touch_updated_at();
