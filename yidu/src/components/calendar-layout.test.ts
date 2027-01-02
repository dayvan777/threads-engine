import { dayOfMonth, toDay } from '@/lib/dates';
import { monthWeeks, type Week, weekBands, weekTrips } from './calendar-layout';

const numbers = (weeks: Week[]) => weeks.map((w) => w.map((d) => (d === null ? 0 : dayOfMonth(d))));
const week = (monday: string) => Array.from({ length: 7 }, (_, i) => toDay(monday) + i);

describe('тижні місяця', () => {
  it('порожні клітинки на початку і в кінці', () => {
    const weeks = numbers(monthWeeks(toDay('2027-01-01')));
    expect(weeks[0]).toEqual([0, 0, 0, 0, 1, 2, 3]);
    expect(weeks).toHaveLength(5);
  });

  it('тижні, які вже минули, не займають місця', () => {
    expect(numbers(monthWeeks(toDay('2026-12-01'), toDay('2026-12-25')))).toEqual([
      [21, 22, 23, 24, 25, 26, 27],
      [28, 29, 30, 31, 0, 0, 0],
    ]);
  });
});

describe('смуга вибраних днів', () => {
  const start = toDay('2026-12-28');
  const until = toDay('2027-01-18');

  it('дні понад ліміт відокремлені від дозволених', () => {
    const value = { start, end: toDay('2027-01-30') };
    expect(weekBands(week('2027-01-04'), value, until)).toEqual([{ from: 0, to: 6, kind: 'range', left: 'row', right: 'row' }]);
    expect(weekBands(week('2027-01-18'), value, until)).toEqual([
      { from: 0, to: 0, kind: 'range', left: 'row', right: 'flat' },
      { from: 1, to: 6, kind: 'over', left: 'flat', right: 'row' },
    ]);
    expect(weekBands(week('2027-01-25'), value, until)).toEqual([{ from: 0, to: 5, kind: 'over', left: 'row', right: 'edge' }]);
  });

  it('поки виїзду немає, смуга показує, до якого дня можна', () => {
    const value = { start, end: null };
    expect(weekBands(week('2026-12-28'), value, until)).toEqual([{ from: 0, to: 6, kind: 'free', left: 'edge', right: 'row' }]);
    expect(weekBands(week('2027-01-18'), value, until)).toEqual([{ from: 0, to: 0, kind: 'free', left: 'row', right: 'edge' }]);
    expect(weekBands(week('2027-01-25'), value, until)).toEqual([]);
  });

  it('без ліміту смуги до вибору виїзду немає', () => {
    expect(weekBands(week('2026-12-28'), { start, end: null }, undefined)).toEqual([]);
    expect(weekBands(week('2026-12-28'), { start: null, end: null }, undefined)).toEqual([]);
  });

  it("в'їхати не можна зовсім: увесь вибір понад ліміт", () => {
    expect(weekBands(week('2026-12-28'), { start, end: start + 2 }, null)).toEqual([
      { from: 0, to: 2, kind: 'over', left: 'edge', right: 'edge' },
    ]);
  });

  it('порожні клітинки місяця смугу обривають', () => {
    const last = [...week('2026-12-28').slice(0, 4), null, null, null];
    expect(weekBands(last, { start, end: toDay('2027-01-10') }, until)).toEqual([
      { from: 0, to: 3, kind: 'range', left: 'edge', right: 'row' },
    ]);
  });
});

describe('поїздки в календарі', () => {
  const austria = { id: 'a', start: toDay('2027-01-03'), end: toDay('2027-01-10'), name: 'Австрія', code: 'AT' };

  it('кожен тиждень має свій відрізок', () => {
    expect(weekTrips(week('2026-12-28'), [austria])).toEqual([{ from: 6, to: 6, first: true, last: false, trip: austria }]);
    expect(weekTrips(week('2027-01-04'), [austria])).toEqual([{ from: 0, to: 6, first: false, last: true, trip: austria }]);
    expect(weekTrips(week('2027-01-11'), [austria])).toEqual([]);
  });

  it('день належить одній поїздці, навіть коли вони перетинаються', () => {
    const poland = { id: 'p', start: toDay('2027-01-08'), end: toDay('2027-01-13'), name: 'Польща', code: 'PL' };
    expect(weekTrips(week('2027-01-04'), [austria, poland]).map(({ from, to, trip }) => [trip.code, from, to])).toEqual([['AT', 0, 6]]);
    expect(weekTrips(week('2027-01-11'), [austria, poland]).map(({ from, to, trip }) => [trip.code, from, to])).toEqual([['PL', 0, 2]]);
  });
});
