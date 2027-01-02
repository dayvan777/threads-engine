import type { CountryCode } from '@/data/countries';
import type { StyleId } from '@/data/embroidery';
import { type Day, type ISODate, toDay, toISO } from '@/lib/dates';
import type { Pocket } from './pocket';
import { currentTrip, nextTrip, type Transport, type Traveler, type Trip, tripEnd, tripsOf, tripStart } from './travel';

/** Як людина перетинає кордон. */
export type Mode = 'bus' | 'car' | 'foot';
/** out: з України, in: в Україну. */
export type Direction = 'out' | 'in';

export type QueueReport = { crossingId: string; mode: Mode; direction: Direction; minutes: number; at: number };
export type QueueSession = {
  crossingId: string;
  mode: Mode;
  direction: Direction;
  startedAt: number;
  /** Скільки хвилин показувала черга, коли засікли час. */
  expected?: number;
};

export type Settings = {
  appearance: 'system' | 'light' | 'dark';
  mode: Mode;
  direction: Direction;
  limitReminders: boolean;
  passportReminders: boolean;
  haptics: boolean;
  sounds: boolean;
  /** Якою вишивкою вишито рушник поїздок. */
  embroidery: StyleId;
  /** «Звідки твій рід?» Назва краю або null, поки не питали. */
  region: string | null;
  /** Помічати кордон самому, за геозонами. */
  autoCross: boolean;
  /** Помітили й певні: записати самостійно, а не питати. */
  autoWrite: boolean;
  /** Чий це телефон, якщо людей у застосунку кілька. null: того, на чиї дні зараз дивляться. */
  phoneOf: string | null;
  /** Чи показувати іншим свій час у черзі, без імені. null: ще не питали. */
  shareWaits: boolean | null;
  /** Людина дивиться приклад: люди, поїздки й черги вигадані. */
  sample: boolean;
  /** Уже питали про сповіщення, більше не набридаємо. */
  remindersAsked: boolean;
  /** Поїздка, про яку рідним уже написали: Клек більше не нагадує. */
  wroteFor: string | null;
  /** До якого дня діє Зелена картка на авто. null: не записано. */
  greenCard: ISODate | null;
  /** Коли востаннє просили App Store показати вікно з відгуком. */
  reviewAsked: ISODate | null;
};

/** Усе, що застосунок пам'ятає. Живе лише на пристрої. */
export type Data = {
  travelers: Traveler[];
  activeId: string;
  trips: Trip[];
  /** Відмічені пункти списків: id поїздки → id пунктів. */
  checks: Record<string, string[]>;
  reports: QueueReport[];
  queue: QueueSession | null;
  /** Записане без дотику й ще не підтверджене. */
  pocket: Pocket | null;
  settings: Settings;
};

export const defaultSettings: Settings = {
  appearance: 'system',
  mode: 'bus',
  direction: 'out',
  limitReminders: true,
  passportReminders: true,
  haptics: true,
  sounds: true,
  embroidery: 'naddnipro',
  region: null,
  autoCross: false,
  autoWrite: false,
  phoneOf: null,
  shareWaits: null,
  sample: false,
  remindersAsked: false,
  wroteFor: null,
  greenCard: null,
  reviewAsked: null,
};

export const emptyData = (): Data => ({
  travelers: [],
  activeId: '',
  trips: [],
  checks: {},
  reports: [],
  queue: null,
  pocket: null,
  settings: { ...defaultSettings },
});

export const saveTrip = (data: Data, trip: Trip): Data => ({
  ...data,
  trips: data.trips.some((t) => t.id === trip.id) ? data.trips.map((t) => (t.id === trip.id ? trip : t)) : [...data.trips, trip],
});

export function removeTrip(data: Data, id: string): Data {
  const { [id]: _, ...checks } = data.checks;
  return { ...data, checks, trips: data.trips.filter((t) => t.id !== id) };
}

/** За скільки днів до плану відмітка про в'їзд ще вважається початком цієї поїздки. */
export const EARLY = 3;

export type CheckIn = {
  id: string;
  travelerIds: string[];
  country: CountryCode;
  on: Day;
  transport?: Transport;
  crossingId?: string;
};

/** Що станеться, якщо людина перетне кордон просто зараз. country: null, коли здогадатись нема з чого. */
export type Crossing = { kind: 'in' | 'out'; country: CountryCode | null; travelerIds: string[]; transport?: Transport };

export function crossingNow({ trips }: Pick<Data, 'trips'>, me: Traveler, today: Day): Crossing {
  const of = (kind: Crossing['kind'], t: Trip | undefined, who: string[]): Crossing => ({
    kind,
    country: t?.country ?? null,
    travelerIds: who,
    transport: t?.transport,
  });
  const here = currentTrip(trips, me, today);
  if (here) return of('out', here, here.travelerIds);
  const plan = nextTrip(trips, me, today);
  if (plan && tripStart(plan) <= today + EARLY) return of('in', plan, plan.travelerIds);
  const last = tripsOf(trips, me)
    .filter((t) => tripStart(t) <= today)
    .sort((a, b) => tripStart(b) - tripStart(a))[0];
  return of('in', last, [me.id]);
}

/** Після відмітки людині потрібен кордон у зворотний бік. */
const facing = (data: Data, who: string[], direction: Direction): Data =>
  who.includes(data.activeId) ? { ...data, settings: { ...data.settings, direction } } : data;

const sameTravelers = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

/** Закриває днем `on` ті з поїздок, де ці люди. Хто не виїхав разом з ними, для того поїздка триває. */
const leaving = (trips: Trip[], who: string[], on: Day, active: (t: Trip) => boolean, idFor: (t: Trip) => string): Trip[] =>
  trips.flatMap((t): Trip[] => {
    const gone = t.travelerIds.filter((id) => who.includes(id));
    if (gone.length === 0 || !active(t)) return [t];
    const staying = t.travelerIds.filter((id) => !who.includes(id));
    const closed = { ...t, travelerIds: gone, end: toISO(on) };
    return staying.length ? [closed, { ...t, id: idFor(t), travelerIds: staying }] : [closed];
  });

export function checkIn(before: Data, { id, travelerIds, country, on, transport, crossingId }: CheckIn): Data {
  const data = facing(before, travelerIds, 'in');
  const planned = data.trips.find(
    (t) =>
      t.country === country &&
      sameTravelers(t.travelerIds, travelerIds) &&
      tripStart(t) >= on &&
      tripStart(t) <= on + EARLY &&
      (t.end === null || toDay(t.end) > on),
  );
  // Двічі за кордоном одночасно не буває: в'їхали сюди, отже звідти вже виїхали.
  const others = {
    ...data,
    trips: leaving(
      data.trips,
      travelerIds,
      on,
      (t) => t !== planned && t.end === null && tripStart(t) <= on,
      (t) => `${t.id}-${id}`,
    ),
  };
  if (planned)
    return saveTrip(others, {
      ...planned,
      start: toISO(on),
      ...(transport && { transport }),
      ...(crossingId && { crossingId }),
    });
  return saveTrip(others, {
    id,
    travelerIds,
    country,
    start: toISO(on),
    end: null,
    ...(transport && { transport }),
    ...(crossingId && { crossingId }),
  });
}

export function checkOut(data: Data, travelerIds: string[], on: Day, newId: () => string): Data {
  return {
    ...facing(data, travelerIds, 'out'),
    trips: leaving(data.trips, travelerIds, on, (t) => tripStart(t) <= on && tripEnd(t, on) >= on, newId),
  };
}

export function saveTraveler(data: Data, traveler: Traveler): Data {
  const exists = data.travelers.some((t) => t.id === traveler.id);
  return {
    ...data,
    travelers: exists ? data.travelers.map((t) => (t.id === traveler.id ? traveler : t)) : [...data.travelers, traveler],
  };
}

export function removeTraveler(data: Data, id: string): Data {
  if (data.travelers.length <= 1) return data;
  const travelers = data.travelers.filter((t) => t.id !== id);
  return {
    ...data,
    travelers,
    activeId: data.activeId === id ? travelers[0].id : data.activeId,
    trips: data.trips.map((t) => ({ ...t, travelerIds: t.travelerIds.filter((x) => x !== id) })).filter((t) => t.travelerIds.length > 0),
  };
}

export function toggleCheck(data: Data, tripId: string, itemId: string): Data {
  const done = data.checks[tripId] ?? [];
  const next = done.includes(itemId) ? done.filter((x) => x !== itemId) : [...done, itemId];
  return { ...data, checks: { ...data.checks, [tripId]: next } };
}
