import { toDay, toISO } from '@/lib/dates';
import { ARTICLES } from '@/data/guide';
import { COUNTRIES } from '@/data/countries';
import { byTime, checklistFor, progress } from './checklist';
import type { Traveler, Trip } from './travel';

const TODAY = toDay('2026-12-25');
const iso = (offset: number) => toISO(TODAY + offset);
const person = (extra: Partial<Traveler> = {}): Traveler => ({
  id: 'a',
  name: 'Олена',
  child: false,
  status: { kind: 'visaFree' },
  passport: {},
  ...extra,
});
const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 't',
  travelerIds: ['a'],
  country: 'PL',
  start: iso(9),
  end: iso(16),
  transport: 'bus',
  ...extra,
});
const ids = (t: Trip, people = [person()]) => checklistFor(t, people).map((x) => x.id);

it('автобусом: квиток і їжа без сиру, але без зеленої картки', () => {
  expect(ids(trip())).toEqual(expect.arrayContaining(['passport', 'stay', 'money', 'ticket', 'food']));
  expect(ids(trip())).not.toContain('green-card');
});

it('на авто: зелена картка, пластикові документи й набір у багажник, віньєтка не для Польщі', () => {
  expect(ids(trip({ transport: 'car', country: 'AT' }))).toEqual(expect.arrayContaining(['green-card', 'licence', 'kit', 'vignette']));
  expect(ids(trip({ transport: 'car', country: 'PL' }))).not.toContain('vignette');
  expect(ids(trip({ transport: 'car' }))).not.toContain('ticket');
});

it('з дитиною: свідоцтво про народження', () => {
  const kid = person({ id: 'k', name: 'Софійка', child: true });
  expect(ids(trip(), [person(), kid])).toContain('birth');
  expect(ids(trip())).not.toContain('birth');
});

it('із захистом чи посвідкою: документ, який це підтверджує', () => {
  expect(ids(trip(), [person({ status: { kind: 'protection', country: 'DE' } })])).toContain('status');
  expect(ids(trip())).not.toContain('status');
});

it('документ, строк якого мине до поїздки, у список не йде', () => {
  const until = (end: string) => ids(trip(), [person({ status: { kind: 'protection', country: 'DE', until: end } })]);
  expect(until(trip().start)).toContain('status');
  expect(until(iso(-1))).not.toContain('status');
});

it('називає людину, чий паспорт не підходить саме для цих дат', () => {
  const late = person({ name: 'Софійка', passport: { expires: iso(60) } });
  const item = checklistFor(trip(), [person({ passport: { expires: iso(900) } }), late]).find((x) => x.id === 'passport');
  expect(item?.alert).toContain('Софійка');
  expect(checklistFor(trip(), [person({ passport: { expires: iso(900) } })]).find((x) => x.id === 'passport')?.alert).toBeUndefined();
});

it('до Великої Британії спершу віза', () => {
  expect(ids(trip({ country: 'GB', transport: 'plane' }))[0]).toBe('visa');
});

it('для кожної країни й транспорту пункти не повторюються, а посилання ведуть на справжні статті', () => {
  const known = new Set(ARTICLES.map((a) => a.id));
  const family = [person({ status: { kind: 'residence', country: 'PL' } }), person({ id: 'k', child: true })];
  for (const { code } of COUNTRIES)
    for (const transport of ['bus', 'car', 'foot', 'train', 'plane', undefined] as const) {
      const items = checklistFor(trip({ country: code, transport }), family);
      expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
      for (const { article } of items) if (article) expect(known.has(article)).toBe(true);
    }
});

it('каже, де оформити страховку, зелену картку й автобус назад', () => {
  const shops = (t: Trip) => Object.fromEntries(checklistFor(t, [person()]).flatMap((x) => (x.shop ? [[x.id, x.shop]] : [])));
  expect(shops(trip())).toEqual({ insurance: 'insurance', return: 'bus' });
  expect(shops(trip({ transport: 'car' }))).toEqual({ insurance: 'insurance', 'green-card': 'green-card' });
  expect(shops(trip({ transport: 'plane' }))).toEqual({ insurance: 'insurance' });
});

it('рахує лише пункти, які зараз є у списку', () => {
  const items = checklistFor(trip(), [person()]);
  expect(progress(items, ['passport', 'green-card'])).toEqual({ done: 1, total: items.length });
});

it('розкладає пункти за часом і нічого не губить', () => {
  const items = checklistFor(trip({ transport: 'car', country: 'AT' }), [person(), person({ id: 'k', child: true })]);
  const groups = byTime(items);
  expect(groups.map((g) => g.id)).toEqual(['ahead', 'bag', 'border']);
  const ids = groups.map((g) => g.items.map((x) => x.id));
  expect(ids[0]).toEqual(expect.arrayContaining(['green-card', 'vignette', 'insurance', 'roaming']));
  expect(ids[1]).toEqual(expect.arrayContaining(['passport', 'birth', 'money', 'kit']));
  expect(ids[2]).toEqual(['exit-stamp']);
  expect(ids.flat().sort()).toEqual(items.map((x) => x.id).sort());
});

it('порожніх груп не показує', () => {
  expect(byTime(checklistFor(trip({ country: 'MD' }), [person()])).map((g) => g.id)).toEqual(['ahead', 'bag']);
});

describe('строк Зеленої картки', () => {
  const card = (t: Partial<Trip>, until: string | null) =>
    checklistFor(trip({ transport: 'car', ...t }), [person()], until).find((x) => x.id === 'green-card');

  it('не записано: підказує купити й дає записати строк', () => {
    expect(card({}, null)).toMatchObject({ hint: 'Діє з наступного дня після покупки', shop: 'green-card' });
    expect(card({}, null)?.alert).toBeUndefined();
  });

  it('вистачає до останнього дня поїздки: купувати нічого', () => {
    expect(card({}, iso(16))).toMatchObject({ hint: `Діє до 10 січня 2027, на поїздку вистачить` });
    expect(card({}, iso(16))?.shop).toBeUndefined();
  });

  it('скінчиться в дорозі: попереджає і показує, де оформити', () => {
    expect(card({}, iso(15))).toMatchObject({ alert: 'Діє лише до 9 січня 2027. На цю поїздку не вистачить', shop: 'green-card' });
  });

  it('дати виїзду ще немає: досить, щоб діяла на день в’їзду', () => {
    expect(card({ end: null }, iso(9))?.alert).toBeUndefined();
    expect(card({ end: null }, iso(8))?.alert).toBeDefined();
  });
});
