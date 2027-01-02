import { toDay, toISO } from '@/lib/dates';
import { fireAt, planReminders, renewalReminder } from './reminders';
import type { Traveler, Trip } from './travel';

const TODAY = toDay('2026-12-25');
const iso = (offset: number) => toISO(TODAY + offset);
const olena: Traveler = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const base = { travelers: [olena], now: TODAY, limit: true, passport: true };

it('поки людина в Шенгені, нагадує за 14, 7, 3 і 1 день до останнього дозволеного дня', () => {
  const trips: Trip[] = [{ id: 't', travelerIds: ['a'], country: 'PL', start: iso(-59), end: null }]; // лишилось 31 (з сьогоднішнім)
  const list = planReminders({ ...base, trips }).filter((r) => r.kind === 'limit');
  const last = TODAY + 30;
  expect(list.map((r) => r.day)).toEqual([last - 14, last - 7, last - 3, last - 1]);
  expect(list[0].title).toContain('Олена');
  expect(list[0].title).toContain('14 днів');
});

it('сьогоднішнє лишається в плані: чи минула вже десята, знає лише телефон', () => {
  const trips: Trip[] = [{ id: 't', travelerIds: ['a'], country: 'PL', start: iso(-75), end: null }]; // останній день за 14 днів
  expect(planReminders({ ...base, trips }).map((r) => r.day)).toEqual([TODAY, TODAY + 4, TODAY + 7, TODAY + 11, TODAY + 13]);
  const tomorrow: Trip[] = [{ id: 'u', travelerIds: ['a'], country: 'AT', start: iso(1), end: iso(4) }];
  expect(planReminders({ ...base, trips: tomorrow }).map((r) => r.day)).toEqual([TODAY]);
});

describe('людина в країні свого захисту', () => {
  const there: Trip[] = [{ id: 't', travelerIds: ['a'], country: 'DE', start: iso(-59), end: null }];
  const anna = (until?: string): Traveler => ({ ...olena, status: { kind: 'protection', country: 'DE', ...(until && { until }) } });
  const limits = (who: Traveler) => planReminders({ ...base, travelers: [who], trips: there }).filter((r) => r.kind === 'limit');

  it('поки він діє, ліміту немає і нагадувати нема про що', () => {
    expect(limits(anna())).toEqual([]);
  });

  it('захист скоро закінчиться: дні підуть з наступного, про їхній кінець і нагадуємо', () => {
    const last = TODAY + 20 + 90;
    expect(limits(anna(iso(20))).map((r) => r.day)).toEqual([last - 14, last - 7, last - 3, last - 1]);
  });

  it('паспорт спливає: про нові поїздки за безвізом не лякає, бо його в людини немає', () => {
    const list = planReminders({ ...base, travelers: [{ ...anna(), passport: { expires: '2027-05-01' } }], trips: [] });
    expect(list.map((r) => r.body)).toEqual(['Лишилось три місяці. Подай на новий завчасно.']);
  });
});

it('не нагадує про ліміт, якщо відома дата виїзду раніша', () => {
  const trips: Trip[] = [{ id: 't', travelerIds: ['a'], country: 'PL', start: iso(-59), end: iso(3) }];
  expect(planReminders({ ...base, trips }).filter((r) => r.kind === 'limit')).toEqual([]);
});

it('напередодні запланованої поїздки нагадує зібратись', () => {
  const trips: Trip[] = [{ id: 't', travelerIds: ['a'], country: 'AT', start: iso(9), end: iso(12) }];
  const [r] = planReminders({ ...base, trips }).filter((x) => x.kind === 'trip');
  expect(r.day).toBe(TODAY + 8);
  expect(r.body).toContain('до Австрії');
});

it('паспорт: за шість і за три місяці до кінця строку, лише в майбутньому', () => {
  const p = { ...olena, passport: { expires: '2027-05-01' } };
  const list = planReminders({ ...base, travelers: [p], trips: [] }).filter((r) => r.kind === 'passport');
  expect(list.map((r) => toISO(r.day))).toEqual(['2027-02-01']);
});

describe('дорога додому', () => {
  const home = (trips: Trip[], travelers = [olena]) => planReminders({ ...base, travelers, trips }).filter((r) => r.kind === 'home');
  const open: Trip = { id: 't', travelerIds: ['a'], country: 'PL', start: iso(-59), end: null }; // останній день за 30 днів

  it('за десять днів до останнього каже, що час додому, і веде туди, де рейси й черги', () => {
    expect(home([open])).toEqual([
      {
        id: 'home-t',
        kind: 'home',
        day: TODAY + 20,
        title: 'Олена: час додому',
        body: 'Останній день у Шенгені 24 січня. Вибери день дороги із запасом на чергу.',
        href: '/',
      },
    ]);
  });

  it('дату виїзду вже записано: мовчить, бо дорогу додому людина вже має', () => {
    expect(home([{ ...open, end: iso(30) }])).toEqual([]);
    expect(home([{ ...open, end: iso(12) }])).toEqual([]);
  });

  it('родина їде разом: одне сповіщення, за днем того, у кого дні скінчаться першими', () => {
    const andrii: Traveler = { ...olena, id: 'b', name: 'Андрій' };
    const both: Trip = { ...open, travelerIds: ['a', 'b'] };
    expect(home([both], [olena, andrii]).map((r) => r.title)).toEqual(['Олена та Андрій: час додому']);
    const before: Trip = { id: 'u', travelerIds: ['b'], country: 'CZ', start: iso(-75), end: iso(-66) };
    expect(home([both, before], [olena, andrii])).toMatchObject([{ title: 'Андрій: час додому', day: TODAY + 10 }]);
  });
});

describe('Зелена картка', () => {
  const card = (greenCard: string | null, trips: Trip[] = []) =>
    planReminders({ ...base, trips, greenCard }).filter((r) => r.kind === 'car');

  it('за тиждень до кінця нагадує оформити нову', () => {
    expect(card(iso(20))).toEqual([
      {
        id: 'green-card',
        kind: 'car',
        day: TODAY + 13,
        title: 'Зелена картка діє до 14 січня',
        body: 'Знову за кермо? Нова починає діяти лише наступного дня після покупки.',
        href: '/green-card',
      },
    ]);
  });

  it('якщо попереду поїздка на авто, якій картки не вистачить, називає саме її', () => {
    const car: Trip = { id: 'c', travelerIds: ['a'], country: 'AT', start: iso(18), end: iso(25), transport: 'car' };
    expect(card(iso(20), [car])[0].body).toBe('На поїздку до Австрії, 12–19 січня, її не вистачить. Оформи нову завчасно.');
    expect(card(iso(20), [{ ...car, transport: 'bus' }])[0].body).toContain('Знову за кермо?');
  });

  it('строку не записано або він минув: мовчить', () => {
    expect(card(null)).toEqual([]);
    expect(card(iso(-1))).toEqual([]);
  });
});

it('вимкнені нагадування не створюються, а ідентифікатори не повторюються', () => {
  const trips: Trip[] = [
    { id: 't', travelerIds: ['a'], country: 'PL', start: iso(-59), end: null },
    { id: 'u', travelerIds: ['a'], country: 'AT', start: iso(90), end: iso(92) },
  ];
  expect(planReminders({ ...base, trips, limit: false, passport: false })).toEqual([]);
  const ids = planReminders({ ...base, trips }).map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it('дотик до нагадування веде туди, де можна щось зробити', () => {
  const trips: Trip[] = [
    { id: 't', travelerIds: ['a'], country: 'PL', start: iso(-59), end: null },
    { id: 'u', travelerIds: ['a'], country: 'AT', start: iso(90), end: iso(92) },
  ];
  const p = { ...olena, passport: { expires: '2027-08-01' } };
  const list = planReminders({ ...base, travelers: [p], trips });
  const href = (kind: string) => new Set(list.filter((r) => r.kind === kind).map((r) => r.href));
  expect(href('limit')).toEqual(new Set(['/']));
  expect(href('trip')).toEqual(new Set(['/trip?id=u']));
  expect(href('passport')).toEqual(new Set(['/traveler?id=a']));
});

it('приходить о десятій ранку за годинником телефона', () => {
  expect(fireAt(toDay('2027-03-29'))).toEqual(new Date(2027, 2, 29, 10, 0));
});

it('про перше списання попереджає заздалегідь і веде туди, де його скасовують', () => {
  const last = toDay('2027-01-05');
  expect(renewalReminder({ day: last - 2, last })).toMatchObject({
    kind: 'plus',
    day: last - 2,
    title: 'Безкоштовний час добігає кінця',
    body: 'Їду Плюс безкоштовний до 5 січня. Потім App Store спише оплату. Передумаєш, скасуй завчасно.',
    href: '/plus',
  });
});
