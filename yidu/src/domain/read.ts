import { isCountryCode } from '@/data/countries';
import { toDay, toISO } from '@/lib/dates';
import type { Mode } from './changes';
import type { Pocket } from './pocket';
import type { Passport, Permit, Status, Transport, Traveler, Trip } from './travel';

/** Читання даних, яким не можна вірити на слово: з диска, з чужого файлу, зі старої версії. */
export type Obj = Record<string, unknown>;
export const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
export const isText = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
export const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
/** Дата, яка справді існує в календарі. */
export const isDate = (x: unknown): x is string => isText(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) && toISO(toDay(x)) === x;
export const oneOf = <V extends string>(x: unknown, values: readonly V[]): V | undefined => values.find((v) => v === x);

export const TRANSPORT: readonly Transport[] = ['bus', 'car', 'foot', 'train', 'plane'];
export const MODES: readonly Mode[] = ['bus', 'car', 'foot'];

export const readStatus = (x: unknown): Status => {
  if (!isObj(x) || !isCountryCode(x.country) || (x.kind !== 'protection' && x.kind !== 'residence')) return { kind: 'visaFree' };
  const since = isDate(x.since) ? x.since : undefined;
  const until = isDate(x.until) ? x.until : undefined;
  const real = !since || !until || since <= until;
  return { kind: x.kind, country: x.country, ...(real && since && { since }), ...(real && until && { until }) };
};

/** Разом із теперішнім документів стільки, скільки людині й справді могли видати за пів року. */
const MORE = 4;
/** Порожній список не записуємо: у більшості людей попередніх документів немає. */
export const readEarlier = (x: unknown): Pick<Traveler, 'earlier'> => {
  const earlier = list(x)
    .map(readStatus)
    .filter((s): s is Permit => s.kind !== 'visaFree')
    .slice(0, MORE);
  return earlier.length ? { earlier } : {};
};

export const readPassport = (x: unknown): Passport => ({
  ...(isObj(x) && isDate(x.issued) && { issued: x.issued }),
  ...(isObj(x) && isDate(x.expires) && { expires: x.expires }),
});

export const readTraveler = (x: unknown): Traveler | null =>
  isObj(x) && isText(x.id) && isText(x.name)
    ? {
        id: x.id,
        name: x.name,
        child: x.child === true,
        status: readStatus(x.status),
        ...readEarlier(x.earlier),
        passport: readPassport(x.passport),
      }
    : null;

export const readTrip = (x: unknown, people: Set<string>): Trip | null => {
  if (!isObj(x) || !isText(x.id) || !isCountryCode(x.country) || !isDate(x.start)) return null;
  const end = x.end ?? null;
  if (end !== null && !(isDate(end) && end >= x.start)) return null;
  const travelerIds = list(x.travelerIds).filter((id): id is string => isText(id) && people.has(id));
  if (travelerIds.length === 0) return null;
  const transport = oneOf(x.transport, TRANSPORT);
  return {
    id: x.id,
    travelerIds,
    country: x.country,
    start: x.start,
    end,
    ...(x.rough === true && { rough: true }),
    ...(transport && { transport }),
    ...(isText(x.crossingId) && { crossingId: x.crossingId }),
  };
};

/** Записане без дотику. Скасувати можна лише цілком, тож неповне забуваємо: самі поїздки від цього не зникають. */
export const readPocket = (x: unknown, people: Set<string>): Pocket | null => {
  if (!isObj(x)) return null;
  const passes = list(x.passes).flatMap((p): Pocket['passes'] => {
    if (!isObj(p) || !isCountryCode(p.country) || !Number.isInteger(p.on) || typeof p.at !== 'number') return [];
    const kind = oneOf(p.kind, ['in', 'out']);
    const who = list(p.who).filter((id): id is string => isText(id) && people.has(id));
    if (!kind || who.length === 0) return [];
    return [
      {
        kind,
        country: p.country,
        on: p.on as number,
        ...(Number.isInteger(p.doubt) && { doubt: p.doubt as number }),
        at: p.at,
        ...(isText(p.crossingId) && { crossingId: p.crossingId }),
        who,
      },
    ];
  });
  const before = list(x.before).map((t) => readTrip(t, people));
  const after = list(x.after).map((t) => readTrip(t, people));
  const whole = passes.length > 0 && passes.length === list(x.passes).length && after.length > 0;
  return whole && before.every((t) => t !== null) && after.every((t) => t !== null)
    ? { passes, before, after, direction: x.direction === 'in' ? 'in' : 'out' }
    : null;
};
