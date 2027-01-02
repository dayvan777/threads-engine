import type { Day } from '@/lib/dates';
import { countedParts, currentTrip, overview, type Traveler, type Trip, tripEnd } from './travel';

/** За скільки днів до останнього час подбати про дорогу назад: ще є з чого вибрати і рейс, і день. */
export const HOME_AT = 10;

/** Останній день, коли людина ще може бути там, де вона зараз. null: дні не йдуть, їх уже немає або вона виїде раніше. */
export function lastDay(trips: readonly Trip[], person: Traveler, now: Day): { trip: Trip; until: Day } | null {
  const trip = currentTrip(trips, person, now);
  if (!trip) return null;
  const end = trip.end === null ? Infinity : tripEnd(trip, now);
  // Поки діє захист чи посвідка, дні не йдуть. Рахуємо від першого, який уже рахується.
  const [counted] = countedParts(trip.country, person, { start: now, end });
  if (!counted) return null;
  const { until } = overview(trips, person, counted.start, now);
  return until === null || end < until ? null : { trip, until };
}

/** Кому час шукати дорогу додому. until: null, коли ліміт уже позаду. Записана вчасна дата виїзду знімає питання. */
export function homeward(trips: readonly Trip[], person: Traveler, now: Day): { trip: Trip; until: Day | null } | null {
  const last = lastDay(trips, person, now);
  if (last) return last.until - now <= HOME_AT && !leavesBy(last.trip, now, last.until) ? last : null;
  const trip = currentTrip(trips, person, now);
  return trip && !leavesBy(trip, now, now) && overview(trips, person, now, now).over > 0 ? { trip, until: null } : null;
}

const leavesBy = (trip: Trip, now: Day, day: Day) => trip.end !== null && tripEnd(trip, now) <= day;

/** Хто в якій поїздці має збиратись першим. Одна поїздка, одне нагадування, скільки б людей у ній не було. */
export function homeDays(trips: readonly Trip[], travelers: readonly Traveler[], now: Day): { trip: Trip; who: Traveler[]; until: Day }[] {
  const all = travelers.flatMap((who) => {
    const last = lastDay(trips, who, now);
    return last && !leavesBy(last.trip, now, last.until) ? [{ ...last, who }] : [];
  });
  return [...new Set(all.map((x) => x.trip))].map((trip) => {
    const here = all.filter((x) => x.trip === trip);
    const until = Math.min(...here.map((x) => x.until));
    return { trip, until, who: here.filter((x) => x.until === until).map((x) => x.who) };
  });
}
