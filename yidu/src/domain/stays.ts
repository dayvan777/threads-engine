import { type CountryCode, isSchengen } from '@/data/countries';
import { addMonths, type Day, fromParts, toISO, weekday } from '@/lib/dates';
import { type Data, saveTrip } from './changes';
import { WINDOW } from './schengen';
import { countedDays, countsFor, type Traveler, type Trip, tripEnd, tripsOf, tripStart } from './travel';
import { countryAt } from './where';

/** Усе, що ми знаємо про знімок: коли і де. Самого фото тут немає і не буває. */
export type Shot = { at: number; lat: number; lon: number };
export type Span = { start: Day; end: Day };
type Land = CountryCode | 'UA';

/** Поїздка, яку видно зі знімків. Доки людина не погодилась, це лише здогад. */
export type Found = Span & {
  /** Сталий ключ: країна й перший день зі знімком. */
  id: string;
  country: CountryCode;
  /** Дні, коли справді є знімки. Решта днів між ними припущення. */
  seen: Day[];
  /** Країни дорогою туди чи назад: їхні дні вже всередині. */
  via: CountryCode[];
  /** Лише проїздом, але дні тут рахуються інакше, ніж там, куди їхали, тому окремо. */
  transit: boolean;
  /** Усі знімки біля самого кордону з Україною: може, це ще вона. */
  edge: boolean;
  /** Останній знімок в Україні перед поїздкою і перший після неї. */
  left: Day | null;
  back: Day | null;
  /** Людина, схоже, досі там: `end` це сьогодні. */
  open: boolean;
  /** Записана поїздка, яку ці знімки подовжують, і її теперішні дати. */
  tripId: string | null;
  was: Span | null;
};

/** З якого дня цікаво шукати: для лічильника вікно у 180 днів, для «Моєї Європи» три роки. */
export const SINCE = {
  count: (today: Day): Day => today - WINDOW + 1,
  europe: (today: Day): Day => addMonths(today, -36),
};
export type Depth = keyof typeof SINCE;

/** Стільки днів без знімків в одній країні ще вважаємо однією поїздкою. */
const GAP = 14;
/** А стільки може зайняти дорога з країни в країну. */
const HOP = 4;
/** Менше годин від першого знімка до останнього: країну лише проїжджали. */
const PASSING = 16 * 3_600_000;
/** Скільки днів після останнього знімка людина, найпевніше, ще там. */
const FRESH = 3;

/** Взимку на скільки годин країна попереду Гринвіча. Решта списку живе за центральноєвропейським часом. */
const AHEAD: Partial<Record<Land, number>> = {
  PT: 0,
  IE: 0,
  GB: 0,
  IS: 0,
  UA: 2,
  RO: 2,
  BG: 2,
  GR: 2,
  LT: 2,
  LV: 2,
  EE: 2,
  FI: 2,
  MD: 2,
  CY: 2,
  TR: 3,
  GE: 4,
};
/** Де годинник не переводять. */
const STEADY = new Set<Land>(['IS', 'TR', 'GE']);
const HOUR = 3_600_000;

const lastSunday = (year: number, month: number): Day => {
  const last = fromParts(year, month, 31);
  return last - ((weekday(last) + 1) % 7);
};
/** Уся Європа переводить годинник водночас: о першій за Гринвічем в останню неділю березня й жовтня. */
const isSummer = (at: number): boolean => {
  const year = new Date(at).getUTCFullYear();
  const turn = (month: number) => lastSunday(year, month) * 24 * HOUR + HOUR;
  return at >= turn(3) && at < turn(10);
};

/** День на годиннику тієї країни, де зроблено знімок: штамп ставлять за ним, а не за київським. */
export const dayThere = (at: number, land: Land): Day =>
  Math.floor((at + ((AHEAD[land] ?? 1) + (isSummer(at) && !STEADY.has(land) ? 1 : 0)) * HOUR) / (24 * HOUR));

const NEIGHBOURS = new Set<Land>(['PL', 'SK', 'HU', 'RO', 'MD']);
/** Кордон на нашій мапі спрощено: за чотири кілометри від нього не певно, з якого він боку. */
const NEAR = 0.036;
function byBorder(land: Land, { lat, lon }: Shot): boolean {
  if (!NEIGHBOURS.has(land)) return false;
  const wide = NEAR / Math.cos((lat * Math.PI) / 180);
  return (
    [
      [NEAR, 0],
      [-NEAR, 0],
      [0, wide],
      [0, -wide],
    ] as const
  ).some(([y, x]) => countryAt(lat + y, lon + x) === 'UA');
}

type Visit = Omit<Found, 'id' | 'open' | 'tripId' | 'was'> & { first: number; last: number };

const join = <T>(...lists: T[][]): T[] => [...new Set(lists.flat())];
const sorted = (days: Day[]): Day[] => [...days].sort((a, b) => a - b);

/** Подорожі від дому до дому: кожна це країни по черзі, без знімків з України між ними. */
function journeys(shots: readonly Shot[], today: Day): { list: Visit[][]; lastAt: number } {
  const list: Visit[][] = [];
  let going: Visit[] | null = null;
  let left: Day | null = null;
  let lastAt = 0;
  for (const shot of [...shots].sort((a, b) => a.at - b.at)) {
    const land = countryAt(shot.lat, shot.lon);
    const day = land ? dayThere(shot.at, land) : 0;
    if (!land || day > today) continue;
    lastAt = shot.at;
    if (land === 'UA') {
      if (going) going.at(-1)!.back = day;
      going = null;
      left = day;
      continue;
    }
    const here = going?.at(-1);
    const pause = here ? day - here.end : Infinity;
    if (here?.country === land && pause <= GAP) {
      here.end = day;
      here.last = shot.at;
      if (here.seen.at(-1) !== day) here.seen.push(day);
      here.edge &&= byBorder(land, shot);
      continue;
    }
    const visit: Visit = {
      country: land,
      start: day,
      end: day,
      first: shot.at,
      last: shot.at,
      seen: [day],
      via: [],
      transit: false,
      edge: byBorder(land, shot),
      left,
      back: null,
    };
    left = null;
    if (going && pause <= HOP) going.push(visit);
    else list.push((going = [visit]));
  }
  return { list, lastAt };
}

/** Дні без знімків між двома країнами: людина була або там, або там. Якщо рахує лише одна, дні її. */
function fillHops(journey: Visit[], me: Traveler): void {
  journey.slice(1).forEach((b, i) => {
    const a = journey[i];
    const gap = { start: a.end + 1, end: b.start - 1 };
    if (gap.end < gap.start) return;
    if (!countsFor(a.country, me, gap) && countsFor(b.country, me, gap)) b.start = gap.start;
    else a.end = gap.end;
  });
}

/** Дні в цих двох країнах для людини однакові, тож проїзд можна вписати в саму поїздку. */
const alike = (a: Visit, b: Visit, me: Traveler): boolean =>
  isSchengen(a.country) && isSchengen(b.country) && countedDays(a.country, me, a) === countedDays(b.country, me, a);

/** Короткі зупинки дорогою стають частиною поїздки туди, куди їхали. */
function foldTransit(journey: Visit[], me: Traveler): Visit[] {
  const long = (v: Visit) => v.last - v.first;
  const aims = new Set(journey.filter((v) => long(v) >= PASSING));
  if (aims.size === 0) aims.add(journey.reduce((best, v) => (long(v) > long(best) ? v : best)));
  const gone = new Set<Visit>();
  for (const aim of aims) {
    const at = journey.indexOf(aim);
    const take = (step: 1 | -1) => {
      const taken: Visit[] = [];
      for (let i = at + step; journey[i] && !aims.has(journey[i]) && !gone.has(journey[i]) && alike(journey[i], aim, me); i += step)
        taken.push(journey[i]);
      return step === -1 ? taken.reverse() : taken;
    };
    const [before, after] = [take(-1), take(1)];
    if (before.length + after.length === 0) continue;
    for (const v of [...before, ...after]) gone.add(v);
    const all = [...before, aim, ...after];
    aim.via = join(all.map((v) => v.country)).filter((code) => code !== aim.country);
    aim.seen = sorted(join(...all.map((v) => v.seen)));
    aim.start = Math.min(...all.map((v) => v.start));
    aim.end = Math.max(...all.map((v) => v.end));
    aim.left = all[0].left;
    aim.back = all.at(-1)!.back;
    aim.last = Math.max(...all.map((v) => v.last));
    aim.edge = false;
  }
  return journey.filter((v) => !gone.has(v)).map((v) => ({ ...v, transit: !aims.has(v) }));
}

/** Повернення додому на одну ніч чи знімок біля кордону, який мапа віднесла не туди: дні ті самі, тож це одна поїздка. */
function stitchTouching(visits: Visit[]): Visit[] {
  const out: Visit[] = [];
  for (const v of visits) {
    const u = out.find((x) => x.country === v.country && v.start <= x.end + 1 && v.end >= x.start - 1);
    if (!u) {
      out.push({ ...v });
      continue;
    }
    if (v.end >= u.end) u.back = v.back;
    Object.assign(u, {
      start: Math.min(u.start, v.start),
      end: Math.max(u.end, v.end),
      last: Math.max(u.last, v.last),
      seen: sorted(join(u.seen, v.seen)),
      via: join(u.via, v.via),
      edge: u.edge && v.edge,
      transit: u.transit && v.transit,
    });
  }
  return out;
}

/** Чи цей день уже враховано: записано цю саму країну або іншу, де дні теж рахуються. */
const knownDay = (own: readonly Trip[], country: CountryCode, me: Traveler, day: Day, today: Day): boolean => {
  const on = { start: day, end: day };
  return own.some(
    (t) =>
      tripStart(t) <= day &&
      tripEnd(t, today) >= day &&
      (t.country === country || (countsFor(t.country, me, on) && countsFor(country, me, on))),
  );
};

/** Шматки перебування, яких немає в записаних поїздках. */
function unknown(v: Visit, own: readonly Trip[], me: Traveler, today: Day): Span[] {
  const runs: Span[] = [];
  for (let d = v.start; d <= v.end; d++) {
    if (knownDay(own, v.country, me, d, today)) continue;
    const last = runs.at(-1);
    if (last?.end === d - 1) last.end = d;
    else runs.push({ start: d, end: d });
  }
  /**
   * Записані дати людина ставила сама, тож здогади біля них не доказ: починаємо від першого знімка.
   * Інша річ, коли поруч записано сусідню країну: день переїзду спільний.
   */
  const shared = (day: Day) =>
    v.seen.includes(day) && !own.some((t) => t.country === v.country && tripStart(t) <= day && tripEnd(t, today) >= day);
  return runs.flatMap((run) => {
    const seen = v.seen.filter((d) => d >= run.start && d <= run.end);
    if (seen.length === 0) return [];
    return [
      {
        start: run.start === v.start ? run.start : shared(run.start - 1) ? run.start - 1 : seen[0],
        end: run.end === v.end ? run.end : shared(run.end + 1) ? run.end + 1 : seen.at(-1)!,
      },
    ];
  });
}

/** Скільки днів поїздки це припущення: людина була там до і після, а знімків немає. */
export const guessed = (f: Pick<Found, 'start' | 'end' | 'seen'>): number =>
  f.end - f.start + 1 - f.seen.filter((d) => d >= f.start && d <= f.end).length;

export type Findings = {
  /** Нові поїздки, найсвіжіші згори. */
  found: Found[];
  /** Скільки поїздок зі знімків уже записано. */
  known: number;
  /** Скільки знімків мали місце. */
  shots: number;
};

export function findTrips(
  shots: readonly Shot[],
  { trips, me, today, since }: { trips: readonly Trip[]; me: Traveler; today: Day; since: Day },
): Findings {
  const own = tripsOf(trips, me);
  const { list, lastAt } = journeys(shots, today);
  const visits = stitchTouching(
    list.flatMap((journey) => {
      fillHops(journey, me);
      return foldTransit(journey, me);
    }),
  );
  let known = 0;
  const found: Found[] = [];
  for (const { first: _, last, ...visit } of visits) {
    const open = last === lastAt && today - visit.end <= FRESH;
    const v = { ...visit, first: 0, last, end: open ? today : visit.end };
    if (v.end < since) continue;
    const fresh = unknown(v, own, me, today);
    if (fresh.length === 0) known++;
    for (const span of fresh) {
      // Один непевний день між записаним і знімком це радше неточна дата, ніж іще одна поїздка.
      const near = own.find((t) => t.country === v.country && span.start <= tripEnd(t, today) + 2 && span.end >= tripStart(t) - 2);
      const longer = near && found.find((f) => f.tripId === near.id);
      if (longer) {
        longer.start = Math.min(longer.start, span.start);
        longer.end = Math.max(longer.end, span.end);
        longer.seen = v.seen.filter((d) => d >= longer.start && d <= longer.end);
        continue;
      }
      const was = near ? { start: tripStart(near), end: tripEnd(near, today) } : null;
      const start = was ? Math.min(was.start, span.start) : span.start;
      const end = was ? Math.max(was.end, span.end) : span.end;
      const seen = v.seen.filter((d) => d >= start && d <= end);
      found.push({
        id: `${v.country}-${toISO(seen[0])}`,
        country: v.country,
        start,
        end,
        seen,
        via: v.via,
        transit: v.transit,
        edge: v.edge,
        left: start === v.start ? v.left : null,
        back: end === v.end ? v.back : null,
        open: (open && end === v.end) || near?.end === null,
        tripId: near?.id ?? null,
        was,
      });
    }
  }
  return { found: found.sort((a, b) => b.end - a.end || b.start - a.start), known, shots: shots.length };
}

/** Записує знайдене. `who`: хто їздив; у кого ці дні вже є, тому вдруге не додаємо. */
export function addFound(data: Data, picks: readonly Found[], who: readonly string[], today: Day, newId: () => string): Data {
  return picks.reduce((d, f): Data => {
    const dates = { start: toISO(f.start), end: f.open ? null : toISO(f.end) };
    const old = f.tripId === null ? undefined : d.trips.find((t) => t.id === f.tripId);
    if (old) {
      const going = old.travelerIds.filter((id) => who.includes(id));
      const staying = old.travelerIds.filter((id) => !who.includes(id));
      if (going.length === 0) return d;
      if (staying.length === 0) return saveTrip(d, { ...old, ...dates });
      return {
        ...d,
        trips: d.trips.flatMap((t) =>
          t.id === old.id
            ? [
                { ...t, travelerIds: staying },
                { ...t, id: newId(), travelerIds: going, ...dates },
              ]
            : [t],
        ),
      };
    }
    const going = d.travelers.filter((t) => who.includes(t.id) && !allKnown(f, tripsOf(d.trips, t), t, today)).map((t) => t.id);
    return going.length === 0 ? d : saveTrip(d, { id: newId(), travelerIds: going, country: f.country, ...dates });
  }, data);
}

function allKnown(f: Found, own: readonly Trip[], traveler: Traveler, today: Day): boolean {
  for (let day = f.start; day <= f.end; day++) if (!knownDay(own, f.country, traveler, day, today)) return false;
  return true;
}
