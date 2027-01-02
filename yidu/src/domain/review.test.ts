import { toDay, toISO } from '@/lib/dates';
import { defaultSettings, emptyData, type Settings } from './changes';
import { happyEnd } from './review';
import type { Trip } from './travel';

const TODAY = toDay('2026-12-25');
const trip = (id: string, from: number, to: number | null): Trip => ({
  id,
  travelerIds: ['o'],
  country: 'PL',
  start: toISO(TODAY + from),
  end: to === null ? null : toISO(TODAY + to),
});
const data = (trips: Trip[], settings: Partial<Settings> = {}) => ({
  ...emptyData(),
  travelers: [{ id: 'o', name: 'Олена', child: false, status: { kind: 'visaFree' as const }, passport: {} }],
  trips,
  settings: { ...defaultSettings, ...settings },
});
const two = [trip('a', -60, -50), trip('b', -5, 0)];

it('друге вдале повернення: саме час спитати', () => {
  expect(happyEnd(data(two), ['o'], TODAY)).toBe(true);
});

it('після першої поїздки ще зарано', () => {
  expect(happyEnd(data([trip('b', -5, 0), trip('c', 9, 12)]), ['o'], TODAY)).toBe(false);
});

it('хто щойно перевищив строк, тому не до оцінок', () => {
  expect(happyEnd(data([trip('a', -170, -100), trip('b', -40, 0)]), ['o'], TODAY)).toBe(false);
});

it('у прикладі не питаємо: там усе вигадане', () => {
  expect(happyEnd(data(two, { sample: true }), ['o'], TODAY)).toBe(false);
});

it('питаємо не частіше, ніж раз на чотири місяці', () => {
  expect(happyEnd(data(two, { reviewAsked: toISO(TODAY - 119) }), ['o'], TODAY)).toBe(false);
  expect(happyEnd(data(two, { reviewAsked: toISO(TODAY - 120) }), ['o'], TODAY)).toBe(true);
});
