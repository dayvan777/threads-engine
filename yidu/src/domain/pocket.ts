import { country, type CountryCode } from '@/data/countries';
import { type Day, toDay, toISO } from '@/lib/dates';
import { dayMonth } from '@/lib/uk';
import { checkIn, checkOut, type Data, type Direction, EARLY } from './changes';
import type { Word } from './fences';
import { type Traveler, type Trip, tripStart } from './travel';

/** Один бік перетину: звідси виїхали або сюди в'їхали. */
export type Pass = {
  kind: 'in' | 'out';
  country: CountryCode;
  on: Day;
  /** Кордон випав на північ: у штампі може стояти й цей день. */
  doubt?: Day;
  /** Коли телефон це помітив. Від нього й номер поїздки: той самий перетин двічі не запишеться. */
  at: number;
  crossingId?: string;
};
type Told = Pass & { who: string[] };

/** Записане без дотику, доки людина його не підтвердила. Пам'ятає, як було, щоб «Скасувати» повернуло все. */
export type Pocket = { passes: Told[]; before: Trip[]; after: Trip[]; direction: Direction };

export const sameTrip = (a: Trip, b: Trip) => JSON.stringify(a) === JSON.stringify(b);

/** Змінили ці поїздки руками: отже людина вже розібралась сама, і підтверджувати нічого. */
export const pocketOf = ({ pocket, trips }: Pick<Data, 'pocket' | 'trips'>): Pocket | null =>
  pocket?.after.length && pocket.after.every((a) => trips.some((t) => sameTrip(t, a))) ? pocket : null;

/** У плані вся родина, а телефон знає лише про свого власника: його частину відділяємо, решта лишається в плані. */
function split(data: Data, who: string[], country: CountryCode, on: Day, id: string): Data {
  const plan = data.trips.find(
    (t) =>
      t.country === country &&
      t.travelerIds.length > who.length &&
      who.every((x) => t.travelerIds.includes(x)) &&
      tripStart(t) >= on &&
      tripStart(t) <= on + EARLY &&
      (t.end === null || toDay(t.end) > on),
  );
  if (!plan) return data;
  const rest = { ...plan, id: `${plan.id}-${id}`, travelerIds: plan.travelerIds.filter((x) => !who.includes(x)) };
  return { ...data, trips: data.trips.flatMap((t) => (t === plan ? [{ ...plan, travelerIds: who }, rest] : [t])) };
}

function put(data: Data, { kind, country, on, at, crossingId, who }: Told): Data {
  const id = `auto-${at.toString(36)}`;
  let n = 0;
  if (kind === 'out') return checkOut(data, who, on, () => `${id}-${++n}`);
  return checkIn(split(data, who, country, on, id), { id, travelerIds: who, country, on, crossingId });
}

function noted(clean: Data, next: Data, passes: Told[]): Data {
  const after = next.trips.filter((t) => !clean.trips.some((c) => sameTrip(c, t)));
  // Усе це вже було в записах: підтверджувати нічого.
  if (after.length === 0) return clean;
  const before = clean.trips.filter((c) => !next.trips.some((t) => sameTrip(t, c)));
  return { ...next, pocket: { passes, before, after, direction: clean.settings.direction } };
}

/** Записує перетини. Якщо попередні ще не підтверджено, нові лягають до них: картка й «Скасувати» одні на всіх. */
export function recordPocket(data: Data, who: string[], passes: readonly Pass[]): Data {
  const told = passes.map((p) => ({ ...p, who }));
  return noted(undoPocket(data), told.reduce(put, data), [...(pocketOf(data)?.passes ?? []), ...told]);
}

export const keepPocket = (data: Data): Data => ({ ...data, pocket: null });

/** Повертає поїздки такими, якими вони були до запису, зокрема закриту попередню. */
export function undoPocket(data: Data): Data {
  const pocket = pocketOf(data);
  if (!pocket) return keepPocket(data);
  const mine = new Set(pocket.after.map((t) => t.id));
  const was = new Map(pocket.before.map((t) => [t.id, t]));
  const trips = data.trips.flatMap((t) => {
    const old = was.get(t.id);
    was.delete(t.id);
    return old ? [old] : mine.has(t.id) ? [] : [t];
  });
  return { ...data, trips: [...trips, ...was.values()], settings: { ...data.settings, direction: pocket.direction }, pocket: null };
}

/** Той самий запис наново: з іншими людьми або іншим днем. */
export function amendPocket(data: Data, change: (pass: Told) => Told): Data {
  const pocket = pocketOf(data);
  if (!pocket) return data;
  const clean = undoPocket(data);
  const passes = pocket.passes.map(change);
  return noted(clean, passes.reduce(put, clean), passes);
}

/** Чий це телефон: кордон він перетинає разом із цією людиною, хоч у застосунку зараз дивляться на дні іншої. */
export const ownerOf = ({ travelers, activeId, settings }: Pick<Data, 'travelers' | 'activeId' | 'settings'>): Traveler | undefined =>
  travelers.find((t) => t.id === settings.phoneOf) ?? travelers.find((t) => t.id === activeId) ?? travelers[0];

/** Поїздка, у якій лежить цей перетин. */
export const tripOf = (trips: readonly Trip[], { kind, country, on }: Pass, who: string): Trip | undefined =>
  trips.find((t) => t.travelerIds.includes(who) && t.country === country && (kind === 'in' ? t.start : t.end) === toISO(on));

/** «В'їзд до Польщі», «Виїзд з Польщі». */
export const passName = ({ kind, country: code }: Pick<Pass, 'kind' | 'country'>): string =>
  kind === 'in' ? `В'їзд ${country(code).to}` : `Виїзд ${country(code).from}`;

/** Сповіщення про щойно записане: що саме, яким днем і що з цим можна зробити. */
export function pocketWord(data: Data, passes: readonly Pass[], who: string): Word {
  const last = passes[passes.length - 1];
  const closed = passes.find((p) => p !== last && p.kind === 'out');
  const name = data.travelers.length > 1 && data.travelers.find((t) => t.id === who)?.name;
  const trip = tripOf(data.trips, last, who);
  return {
    id: 'fence-wrote',
    title: `Записано ${passName(last).replace('В', 'в')}`,
    body: [
      `${name ? `${name}, ` : ''}${dayMonth(last.on)}${closed ? `, а поїздку ${country(closed.country).to} закрито` : ''}.`,
      passes.some((p) => p.doubt !== undefined)
        ? 'Кордон випав на північ, тож торкнись і звір день.'
        : name
          ? 'Їдеш не наодинці? Торкнись і додай інших.'
          : 'Щось не так? Торкнись і виправ.',
    ].join(' '),
    href: trip ? `/trip?id=${trip.id}` : '/',
  };
}
