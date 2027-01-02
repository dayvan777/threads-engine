import { type Drafts, readDrafts } from './drafts';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 25);
const full: Drafts = {
  trip: { at: NOW - DAY, value: { country: 'PL', who: ['a'], start: '2027-01-03', end: '2027-01-10', open: false, transport: 'bus' } },
  person: {
    at: NOW - DAY,
    value: {
      name: 'Оля',
      child: true,
      status: { kind: 'residence', country: 'PL', until: '2027-05-01' },
      passport: { expires: '2030-01-01' },
    },
  },
  welcome: {
    at: NOW - DAY,
    value: {
      id: 'me',
      status: { kind: 'visaFree' },
      trips: [{ id: 't', travelerIds: ['me'], country: 'CZ', start: '2026-12-03', end: null }],
    },
  },
};
const saved = (drafts: unknown) => readDrafts(JSON.parse(JSON.stringify(drafts)), NOW);

it('повертає незбережене таким, яким його лишили', () => {
  expect(saved(full)).toEqual(full);
});

it("порожнє ім'я теж частина чернетки: людина могла почати з паспорта", () => {
  const person = { ...full.person!.value, name: '' };
  expect(saved({ person: { at: NOW, value: person } }).person?.value.name).toBe('');
});

it('за місяць забуває', () => {
  expect(saved({ trip: { ...full.trip, at: NOW - 29 * DAY } }).trip).toBeDefined();
  expect(saved({ trip: { ...full.trip, at: NOW - 31 * DAY } }).trip).toBeUndefined();
});

it.each([
  ['нічого не збережено', undefined],
  ["не об'єкт", 'draft'],
  ['немає часу', { trip: { value: full.trip!.value } }],
  ['такої країни немає', { trip: { at: NOW, value: { ...full.trip!.value, country: 'XX' } } }],
  ['такої дати немає', { trip: { at: NOW, value: { ...full.trip!.value, start: '2027-02-31' } } }],
  ["виїзд раніше за в'їзд", { trip: { at: NOW, value: { ...full.trip!.value, end: '2027-01-01' } } }],
  ["ім'я не текст", { person: { at: NOW, value: { ...full.person!.value, name: 5 } } }],
  ['знайомство без людини', { welcome: { at: NOW, value: { ...full.welcome!.value, id: '' } } }],
])('зіпсоване відкидає: %s', (_, raw) => {
  expect(saved(raw ?? null)).toEqual({});
});

it('поїздки з чужими людьми у знайомство не потрапляють', () => {
  const value = { ...full.welcome!.value, trips: [{ ...full.welcome!.value.trips[0], travelerIds: ['someone'] }] };
  expect(saved({ welcome: { at: NOW, value } }).welcome?.value.trips).toEqual([]);
});
