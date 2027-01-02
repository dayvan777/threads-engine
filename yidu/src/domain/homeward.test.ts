import { toDay, toISO } from '@/lib/dates';
import { HOME_AT, homeward } from './homeward';
import type { Traveler, Trip } from './travel';

const TODAY = toDay('2026-12-25');
const iso = (offset: number) => toISO(TODAY + offset);
const olena: Traveler = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
/** Поїздка, після якої з сьогоднішнім днем включно лишається `left`. */
const there = (left: number, extra: Partial<Trip> = {}): Trip => ({
  id: 't',
  travelerIds: ['a'],
  country: 'PL',
  start: iso(left - 89),
  end: null,
  ...extra,
});
const home = (...trips: Trip[]) => homeward(trips, olena, TODAY);

it('мовчить, поки днів багато, і озивається за десять до останнього', () => {
  expect(home(there(HOME_AT + 1))).toBeNull();
  expect(home(there(HOME_AT))).toMatchObject({ until: TODAY + HOME_AT });
  expect(home(there(0))).toMatchObject({ until: TODAY });
});

it('ліміт уже позаду: дорога додому потрібна ще більше', () => {
  expect(home(there(-3))).toMatchObject({ until: null, trip: { id: 't' } });
});

it('вчасну дату виїзду вже записано: питання знято', () => {
  expect(home(there(5, { end: iso(5) }))).toBeNull();
  expect(home(there(5, { end: iso(2) }))).toBeNull();
  expect(home(there(-3, { end: iso(0) }))).toBeNull();
});

it('записана дата запізна: нагадує далі', () => {
  expect(home(there(5, { end: iso(8) }))).toMatchObject({ until: TODAY + 5 });
  expect(home(there(-3, { end: iso(1) }))).toMatchObject({ until: null });
});

it('удома, в Молдові чи під захистом цієї країни нагадувати нема про що', () => {
  expect(home()).toBeNull();
  expect(home(there(5, { end: iso(-1) }))).toBeNull();
  expect(home(there(5, { country: 'MD' }))).toBeNull();
  expect(homeward([there(5)], { ...olena, status: { kind: 'protection', country: 'PL' } }, TODAY)).toBeNull();
});
