import { isCountryCode } from '@/data/countries';
import { type Day, toDay, toISO } from '@/lib/dates';
import type { Data } from './changes';
import { isObj, isText } from './read';
import { WINDOW } from './schengen';
import { type Passport, type Permit, type Status, type Traveler, type Trip, tripEnd, tripsOf } from './travel';

/** Поїздка, як її бачать рідні: країна й дати, без пункту пропуску, транспорту і попутників. */
export type SharedTrip = Pick<Trip, 'country' | 'start' | 'end'>;
export type SharedPerson = Pick<Traveler, 'name' | 'child' | 'status' | 'earlier' | 'passport'> & { trips: SharedTrip[] };
/** Те, що людина показує рідним. З цього їхній телефон рахує дні сам, тому число не старіє, поки немає нових поїздок. */
export type Shared = { at: number; people: SharedPerson[] };

const some = (x: { earlier: Permit[] }) => (x.earlier.length ? x : {});

/** Лише вибрані люди і лише поїздки, які ще впливають на дні або попереду. */
export function shareable(
  { travelers, trips }: Pick<Data, 'travelers' | 'trips'>,
  ids: readonly string[],
  today: Day,
  now: number,
): Shared {
  return {
    at: Math.floor(now / 1000) * 1000,
    people: travelers
      .filter((t) => ids.includes(t.id))
      .map((t) => ({
        name: t.name,
        child: t.child,
        status: t.status,
        ...some({ earlier: t.earlier?.filter((p) => !p.until || toDay(p.until) > today - WINDOW) ?? [] }),
        passport: t.passport,
        trips: tripsOf(trips, t)
          .filter((trip) => tripEnd(trip, today) > today - WINDOW)
          .map(({ country, start, end }) => ({ country, start, end })),
      })),
  };
}

export type Guest = { traveler: Traveler; trips: Trip[] };

/** Рідні стають звичайними людьми застосунку: рахують їх ті самі функції, що й своїх. */
export const guests = (from: string, { people }: Shared): Guest[] =>
  people.map(({ trips, ...person }, i) => {
    const id = `${from}:${i}`;
    return { traveler: { id, ...person }, trips: trips.map((t, n) => ({ id: `${id}:${n}`, travelerIds: [id], ...t })) };
  });

/*
 * Короткий запис: що менше знаків, то більші стібки у вишитому QR.
 * [версія, секунди, [[ім'я, дитина, підстава, паспорт виданий, паспорт діє до, "PLg24a,DEg31-", …інші документи], …]]
 */
const VERSION = 1;
const KIND = { p: 'protection', r: 'residence' } as const;
/** Дня немає: 0. Жодна наша дата не припадає на 1 січня 1970. */
const date = (iso?: string) => (iso ? toDay(iso) : 0);

const packStatus = (s: Status) => (s.kind === 'visaFree' ? 0 : [s.kind[0], s.country, date(s.since), date(s.until)]);
const packTrip = ({ country, start, end }: SharedTrip) =>
  `${country}${toDay(start).toString(36)}${end === null ? '-' : `.${(toDay(end) - toDay(start)).toString(36)}`}`;

export const pack = ({ at, people }: Shared): unknown => [
  VERSION,
  Math.floor(at / 1000),
  people.map((p) => [
    p.name,
    Number(p.child),
    packStatus(p.status),
    date(p.passport.issued),
    date(p.passport.expires),
    p.trips.map(packTrip).join(),
    ...(p.earlier ?? []).map(packStatus),
  ]),
];

/** Кидає, щойно щось не так: пропущена поїздка означала б неправильне число. */
const must = <T>(value: T | null | undefined | false): T => {
  if (value === null || value === undefined || value === false) throw new Error('not ours');
  return value;
};
/** Дати поза цим століттям це вже не дати. */
const LAST = toDay('2100-01-01');
const unpackDate = (x: unknown): string | undefined =>
  x === 0 ? undefined : toISO(must(typeof x === 'number' && Number.isInteger(x) && x > 0 && x < LAST && x));

const unpackStatus = (x: unknown): Status => (x === 0 ? { kind: 'visaFree' } : unpackPermit(x));

function unpackPermit(x: unknown): Permit {
  const [letter, country, from, to] = must(Array.isArray(x) && x);
  const kind = must(KIND[letter as keyof typeof KIND]);
  const since = unpackDate(from);
  const until = unpackDate(to);
  return { kind, country: must(isCountryCode(country) && country), ...(since && { since }), ...(until && { until }) };
}

function unpackTrip(text: string): SharedTrip {
  const [, country, from, long] = must(/^([A-Z]{2})([\da-z]+)(?:-|\.([\da-z]+))$/.exec(text));
  const start = parseInt(from, 36);
  const end = long === undefined ? null : start + parseInt(long, 36);
  return {
    country: must(isCountryCode(country) && country),
    start: must(unpackDate(start)),
    end: end === null ? null : must(unpackDate(end)),
  };
}

function unpackPerson(x: unknown): SharedPerson {
  const [name, child, status, issued, expires, trips, ...earlier] = must(Array.isArray(x) && x);
  const passport: Passport = {
    ...(issued !== 0 && { issued: unpackDate(issued) }),
    ...(expires !== 0 && { expires: unpackDate(expires) }),
  };
  return {
    name: must((isText(name) && name.trim().slice(0, 24)) || null),
    child: child === 1,
    status: unpackStatus(status),
    ...some({ earlier: earlier.map(unpackPermit) }),
    passport,
    trips: must(typeof trips === 'string' && { list: trips.split(',').filter(Boolean).map(unpackTrip) }).list,
  };
}

/** null: це не наш запис, зіпсований або з новішої версії застосунку. */
export function unpack(x: unknown): Shared | null {
  if (!Array.isArray(x) || x[0] !== VERSION || isObj(x)) return null;
  const [, at, people] = x;
  if (typeof at !== 'number' || !Number.isFinite(at) || !Array.isArray(people) || people.length === 0) return null;
  try {
    return { at: at * 1000, people: people.map(unpackPerson) };
  } catch {
    return null;
  }
}
