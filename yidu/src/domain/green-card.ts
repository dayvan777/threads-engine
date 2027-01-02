import { type Day, type ISODate, toDay } from '@/lib/dates';
import { type Trip, tripEnd, tripStart } from './travel';

/** Чи діє Зелена картка до кінця поїздки. Дати виїзду немає: дивимось на день в'їзду. */
export const covers = (until: ISODate, trip: Trip): boolean => toDay(until) >= (trip.end ? toDay(trip.end) : tripStart(trip));

/** Найближча поїздка на авто, на яку картки не вистачить. */
export const uncovered = (until: ISODate, trips: readonly Trip[], now: Day): Trip | undefined =>
  trips.filter((t) => t.transport === 'car' && tripEnd(t, now) >= now && !covers(until, t)).sort((a, b) => tripStart(a) - tripStart(b))[0];
