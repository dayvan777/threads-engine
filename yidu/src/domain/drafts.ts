import type { CountryCode } from '@/data/countries';
import { isCountryCode } from '@/data/countries';
import type { ISODate } from '@/lib/dates';
import { isDate, isObj, isText, list, type Obj, oneOf, readEarlier, readPassport, readStatus, readTrip, TRANSPORT } from './read';
import type { Status, Transport, Traveler, Trip } from './travel';

/** Те, що людина почала заповнювати й не зберегла. Лежить окремо від даних і в резервну копію не йде. */
export type DraftOf = {
  trip: {
    country: CountryCode;
    who: string[];
    start: ISODate | null;
    end: ISODate | null;
    open: boolean;
    rough?: boolean;
    transport?: Transport;
  };
  person: Pick<Traveler, 'name' | 'child' | 'status' | 'earlier' | 'passport'>;
  /** Відповіді зі знайомства. */
  welcome: { id: string; status: Status; trips: Trip[] };
};
export type DraftKey = keyof DraftOf;
export type Drafts = { [K in DraftKey]?: { at: number; value: DraftOf[K] } };

const MAX_AGE = 30 * 86_400_000;
const present = <V>(x: V | null): x is V => x !== null;

const dateOrNull = (x: unknown) => x === null || isDate(x);
const read: { [K in DraftKey]: (x: Obj) => DraftOf[K] | null } = {
  trip: (x) => {
    if (!isCountryCode(x.country) || !dateOrNull(x.start) || !dateOrNull(x.end)) return null;
    const [start, end] = [x.start, x.end] as (string | null)[];
    if (end !== null && (start === null || end < start)) return null;
    const transport = oneOf(x.transport, TRANSPORT);
    return {
      country: x.country,
      who: list(x.who).filter(isText),
      start,
      end,
      open: x.open === true,
      ...(x.rough === true && { rough: true }),
      ...(transport && { transport }),
    };
  },
  person: (x) =>
    typeof x.name === 'string'
      ? {
          name: x.name,
          child: x.child === true,
          status: readStatus(x.status),
          ...readEarlier(x.earlier),
          passport: readPassport(x.passport),
        }
      : null,
  welcome: (x) => {
    if (!isText(x.id)) return null;
    const me = new Set([x.id]);
    return {
      id: x.id,
      status: readStatus(x.status),
      trips: list(x.trips)
        .map((t) => readTrip(t, me))
        .filter(present),
    };
  },
};

/** Чернетки з диска: старі за місяць і зіпсовані відкидаємо мовчки. */
export function readDrafts(raw: unknown, now: number): Drafts {
  const drafts: Drafts = {};
  const take = <K extends DraftKey>(key: K) => {
    const kept = isObj(raw) ? raw[key] : null;
    if (!isObj(kept) || typeof kept.at !== 'number' || now - kept.at > MAX_AGE || !isObj(kept.value)) return;
    const value = read[key](kept.value);
    if (value) drafts[key] = { at: kept.at, value } as Drafts[K];
  };
  take('trip');
  take('person');
  take('welcome');
  return drafts;
}
