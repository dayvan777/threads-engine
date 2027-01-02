import { type Crossing, CROSSINGS } from '@/data/crossings';
import { clockTime } from '@/lib/uk';
import type { Direction, Mode, QueueReport, QueueSession } from './changes';
import type { Verdict } from './travel';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Чи можна тут перетнути кордон цим способом у цьому напрямку. */
export const takes = (c: Crossing, mode: Mode, direction: Direction): boolean =>
  c[mode] && !(mode === 'bus' && c.busOnly !== undefined && c.busOnly !== direction);

// ─── Час ────────────────────────────────────────────────────────────────

let kyiv: Intl.DateTimeFormat | undefined;

/** Година, хвилина і день тижня (0: понеділок) у Києві, де б не був телефон. */
export function kyivTime(at: number): { hour: number; minute: number; weekday: number } {
  try {
    kyiv ??= new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Kiev',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
    const parts = Object.fromEntries(kyiv.formatToParts(at).map((p) => [p.type, p.value]));
    const hour = Number(parts.hour) % 24;
    const minute = Number(parts.minute);
    const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
    if (hour >= 0 && minute >= 0 && weekday >= 0) return { hour, minute, weekday };
  } catch {
    // Рушій не знає часових поясів: лишається годинник телефона, поруч із кордоном він показує те саме.
  }
  const d = new Date(at);
  return { hour: d.getHours(), minute: d.getMinutes(), weekday: (d.getDay() + 6) % 7 };
}

export function isOpen(c: Crossing, at: number): boolean {
  if (!c.hours) return true;
  const { hour } = kyivTime(at);
  return hour >= c.hours[0] && hour < c.hours[1];
}

/** Найближча мить, коли в Києві буде рівно ця година. */
function nextAt(hour: number, at: number): number {
  const now = kyivTime(at);
  const guess = at - (at % MINUTE) - now.minute * MINUTE + ((hour - now.hour + 24) % 24) * HOUR;
  // У ніч, коли переводять годинники, прогноз промахується на годину.
  const off = ((kyivTime(guess).hour - hour + 36) % 24) - 12;
  return guess - off * HOUR;
}

/** Коли відчиниться; null, якщо вже відчинено. */
export const opensAgainAt = (c: Crossing, at: number): number | null => (!c.hours || isOpen(c, at) ? null : nextAt(c.hours[0], at));

/** Лише те, що відрізняється від звичайного «цілодобово»; null, якщо сказати нічого. Години за годинником телефона. */
export function hoursNote(c: Crossing, at: number): string | null {
  if (!c.hours) return null;
  const again = opensAgainAt(c, at);
  return again === null ? `до ${clockTime(nextAt(c.hours[1], at))}` : `зачинено до ${clockTime(again)}`;
}

// ─── Приклад ────────────────────────────────────────────────────────────

/** Як протягом доби змінюється потік: світанок тихий, день і вечір людні. */
const DAY_CURVE = [
  0.45, 0.35, 0.28, 0.24, 0.26, 0.36, 0.5, 0.66, 0.8, 0.9, 1, 1.05, 1.08, 1.06, 1.05, 1.1, 1.18, 1.26, 1.3, 1.24, 1.1, 0.92, 0.74, 0.58,
];
const WEEK_CURVE = { out: [0.8, 0.7, 0.72, 0.9, 1.2, 1.35, 1.15], in: [0.95, 0.7, 0.72, 0.85, 1.1, 1.2, 1.4] };
/** Хвилин у звичайний полудень для найменшого і найбільшого пункту. */
const SCALE: Record<Mode, [number, number]> = { bus: [35, 270], car: [15, 190], foot: [5, 70] };

const noise = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/**
 * Вигадана черга для режиму прикладу: показує, як працює екран.
 * Це НЕ прогноз і не статистика, у звичайному режимі ці числа не з'являються.
 */
export function sampleWait(c: Crossing, mode: Mode, direction: Direction, at: number): number | null {
  if (!takes(c, mode, direction) || !isOpen(c, at)) return null;
  const { hour, minute, weekday } = kyivTime(at);
  const [low, high] = SCALE[mode];
  const base = low + (high - low) * ((c.load - 1) / 4) ** 1.5;
  const flow = DAY_CURVE[hour] + ((DAY_CURVE[(hour + 1) % 24] - DAY_CURVE[hour]) * minute) / 60;
  const day = Math.floor(at / (24 * HOUR));
  const mood = 0.7 + 0.6 * noise(`${c.id}${mode}${direction}${day}`);
  const ripple = 0.92 + 0.16 * noise(`${c.id}${day}${hour}`);
  return Math.round((base * flow * WEEK_CURVE[direction][weekday] * mood * ripple) / 5) * 5;
}

// ─── Показання ──────────────────────────────────────────────────────────

/** community: зі слів людей, які щойно відстояли чергу. */
export type LiveSource = 'nakordoni' | 'granica' | 'community';
export type LiveReading = {
  crossingId: string;
  mode: Mode;
  direction: Direction;
  minutes: number;
  /** Коли виміряно. */
  at: number;
  source: LiveSource;
  /** Скільки людей це сказали. */
  people?: number;
};
export type Reading = { minutes: number; at: number; source: 'mine' | 'sample' | LiveSource; people?: number };

/** Власний час цікавий, поки черга не встигла змінитись. */
const MINE_FRESH = 2 * HOUR;
/** Джерела самі вважають застарілим усе, що старше чотирьох годин. */
export const LIVE_FRESH = 4 * HOUR;

type Sources = { reports: readonly QueueReport[]; live: readonly LiveReading[]; sample: boolean };

/** Найкраще з того, що відомо. null: чесно «даних немає». */
export function readingFor(c: Crossing, mode: Mode, direction: Direction, now: number, { reports, live, sample }: Sources): Reading | null {
  if (!takes(c, mode, direction) || !isOpen(c, now)) return null;
  const fits = (r: { crossingId: string; mode: Mode; direction: Direction; at: number }, fresh: number) =>
    r.crossingId === c.id && r.mode === mode && r.direction === direction && now - r.at <= fresh && r.at <= now + 5 * MINUTE;
  const newest = <R extends { at: number }>(list: R[]) => list.sort((a, b) => b.at - a.at)[0];

  const mine = newest(reports.filter((r) => fits(r, MINE_FRESH)));
  if (mine) return { minutes: mine.minutes, at: mine.at, source: 'mine' };
  const known = live.filter((r) => fits(r, LIVE_FRESH));
  // Одна людина могла помилитись, тож її слово не переважує вимір, якому менше години.
  const firm = newest(known.filter((r) => r.people !== 1));
  const best = firm && now - firm.at <= HOUR ? firm : newest(known);
  if (best) return { minutes: best.minutes, at: best.at, source: best.source, ...(best.people && { people: best.people }) };
  const minutes = sample ? sampleWait(c, mode, direction, now) : null;
  return minutes === null ? null : { minutes, at: now, source: 'sample' };
}

/** Показання старше години: число ще корисне, але вже не певне. */
export const isFaded = (r: Reading, now: number): boolean => r.source !== 'sample' && now - r.at > HOUR;

/** Твої власні черги на цьому пункті, спершу найновіші. */
export const myWaits = (reports: readonly QueueReport[], crossingId: string): QueueReport[] =>
  reports.filter((r) => r.crossingId === crossingId).sort((a, b) => b.at - a.at);

export const levelOf = (minutes: number): Verdict => (minutes < 60 ? 'go' : minutes < 180 ? 'warn' : 'stop');

export type Line = { crossing: Crossing; reading: Reading | null };

export const fastest = (lines: readonly Line[]): { crossing: Crossing; reading: Reading } | null =>
  lines
    .filter((l): l is { crossing: Crossing; reading: Reading } => l.reading !== null)
    .reduce<{ crossing: Crossing; reading: Reading } | null>(
      (best, l) => (best === null || l.reading.minutes < best.reading.minutes ? l : best),
      null,
    );

/** Найшвидший пункт кожної країни. Першою стоїть та, куди зараз найшвидше. */
export const fastestByCountry = (lines: readonly Line[]): { crossing: Crossing; reading: Reading }[] =>
  [...new Set(lines.map((l) => l.crossing.country))]
    .flatMap((code) => fastest(lines.filter((l) => l.crossing.country === code)) ?? [])
    .sort((a, b) => a.reading.minutes - b.reading.minutes);

export type HourPoint = { at: number; minutes: number | null };

export const bestHour = (points: readonly HourPoint[]): { at: number; minutes: number } | null =>
  points.reduce<{ at: number; minutes: number } | null>(
    (best, p) => (p.minutes !== null && (best === null || p.minutes < best.minutes) ? { at: p.at, minutes: p.minutes } : best),
    null,
  );

// ─── Таймер ─────────────────────────────────────────────────────────────

export type QueueState = {
  /** Скільки вже минуло. */
  minutes: number;
  level: Verdict;
  /** Коли приблизно підійде черга; null, якщо невідомо або чекаєш уже довше. */
  until: number | null;
  /** Уже довше, ніж показувала черга. */
  late: boolean;
};

const RANK: Verdict[] = ['go', 'warn', 'stop'];

/** Колір за гіршим із двох: скільки вже чекаєш і скільки обіцяла черга. Інакше «червоний» пункт починав би із зеленого. */
export function queueState({ startedAt, expected = 0 }: QueueSession, now: number): QueueState {
  const minutes = Math.max(0, now - startedAt) / MINUTE;
  const late = expected > 0 && minutes > expected;
  const level = late ? levelOf(minutes) : RANK[Math.max(RANK.indexOf(levelOf(minutes)), RANK.indexOf(levelOf(expected)))];
  return { minutes, level, until: expected > 0 && !late ? startedAt + expected * MINUTE : null, late };
}

// ─── Відстані ───────────────────────────────────────────────────────────

const rad = (deg: number) => (deg * Math.PI) / 180;

/** По прямій: дорогою завжди довше. */
export function distanceKm(a: Pick<Crossing, 'lat' | 'lon'>, b: Pick<Crossing, 'lat' | 'lon'>): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const neighbours = (c: Crossing, mode: Mode, direction: Direction, count: number): { crossing: Crossing; km: number }[] =>
  CROSSINGS.filter((x) => x.id !== c.id && takes(x, mode, direction))
    .map((x) => ({ crossing: x, km: distanceKm(c, x) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
