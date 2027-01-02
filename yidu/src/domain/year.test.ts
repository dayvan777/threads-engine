import type { CountryCode } from '@/data/countries';
import { toDay } from '@/lib/dates';
import type { QueueReport } from './changes';
import type { Traveler, Trip } from './travel';
import { sayTitle, yearOf, yearToShow } from './year';

const me: Traveler = { id: 'me', name: 'Я', child: false, status: { kind: 'visaFree' }, passport: {} };
let n = 0;
const trip = (country: CountryCode, start: string, end: string | null, who = ['me']): Trip => ({
  id: `t${n++}`,
  travelerIds: who,
  country,
  start,
  end,
});
const today = toDay('2026-12-25');
const of = (trips: Trip[], reports: QueueReport[] = [], year = 2026) => yearOf({ trips, me, year, today, reports });

describe('рік у числах', () => {
  it('рахує лише дні цього року і лише прожиті', () => {
    const v = of([trip('PL', '2025-12-30', '2026-01-03'), trip('AT', '2026-12-24', '2027-01-05')]);
    expect(v.days).toBe(3 + 2);
    expect(v.trips).toBe(2);
  });

  it('спільний день двох країн рахується раз, а кожній країні свій', () => {
    const v = of([trip('PL', '2026-05-01', '2026-05-03'), trip('DE', '2026-05-03', '2026-05-05')]);
    expect(v.days).toBe(5);
    expect(v.places.map((p) => [p.code, p.days])).toEqual([
      ['PL', 3],
      ['DE', 3],
    ]);
  });

  it('майбутні та чужі поїздки не враховано', () => {
    const v = of([trip('PL', '2026-12-28', '2026-12-30'), trip('CZ', '2026-04-01', '2026-04-05', ['хтось'])]);
    expect(v).toMatchObject({ days: 0, trips: 0, places: [], longest: null, crossings: 0 });
  });

  it('дні лягають у свої місяці', () => {
    const v = of([trip('PL', '2026-01-30', '2026-02-02')]);
    expect(v.months).toHaveLength(12);
    expect(v.months.slice(0, 3)).toEqual([2, 2, 0]);
  });

  it('перетин кордону це в’їзд і виїзд, які вже були цього року', () => {
    const v = of([trip('PL', '2025-12-30', '2026-01-03'), trip('AT', '2026-12-20', null), trip('CZ', '2026-04-01', '2026-04-05')]);
    expect(v.crossings).toBe(1 + 1 + 2);
  });

  it('найдовша поїздка міряється днями цього року', () => {
    const v = of([trip('PL', '2025-10-01', '2026-01-03'), trip('CZ', '2026-04-01', '2026-04-05')]);
    expect(v.longest).toMatchObject({ code: 'CZ', days: 5 });
  });

  it('у чергах рахуються лише власні заміри цього року', () => {
    const wait = (iso: string, minutes: number): QueueReport => ({
      crossingId: 'krakivets-korczowa',
      mode: 'bus',
      direction: 'out',
      minutes,
      at: new Date(`${iso}T12:00`).getTime(),
    });
    const v = of([trip('PL', '2026-04-01', '2026-04-05')], [wait('2026-04-01', 95), wait('2026-04-05', 210), wait('2025-04-05', 500)]);
    expect(v.waited).toEqual({ times: 2, minutes: 305 });
  });
});

describe('титул року', () => {
  const short = (code: CountryCode, month: number) =>
    trip(code, `2026-${String(month).padStart(2, '0')}-05`, `2026-${String(month).padStart(2, '0')}-07`);
  const titles: [string, Trip[]][] = [
    ['first', [short('PL', 3)]],
    ['shores', [trip('PL', '2026-01-10', '2026-08-20')]],
    ['season', [trip('PL', '2026-05-01', '2026-06-25'), short('CZ', 9)]],
    ['collector', ['PL', 'CZ', 'SK', 'HU', 'RO'].map((c, i) => short(c as CountryCode, i + 1))],
    ['pendulum', [short('PL', 1), short('PL', 2), short('PL', 3), short('PL', 4), short('CZ', 5)]],
    ['weekend', [short('PL', 1), short('CZ', 2), short('SK', 3)]],
    ['stork', [trip('PL', '2026-02-01', '2026-02-12'), trip('CZ', '2026-07-01', '2026-07-14')]],
  ];
  it.each(titles)('%s', (title, trips) => {
    const v = of(trips);
    expect(v.title).toBe(title);
    const said = sayTitle(v);
    expect(said.name).not.toBe('');
    // Титул однаковий для всіх: без роду й без «шановний користувач».
    expect(`${said.name} ${said.line}`).not.toMatch(/undefined|NaN|\(ла\)|\(а\)/);
  });

  it('без поїздок титулу немає', () => expect(of([]).title).toBeNull());

  it('майстер 90/180: майже весь ліміт і жодного зайвого дня', () => {
    const v = of([trip('PL', '2026-01-01', '2026-01-30'), trip('CZ', '2026-02-10', '2026-03-11'), trip('AT', '2026-04-01', '2026-04-24')]);
    expect(v.title).toBe('master');
  });
});

describe('який рік показувати', () => {
  const trips = [trip('PL', '2025-03-01', '2025-03-04'), trip('PL', '2026-03-01', '2026-03-04')];
  it('поточний, якщо в ньому вже їздили', () => expect(yearToShow(trips, me, today)).toBe(2026));
  it('на початку січня ще підбиваємо минулий', () => expect(yearToShow(trips, me, toDay('2027-01-10'))).toBe(2026));
  it('нічого, якщо поїздок ще не було', () => expect(yearToShow([], me, today)).toBeNull());
  it('запланована поїздка ще не рік', () => expect(yearToShow([trip('PL', '2027-03-01', '2027-03-04')], me, today)).toBeNull());
});
