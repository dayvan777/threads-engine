import { country } from '@/data/countries';
import type { Guest } from '@/domain/kin';
import { sayShort } from '@/domain/say';
import { currentTrip, nextTrip, type Overview, overview, tripStart } from '@/domain/travel';
import { type Day, toDay } from '@/lib/dates';
import { capitalize, dayMonth, relativeDay } from '@/lib/uk';

/** Де людина зараз або коли їде: про це рідні питають частіше, ніж про дні. */
export function whereIs({ traveler, trips }: Guest, today: Day): { title: string; line: string } | null {
  const here = currentTrip(trips, traveler, today);
  if (here)
    return {
      title: `Зараз ${country(here.country).in}`,
      line: `${today - tripStart(here) + 1}-й день${here.end ? `, виїзд ${relativeDay(toDay(here.end), today)}` : ''}`,
    };
  const next = nextTrip(trips, traveler, today);
  if (next)
    return {
      title: `${capitalize(relativeDay(tripStart(next), today))} ${country(next.country).to}`,
      line: next.end ? `Повернення ${dayMonth(toDay(next.end))}` : 'Дати повернення ще немає',
    };
  return null;
}

export const countOf = ({ traveler, trips }: Guest, today: Day): Overview => overview(trips, traveler, today, today);

/** Рядок під іменем у списку: місце, а коли людина вдома, то її дні. */
export function lineOf(guest: Guest, today: Day): string {
  const place = whereIs(guest, today);
  return place ? `${place.title}, ${place.line[0].toLowerCase()}${place.line.slice(1)}` : capitalize(sayShort(countOf(guest, today)));
}
