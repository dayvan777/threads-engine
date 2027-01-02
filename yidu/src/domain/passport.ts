import type { CountryCode } from '@/data/countries';
import type { Day } from '@/lib/dates';
import { daysAway, type Traveler, type Trip, tripEnd, tripsOf, tripStart } from './travel';

export type Sewn = { trip: Trip; start: Day; end: Day; days: number; /** Ще триває. */ open: boolean };
export type Place = { code: CountryCode; trips: number; days: number; last: Day };
export type PassportView = {
  /** Поїздки, які вже були або тривають: найновіша перша. */
  sewn: Sewn[];
  /** Заплановані: на рушнику вони накреслені крейдою. Найближча остання, одразу над вишитими. */
  chalk: Sewn[];
  /** Країни, за які вже є нашивка: спершу ті, де був найдовше. */
  places: Place[];
  /** Скільки днів за кордоном, день на стику двох країн рахується раз. */
  days: number;
};

/** Уся історія поїздок однієї людини так, як її показує «Паспорт». */
export function passportOf(trips: readonly Trip[], me: Traveler, today: Day): PassportView {
  const all = tripsOf(trips, me)
    .map((trip): Sewn => {
      const start = tripStart(trip);
      const end = tripEnd(trip, today);
      return { trip, start, end, days: end - start + 1, open: start <= today && (trip.end === null || end >= today) };
    })
    .sort((a, b) => b.start - a.start);
  const sewn = all.filter((t) => t.start <= today);
  const places = new Map<CountryCode, Place>();
  for (const { trip, start, days } of sewn) {
    const was = places.get(trip.country);
    places.set(trip.country, {
      code: trip.country,
      trips: (was?.trips ?? 0) + 1,
      days: (was?.days ?? 0) + days,
      last: Math.max(was?.last ?? start, start),
    });
  }
  return {
    sewn,
    chalk: all.filter((t) => t.start > today),
    places: [...places.values()].sort((a, b) => b.days - a.days || b.last - a.last),
    days: daysAway(
      sewn.map((t) => t.trip),
      today,
    ),
  };
}
