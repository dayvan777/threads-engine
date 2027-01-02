import { country, type CountryCode } from '@/data/countries';
import { at, type Day, fromParts, yearMonth } from '@/lib/dates';
import { days as sayDays, plural } from '@/lib/uk';
import type { QueueReport } from './changes';
import { LIMIT, mergeStays, overstay, type Stay, usedOn } from './schengen';
import { countedStays, type Traveler, type Trip, tripEnd, tripsOf, tripStart } from './travel';

/** Титул року. Жартівливий, без роду і без оцінок: хто скільки їздить, нікого не стосується. */
export type TitleId = 'first' | 'shores' | 'season' | 'collector' | 'master' | 'pendulum' | 'weekend' | 'stork';

export type YearView = {
  year: number;
  /** Днів за кордоном: спільний день двох країн рахується раз. */
  days: number;
  trips: number;
  /** Скільки разів перетнуто кордон: в'їзди і виїзди, які вже були. */
  crossings: number;
  places: { code: CountryCode; days: number; trips: number }[];
  longest: { code: CountryCode; days: number; start: Day; end: Day } | null;
  /** Днів у дорозі за кожен місяць. */
  months: number[];
  /** Черги, поміряні власним таймером. */
  waited: { times: number; minutes: number };
  /** Найбільше днів у вікні 180 за цей рік. */
  peak: number;
  title: TitleId | null;
};

const LONG = 45;
const SHORT = 4;

const length = (s: Stay) => s.end - s.start + 1;
const total = (stays: readonly Stay[]) => mergeStays([...stays]).reduce((sum, s) => sum + length(s), 0);
const clip = (s: Stay, to: Stay): Stay | null =>
  s.end < to.start || s.start > to.end ? null : { start: Math.max(s.start, to.start), end: Math.min(s.end, to.end) };

type Ask = { trips: readonly Trip[]; me: Traveler; year: number; today: Day; reports: readonly QueueReport[] };

/** Підсумки одного року однієї людини. Лише те, що вже було: плани сюди не йдуть. */
export function yearOf({ trips, me, year, today, reports }: Ask): YearView {
  const span: Stay = { start: fromParts(year, 1, 1), end: Math.min(today, fromParts(year, 12, 31)) };
  const own = tripsOf(trips, me).flatMap((trip) => {
    const part = clip({ start: tripStart(trip), end: tripEnd(trip, today) }, span);
    return part ? [{ trip, part }] : [];
  });
  const parts = own.map((o) => o.part);
  const places = new Map<CountryCode, { code: CountryCode; days: number; trips: number }>();
  for (const { trip, part } of own) {
    const was = places.get(trip.country);
    places.set(trip.country, { code: trip.country, days: (was?.days ?? 0) + length(part), trips: (was?.trips ?? 0) + 1 });
  }
  const within = (day: Day) => day >= span.start && day <= span.end;
  const longest = own.reduce<YearView['longest']>(
    (best, { trip, part }) => (best && best.days >= length(part) ? best : { code: trip.country, days: length(part), ...part }),
    null,
  );
  const months = Array.from({ length: 12 }, (_, m) => {
    const month: Stay = { start: fromParts(year, m + 1, 1), end: fromParts(year, m + 2, 1) - 1 };
    return total(parts.map((p) => clip(p, month)).filter((p) => p !== null));
  });
  const [from, to] = [at(span.start).getTime(), at(fromParts(year + 1, 1, 1)).getTime()];
  const waits = reports.filter((r) => r.at >= from && r.at < to);
  // Пік ліміту буває лише в останній день якоїсь поїздки.
  const stays = countedStays(trips, me, today);
  const ends = parts.map((p) => p.end);
  const view = {
    year,
    days: total(parts),
    trips: own.length,
    crossings: own.reduce(
      (sum, { trip }) => sum + (within(tripStart(trip)) ? 1 : 0) + (trip.end !== null && within(tripEnd(trip, today)) ? 1 : 0),
      0,
    ),
    places: [...places.values()].sort((a, b) => b.days - a.days || b.trips - a.trips),
    longest,
    months,
    waited: { times: waits.length, minutes: waits.reduce((sum, r) => sum + r.minutes, 0) },
    peak: Math.max(0, ...ends.map((d) => usedOn(stays, d))),
  };
  const over = ends.some((d) => overstay(stays, d) > 0);
  return { ...view, title: titleOf(view, over) };
}

function titleOf({ trips, days, places, longest, peak }: Omit<YearView, 'title'>, over: boolean): TitleId | null {
  if (trips === 0 || !longest) return null;
  if (days >= 183) return 'shores';
  if (longest.days >= LONG) return 'season';
  if (places.length >= 5) return 'collector';
  if (peak >= LIMIT - 10 && !over) return 'master';
  if (trips === 1) return 'first';
  if (trips >= 4 && Math.max(...places.map((p) => p.trips)) / trips >= 0.7) return 'pendulum';
  if (trips >= 3 && days / trips <= SHORT) return 'weekend';
  return 'stork';
}

/** Як звучить титул і чому саме він. */
export function sayTitle({ title, trips, places, longest, peak }: YearView): { name: string; line: string } {
  switch (title) {
    case 'shores':
      return { name: 'Серце на два береги', line: 'Понад пів року не вдома. Своє є і тут, і там.' };
    case 'season':
      return { name: 'Сезонний птах', line: `Один довгий політ на ${sayDays(longest?.days ?? 0)} замість десяти коротких.` };
    case 'collector':
      return {
        name: 'Збирач нашивок',
        line: `${places.length} ${plural(places.length, 'країна', 'країни', 'країн')} за рік. На куртці скоро не вистачить місця.`,
      };
    case 'master':
      return { name: 'Майстер 90/180', line: `${sayDays(peak)} з ${LIMIT} і жодного зайвого.` };
    case 'first':
      return { name: 'Перша ластівка', line: 'Одна поїздка, а рушник уже почато.' };
    case 'pendulum':
      return {
        name: 'Дорожній маятник',
        line: `Туди й назад, ${trips} ${plural(trips, 'раз', 'рази', 'разів')}. ${places[0] ? `${country(places[0].code).name} уже вітається.` : ''}`.trim(),
      };
    case 'weekend':
      return { name: 'Людина вихідних', line: "У п'ятницю там, у понеділок тут." };
    default:
      return { name: 'Лелека', line: "Летить далеко, а гніздо пам'ятає." };
  }
}

/** До якого числа січня ще цікаво дивитись на минулий рік. */
const FRESH = 31;

/** Рік, який варто показати: цей, а в січні ще минулий. null, коли розповідати нічого. */
export function yearToShow(trips: readonly Trip[], me: Traveler, today: Day): number | null {
  const been = tripsOf(trips, me).filter((t) => tripStart(t) <= today);
  const { year } = yearMonth(today);
  const has = (y: number) => been.some((t) => tripStart(t) < fromParts(y + 1, 1, 1) && tripEnd(t, today) >= fromParts(y, 1, 1));
  if (today - fromParts(year, 1, 1) < FRESH && has(year - 1)) return year - 1;
  if (has(year)) return year;
  const last = been.map((t) => yearMonth(tripEnd(t, today)).year).sort((a, b) => b - a)[0];
  return last ?? null;
}
