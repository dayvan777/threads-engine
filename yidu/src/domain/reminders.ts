import { country } from '@/data/countries';
import { addMonths, at, type Day, type ISODate, toDay } from '@/lib/dates';
import { dateRange, dayMonth, dayMonthYear, days } from '@/lib/uk';
import { uncovered } from './green-card';
import { HOME_AT, homeDays, lastDay } from './homeward';
import { names } from './say';
import { permitOn, type Traveler, type Trip, tripEnd, tripStart } from './travel';

export type Reminder = {
  id: string;
  kind: 'limit' | 'home' | 'trip' | 'passport' | 'car' | 'plus';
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
  /** До якого дня діє Зелена картка, якщо людина це записала. */
  greenCard?: ISODate | null;
};

const BEFORE_LIMIT = [14, 7, 3, 1];
/** За скільки днів до кінця Зеленої картки шукати нову. */
export const CARD_AT = 7;
const HOUR = 10;

/** Десята ранку того дня за годинником телефона. */
export const fireAt = (day: Day): Date => at(day, HOUR);

/** Які сповіщення варто поставити зараз. Сьогоднішні теж тут: чи минула вже їхня година, вирішує той, хто ставить. */
export function planReminders({ trips, travelers, now, limit, passport, greenCard }: Input): Reminder[] {
  const list: Reminder[] = [];
  const add = (r: Reminder) => r.day >= now && list.push(r);

  if (limit) {
    for (const person of travelers) {
      // Якщо людина й так виїжджає раніше, лякати її лімітом немає сенсу.
      const last = lastDay(trips, person, now);
      if (!last) continue;
      const { until } = last;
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

    for (const { trip, who, until } of homeDays(trips, travelers, now))
      add({
        id: `home-${trip.id}`,
        kind: 'home',
        day: until - HOME_AT,
        title: `${names(who)}: час додому`,
        body: `Останній день у Шенгені ${dayMonth(until)}. Вибери день дороги із запасом на чергу.`,
        href: '/',
      });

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

  // Строк людина записала сама, саме щоб про нього нагадали, тож окремого перемикача тут немає.
  if (greenCard) {
    const until = toDay(greenCard);
    const trip = uncovered(greenCard, trips, now);
    add({
      id: 'green-card',
      kind: 'car',
      day: until - CARD_AT,
      title: `Зелена картка діє до ${dayMonth(until)}`,
      body: trip
        ? `На поїздку ${country(trip.country).to}, ${dateRange(tripStart(trip), tripEnd(trip, now))}, її не вистачить. Оформи нову завчасно.`
        : 'Знову за кермо? Нова починає діяти лише наступного дня після покупки.',
      href: '/green-card',
    });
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
