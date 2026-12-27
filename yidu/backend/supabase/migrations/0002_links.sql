-- Посилання для рідних: людина показує свій лічильник днів тому, кому дала код.
-- Вміст шифрує телефон, ключ сюди не потрапляє ніколи. Сервер лише тримає нечитний рядок.
-- Файл можна запустити вдруге: дані лишаться.

create table if not exists public.links (
  -- 16 випадкових байтів у base64url, їх вигадує телефон. Хто знає id, той може прочитати рядок, але не розшифрувати.
  id text primary key,
  -- sha256 окремого секрету. Сам секрет лишається в телефоні власника і в код для рідних не входить.
  owner_hash bytea not null,
  body text not null check (length(body) <= 32768),
  -- Потрібно лише для добового ліміту нових посилань.
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists links_expires on public.links (expires_at);

alter table public.links enable row level security;
revoke all on table public.links from public, anon, authenticated;

-- Створює посилання або оновлює своє. 'ok' | 'denied' | 'invalid' | 'limited'
create or replace function public.put_link(id text, owner text, body text, days int) returns text
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if (put_link.id ~ '^[A-Za-z0-9_-]{22}$'
    and put_link.owner ~ '^[A-Za-z0-9_-]{22,64}$'
    and length(put_link.body) <= 32768
    and put_link.body ~ '^[A-Za-z0-9_-]+$'
    and put_link.days between 1 and 400
  ) is not true then
    return 'invalid';
  end if;
  perform pg_advisory_xact_lock(90180);
  perform public.tidy();

  -- Без акаунтів не видно, хто створює посилання, тому ліміт один на всіх. Він стосується лише нових:
  -- хто вже ділиться з рідними, того чужа навала не зачепить. Десять тисяч по 32 КБ займуть до 330 МБ.
  if not exists (select from public.links l where l.id = put_link.id) and (
    (select count(*) from public.links) >= 10000
    or (select count(*) from public.links l where l.created_at > now() - interval '24 hours') >= 1000
  ) then
    return 'limited';
  end if;

  insert into public.links as l (id, owner_hash, body, expires_at)
  values (put_link.id, sha256(convert_to(put_link.owner, 'UTF8')), put_link.body, now() + make_interval(days => put_link.days))
  on conflict (id) do update set body = excluded.body, updated_at = now(), expires_at = excluded.expires_at
    where l.owner_hash = excluded.owner_hash;
  return case when found then 'ok' else 'denied' end;
end $$;

-- Вміст і час останньої зміни. Немає такого посилання або строк минув: жодного рядка.
create or replace function public.get_link(id text) returns table (body text, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select l.body, date_trunc('second', l.updated_at) from public.links l where l.id = get_link.id and l.expires_at > now()
$$;

-- 'ok' | 'denied'. Чужий секрет і посилання, якого немає, дають ту саму відповідь: інакше було б видно, чи воно існує.
create or replace function public.drop_link(id text, owner text) returns text
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  delete from public.links l where l.id = drop_link.id and l.owner_hash = sha256(convert_to(drop_link.owner, 'UTF8'));
  return case when found then 'ok' else 'denied' end;
end $$;

revoke all on function
  public.put_link(text, text, text, int),
  public.get_link(text),
  public.drop_link(text, text)
from public, anon, authenticated;
grant execute on function public.put_link(text, text, text, int), public.get_link(text), public.drop_link(text, text) to anon;
