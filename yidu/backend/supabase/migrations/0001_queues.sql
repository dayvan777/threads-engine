-- Спільні черги: хто відстояв, той анонімно каже іншим, скільки це зайняло.
-- Акаунтів немає. Застосунок викликає дві функції від імені anon, а таблиць не бачить зовсім.
-- Файл можна запустити вдруге: дані лишаться.

create table if not exists public.crossings (
  id text primary key
);

create table if not exists public.reports (
  -- Хеш id телефона, щодня з іншою сіллю. Самого id тут немає.
  device bytea not null,
  crossing text not null references public.crossings (id),
  mode text not null check (mode in ('bus', 'car', 'foot')),
  direction text not null check (direction in ('out', 'in')),
  minutes int not null check (minutes between 0 and 1440),
  at timestamptz not null default now(),
  -- false: людина вже повідомила про цей пункт знову. Рядок лишається тільки для добового ліміту.
  counts boolean not null default true,
  primary key (device, crossing, mode, direction, at)
);
create index if not exists reports_place on public.reports (mode, direction, crossing, at);
create index if not exists reports_at on public.reports (at);

-- Supabase відкриває все нове в public для anon, тому права забираємо явно.
-- Правил доступу немає навмисно: без них RLS не пустить до рядків, навіть якщо права колись дадуть помилково.
alter table public.crossings enable row level security;
alter table public.reports enable row level security;
revoke all on table public.crossings, public.reports from public, anon, authenticated;

-- Сіллю є сама дата. Id телефона випадковий, його не вгадати, тож за хешами не видно,
-- що вчора і сьогодні звітував той самий телефон.
create or replace function public.device_hash(device text, day date) returns bytea
language sql stable set search_path = ''
as $$ select sha256(convert_to(to_char(day, 'YYYY-MM-DD') || ':' || device, 'UTF8')) $$;

-- Прибирає застаріле. Окремого розкладу не треба: кожен новий запис кличе її сам.
create or replace function public.tidy() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.reports where at < now() - interval '48 hours';
  -- Родинні посилання додає 0002, а черги мають працювати й без них.
  if to_regclass('public.links') is not null then
    delete from public.links where expires_at <= now();
  end if;
end $$;
-- Якщо ввімкнути розширення pg_cron, прибиратиме щогодини, навіть коли ніхто нічого не надсилає:
-- select cron.schedule('yidu-tidy', '17 * * * *', 'select public.tidy()');

-- 'ok' | 'limited' | 'invalid'. На хибні дані відповідає словом, а не помилкою.
create or replace function public.report_queue(device text, crossing text, mode text, direction text, minutes int) returns text
language plpgsql security definer set search_path = ''
as $$
-- Назви параметрів задає застосунок, і вони збігаються з колонками. Без назви функції спереду це завжди колонка.
#variable_conflict use_column
declare
  today date := (now() at time zone 'utc')::date;
  mine bytea[];
begin
  if (report_queue.device ~ '^[A-Za-z0-9_-]{20,64}$'
    and report_queue.mode in ('bus', 'car', 'foot')
    and report_queue.direction in ('out', 'in')
    and report_queue.minutes between 0 and 1440
    and exists (select from public.crossings c where c.id = report_queue.crossing)
  ) is not true then
    return 'invalid';
  end if;
  -- Записи йдуть по одному. Інакше два звіти з одного телефона водночас проскочили б повз ліміт.
  perform pg_advisory_xact_lock(90180);
  perform public.tidy();
  -- Учорашній хеш теж наш: ні ліміт, ні голос опівночі не подвоюються.
  mine := array[public.device_hash(report_queue.device, today), public.device_hash(report_queue.device, today - 1)];

  -- Той самий пункт за пів години: людина уточнює, а не повідомляє вдруге.
  update public.reports r set device = mine[1], minutes = report_queue.minutes, at = now()
  where r.device = any (mine) and r.crossing = report_queue.crossing and r.mode = report_queue.mode and r.direction = report_queue.direction
    and r.counts and r.at > now() - interval '30 minutes';
  if found then
    return 'ok';
  end if;

  if (select count(*) from public.reports r where r.device = any (mine) and r.at > now() - interval '24 hours') >= 8 then
    return 'limited';
  end if;

  -- Один телефон, один голос: рахується лише останній звіт про пункт. Чіпаємо тільки звіти, які ще мають голос,
  -- і переводимо їх під сьогоднішній хеш: позначка на вчорашньому рядку виказала б, що цей телефон прийшов і сьогодні.
  update public.reports r set counts = false, device = mine[1]
  where r.device = any (mine) and r.crossing = report_queue.crossing and r.mode = report_queue.mode and r.direction = report_queue.direction
    and r.at > now() - interval '3 hours';
  insert into public.reports (device, crossing, mode, direction, minutes)
  values (mine[1], report_queue.crossing, report_queue.mode, report_queue.direction, report_queue.minutes);

  -- Телефонів можна вигадати скільки завгодно, а місце в базі скінченне: на пункт лишаємо тисячу найновіших.
  delete from public.reports r
  where r.crossing = report_queue.crossing and r.mode = report_queue.mode and r.direction = report_queue.direction
    and r.at < (
      select x.at from public.reports x
      where x.crossing = report_queue.crossing and x.mode = report_queue.mode and x.direction = report_queue.direction
      order by x.at desc offset 999 limit 1
    );
  return 'ok';
end $$;

-- Зважена медіана: по пів ваги з обох боків. Якщо межа припала між двома числами, береться середнє.
create or replace function public.weighted_median(vals int[], weights numeric[]) returns numeric
language sql immutable set search_path = ''
as $$
  select avg(val)
  from (
    select val, weight, sum(weight) over (order by val rows unbounded preceding) as upto, sum(weight) over () as total
    from unnest(vals, weights) as t (val, weight)
  ) t
  where upto >= total / 2 and upto - weight <= total / 2
$$;

-- Скільки зараз стоять: рядок на кожен пункт, про який є свіжі звіти.
create or replace function public.queues_now(mode text, direction text)
returns table (crossing text, minutes int, people int, latest timestamptz)
language sql stable security definer set search_path = ''
as $$
  with votes as (
    -- Щойно надісланий звіт важить 2, тригодинний 1. Свіже важливіше, але один телефон ніколи не переважить двох.
    select r.crossing, r.minutes, r.at, 2 - extract(epoch from now() - r.at) / extract(epoch from interval '3 hours') as weight
    from public.reports r
    where r.mode = queues_now.mode and r.direction = queues_now.direction and r.counts and r.at > now() - interval '3 hours'
  ),
  middle as (
    select v.crossing, count(*) as people, public.weighted_median(array_agg(v.minutes), array_agg(v.weight)) as minutes
    from votes v group by v.crossing
  ),
  -- Хибне число видно, лише коли є з чим порівняти: від трьох телефонів, і коли воно відрізняється і втричі, і більш як на годину.
  fair as (
    select v.* from votes v join middle m on m.crossing = v.crossing
    where m.people < 3 or greatest(v.minutes, m.minutes) <= 3 * least(v.minutes, m.minutes) or abs(v.minutes - m.minutes) <= 60
  )
  select f.crossing, round(public.weighted_median(array_agg(f.minutes), array_agg(f.weight)))::int, count(*)::int, date_trunc('minute', max(f.at))
  from fair f group by f.crossing
$$;

revoke all on function
  public.device_hash(text, date),
  public.tidy(),
  public.weighted_median(int[], numeric[]),
  public.report_queue(text, text, text, text, int),
  public.queues_now(text, text)
from public, anon, authenticated;
grant execute on function public.report_queue(text, text, text, text, int), public.queues_now(text, text) to anon;
