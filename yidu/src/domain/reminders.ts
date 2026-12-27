import { country } from '@/data/countries';
import { addMonths, at, type Day, toDay } from '@/lib/dates';
import { dateRange, dayMonth, dayMonthYear, days } from '@/lib/uk';
import { countedParts, currentTrip, overview, permitOn, type Traveler, type Trip, tripEnd, tripStart } from './travel';

export type Reminder = {
  id: string;
  kind: 'limit' | 'trip' | 'passport' | 'plus';
  day: Day;
  title: string;
  body: string;
  /** Що відкрити після дотику. */
  href: string;
};

type Input = {
  trips: readonly Trip[];
  travelers: readonly Traveler[];
  now: Day;
  limit: boolean;
  passport: boolean;
};

const BEFORE_LIMIT = [14, 7, 3, 1];
const HOUR = 10;

/** Десята ранку того дня за годинником телефона. */
export const fireAt = (day: Day): Date => at(day, HOUR);

/** Які сповіщення варто поставити зараз. Сьогоднішні теж тут: чи минула вже їхня година, вирішує той, хто ставить. */
export function planReminders({ trips, travelers, now, limit, passport }: Input): Reminder[] {
  const list: Reminder[] = [];
  const add = (r: Reminder) => r.day >= now && list.push(r);

  if (limit) {
    for (const person of travelers) {
      const here = currentTrip(trips, person, now);
      if (!here) continue;
      // Поки діє захист чи посвідка, дні не йдуть. Рахуємо від першого, який уже рахується.
      const [counted] = countedParts(here.country, person, { start: now, end: here.end === null ? Infinity : tripEnd(here, now) });
      if (!counted) continue;
      const { until } = overview(trips, person, counted.start, now);
      // Якщо людина й так виїжджає раніше, лякати її лімітом немає сенсу.
      if (until === null || (here.end !== null && tripEnd(here, now) < until)) continue;
      for (const n of BEFORE_LIMIT)
        add({
          id: `limit-${person.id}-${n}`,
          kind: 'limit',
          day: until - n,
          title: `${person.name}: ${n === 1 ? 'завтра останній день' : `ще ${days(n)} до ліміту`}`,
          body: `Останній день у Шенгені: ${dayMonth(until)}. День виїзду теж рахується.`,
          href: '/',
        });
    }

    for (const trip of trips) {
      const start = tripStart(trip);
      if (start <= now) continue;
      const place = country(trip.country);
      add({
        id: `trip-${trip.id}`,
        kind: 'trip',
        day: start - 1,
        title: 'Завтра в дорогу',
        body: `Поїздка ${place.to}, ${dateRange(start, tripEnd(trip, now))}. Перевір список: паспорти, страховка, квитки.`,
        href: `/trip?id=${trip.id}`,
      });
    }
  }

  if (passport) {
    for (const person of travelers) {
      if (!person.passport.expires) continue;
      const expires = toDay(person.passport.expires);
      for (const months of [6, 3]) {
        const day = addMonths(expires, -months);
        add({
          id: `passport-${person.id}-${months}`,
          kind: 'passport',
          day,
          title: `${person.name}: паспорт діє до ${dayMonthYear(expires)}`,
          body:
            months === 6
              ? 'Для поїздки він має діяти ще три місяці після виїзду. Час подати на новий.'
              : permitOn(person, day)
                ? 'Лишилось три місяці. Подай на новий завчасно.'
                : 'Відсьогодні з ним уже не можна планувати нові поїздки до Шенгену.',
          href: `/traveler?id=${person.id}`,
        });
      }
    }
  }

  return list.sort((a, b) => a.day - b.day);
}

/** Обіцяне попередження перед першим списанням за Плюс. */
export const renewalReminder = ({ day, last }: { day: Day; last: Day }): Reminder => ({
  id: 'plus-renewal',
  kind: 'plus',
  day,
  title: 'Безкоштовний час добігає кінця',
  body: `Їду Плюс безкоштовний до ${dayMonth(last)}. Потім App Store спише оплату. Передумаєш, скасуй завчасно.`,
  href: '/plus',
});
