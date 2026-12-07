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
  -- set by an admin (admin area → Freigeben). Until then: no matching, no customer link, no public page.
  approved_at timestamptz,
  -- optional short cancellation terms in the firm's own words, shown on the booking sheet
  cancellation_terms text check (cancellation_terms is null or char_length(cancellation_terms) between 1 and 500),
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
  -- { items, totals } as sent: offers price this snapshot, later edits of the scan do not change the request
  inventory jsonb not null,
  consent_text text not null,
  consent_at timestamptz not null,
  status text not null default 'open' check (status in ('open','booked','closed')),
  -- set when contact and streets were blanked (withdrawn by the customer or closed)
  redacted_at timestamptz,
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

-- A database that ran an earlier draft of this migration gets the review-fix columns (no-ops on a fresh run).
alter table public.firms add column if not exists approved_at timestamptz;
alter table public.firms add column if not exists cancellation_terms text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'firms_cancellation_terms_check') then
    alter table public.firms add constraint firms_cancellation_terms_check
      check (cancellation_terms is null or char_length(cancellation_terms) between 1 and 500);
  end if;
end $$;
alter table public.quote_requests add column if not exists redacted_at timestamptz;
alter table public.quote_requests add column if not exists inventory jsonb;
-- earlier requests priced the scan as it was then; the scan's current inventory is the closest snapshot there is
update public.quote_requests q set inventory = jsonb_build_object('items', s.items, 'totals', s.totals)
  from public.scans s where s.id = q.scan_id and q.inventory is null;
alter table public.quote_requests alter column inventory set not null;

create index if not exists quote_requests_scan on public.quote_requests (scan_id);
create index if not exists quote_requests_firm on public.quote_requests (firm_id);
create index if not exists quote_requests_status on public.quote_requests (status);
-- at most one open request per scan (a double submit must not share the data twice)
create unique index if not exists quote_requests_one_open on public.quote_requests (scan_id) where status = 'open';
-- offers.request_id is covered by unique (request_id, firm_id)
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

-- Blanks contact and both streets of a request (withdrawal / close). PLZ, floors, window, inventory and consent stay.
create or replace function public.redact_quote_request(p_id uuid, p_at timestamptz) returns void
language sql security definer set search_path = public as $$
  update public.quote_requests
     set contact = jsonb_build_object('name', '', 'phone', '', 'email', ''),
         details = jsonb_set(jsonb_set(details, '{from,street}', '""'::jsonb), '{to,street}', '""'::jsonb),
         redacted_at = coalesce(redacted_at, p_at)
   where id = p_id;
$$;

-- The whole booking in one transaction: lock the offer, re-check it (still sent, same total, not expired), move the request
-- open -> booked (the lock against a second booking of any offer of the request), insert the booking, accept the offer and
-- decline the request's other draft/sent offers. An existing booking of the offer is returned as 'existing'.
create or replace function public.book_offer(p_offer uuid, p_move_date date, p_total_cents int, p_now timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_offer public.offers%rowtype;
  v_booking public.bookings%rowtype;
begin
  select * into v_offer from public.offers where id = p_offer for update;
  if not found then
    return jsonb_build_object('kind', 'not_found');
  end if;
  select * into v_booking from public.bookings where offer_id = p_offer;
  if found then
    return jsonb_build_object('kind', 'existing', 'booking', to_jsonb(v_booking));
  end if;
  if v_offer.status <> 'sent' or v_offer.total_cents <> p_total_cents
     or (v_offer.valid_until is not null and v_offer.valid_until < p_now) then
    return jsonb_build_object('kind', 'conflict');
  end if;
  update public.quote_requests set status = 'booked' where id = v_offer.request_id and status = 'open';
  if not found then
    return jsonb_build_object('kind', 'conflict');
  end if;
  insert into public.bookings (offer_id, move_date) values (p_offer, p_move_date) returning * into v_booking;
  update public.offers set status = 'accepted' where id = p_offer;
  update public.offers set status = 'declined'
   where request_id = v_offer.request_id and id <> p_offer and status in ('draft', 'sent');
  return jsonb_build_object('kind', 'booked', 'booking', to_jsonb(v_booking));
end;
$$;

revoke execute on function public.redact_quote_request(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.book_offer(uuid, date, int, timestamptz) from public, anon, authenticated;
