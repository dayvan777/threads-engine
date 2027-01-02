import { type Day, toDay, toISO } from '@/lib/dates';
import * as sample from '@/testing/tickets';
import { emptyData } from './changes';
import { draftOf, readTicket } from './ticket';
import { type Edits, keepPlan, planOf } from './ticket-plan';
import type { Trip } from './travel';

/** «Сьогодні» в усіх прикладах: п'ятниця, 25 грудня 2026. */
const TODAY = toDay('2026-12-25');
const day = (iso: string) => toDay(iso);

const trip = (country: Trip['country'], start: string, end: string | null, more: Partial<Trip> = {}): Trip => ({
  id: 't',
  travelerIds: ['olena'],
  country,
  start,
  end,
  ...more,
});
const plan = (text: string, trips: Trip[] = [], edits: Edits = {}) =>
  planOf(draftOf(readTicket([text], TODAY)!), edits, { trips, me: 'olena', today: TODAY });
const fit = (text: string, ...trips: Trip[]) => plan(text, trips).fit.kind;

/** Автобус туди й назад: Берлін, 5-13 січня. */
const BOTH = sample.GERMAN;
const trips = (start: string, end: string) => `Автобус Київ - Краків ${start} 08:00\nАвтобус Краків - Київ ${end} 08:00`;

describe('нова поїздка', () => {
  test('усе є: можна записувати', () => {
    expect(plan(BOTH)).toMatchObject({
      country: 'DE',
      start: day('2027-01-05'),
      end: day('2027-01-13'),
      who: ['olena'],
      missing: null,
      fit: { kind: 'new' },
      next: { travelerIds: ['olena'], country: 'DE', start: '2027-01-05', end: '2027-01-13', transport: 'bus' },
    });
  });

  test('чого на квитку немає, про те питаємо по черзі', () => {
    expect(plan('Ryanair FR1234\nDEPARTS 06:25\n05JAN27  12A')).toMatchObject({ missing: 'country', next: null });
    expect(plan('FlixBus Київ - Прага')).toMatchObject({ missing: 'start', next: null });
    expect(plan(sample.UZ_DAY)).toMatchObject({ missing: 'end', next: null });
    expect(plan(sample.HOME)).toMatchObject({ country: 'PL', missing: 'start', end: day('2026-12-28') });
  });

  test('те, що виправила людина, важить більше за квиток', () => {
    const fixed = plan(sample.UZ_DAY, [], { country: 'CZ', end: day('2027-01-09'), transport: 'car', who: ['olena', 'andrii'] });
    expect(fixed).toMatchObject({
      missing: null,
      next: { country: 'CZ', start: '2027-01-05', end: '2027-01-09', transport: 'car', travelerIds: ['olena', 'andrii'] },
    });
    expect(plan(BOTH, [], { start: day('2027-01-07'), end: null })).toMatchObject({ start: day('2027-01-07'), end: null, missing: 'end' });
  });

  test('«ще там» можна сказати лише про поїздку, яка вже почалась', () => {
    const past = sample.UZ_DAY.replaceAll('05.01.2027', '20.12.2026');
    expect(plan(past)).toMatchObject({ start: day('2026-12-20'), missing: 'end' });
    expect(plan(past, [], { open: true })).toMatchObject({ open: true, missing: null, next: { start: '2026-12-20', end: null } });
    expect(plan(sample.UZ_DAY, [], { open: true })).toMatchObject({ open: false, missing: 'end' });
  });
});

describe('поїздка вже є', () => {
  test('та сама, інша версія тієї самої або зовсім інша', () => {
    expect(fit(BOTH, trip('DE', '2027-01-05', '2027-01-13'))).toBe('same');
    expect(fit(BOTH, trip('DE', '2027-01-04', '2027-01-10'))).toBe('update');
    expect(fit(BOTH, trip('DE', '2027-02-01', '2027-02-10'))).toBe('new');
    expect(fit(BOTH, trip('IT', '2027-01-04', '2027-01-10'))).toBe('new');
  });

  test('чужа поїздка на ті самі дні не заважає', () => {
    expect(fit(BOTH, trip('DE', '2027-01-05', '2027-01-13', { travelerIds: ['andrii'] }))).toBe('new');
  });

  test('чого на квитку немає, те лишається з поїздки', () => {
    const { missing, next, who } = plan(sample.UZ_DAY, [
      trip('PL', '2027-01-06', '2027-01-20', { travelerIds: ['olena', 'andrii'], crossingId: 'x' }),
    ]);
    expect(missing).toBeNull();
    expect(who).toEqual(['olena', 'andrii']);
    expect(next).toEqual({
      id: 't',
      travelerIds: ['olena', 'andrii'],
      country: 'PL',
      start: '2027-01-05',
      end: '2027-01-20',
      transport: 'train',
      crossingId: 'x',
    });
    expect(fit(sample.UZ_DAY, trip('PL', '2027-01-05', '2027-01-20'))).toBe('same');
  });

  test('точні дати з квитка: приблизність зникає', () => {
    expect(plan(BOTH, [trip('DE', '2027-01-04', '2027-01-10', { rough: true })]).next).not.toHaveProperty('rough');
    expect(plan(sample.UZ_DAY, [trip('PL', '2027-01-04', '2027-01-10', { rough: true })]).next).toHaveProperty('rough', true);
  });

  test("з того самого дня виїхали і знову в'їхали: це дві поїздки", () => {
    expect(fit(sample.UZ_DAY, trip('PL', '2026-12-28', '2027-01-05'))).toBe('new');
    expect(fit(trips('05.01.2027', '12.01.2027'), trip('PL', '2026-12-28', '2027-01-05'))).toBe('new');
    expect(fit(trips('05.01.2027', '12.01.2027'), trip('PL', '2027-01-12', '2027-01-20'))).toBe('new');
  });

  test('прожитих днів квиток не стирає', () => {
    // Забули відмітити виїзд: за записом людина там із 1 грудня, а квиток знову з дому.
    expect(fit(trips('20.12.2026', '27.12.2026'), trip('PL', '2026-12-01', null))).toBe('new');
    expect(fit(trips('10.12.2026', '14.12.2026'), trip('PL', '2026-12-01', '2026-12-20'))).toBe('new');
    // На день-два інакше це вже уточнення, а приблизне й треба уточнити.
    expect(fit(trips('03.12.2026', '20.12.2026'), trip('PL', '2026-12-01', '2026-12-20'))).toBe('update');
    expect(fit(trips('10.12.2026', '14.12.2026'), trip('PL', '2026-12-01', '2026-12-20', { rough: true }))).toBe('update');
    // План ще не прожито: його можна посунути на скільки завгодно.
    expect(fit(trips('10.01.2027', '14.01.2027'), trip('PL', '2027-01-02', '2027-01-20'))).toBe('update');
  });

  test('додали ще одну людину до тієї самої поїздки', () => {
    const same = trip('DE', '2027-01-05', '2027-01-13');
    expect(plan(BOTH, [same], { who: ['olena', 'andrii'] })).toMatchObject({
      fit: { kind: 'update' },
      next: { id: 't', travelerIds: ['olena', 'andrii'] },
    });
  });
});

describe('квиток додому', () => {
  test('закриває поїздку, що триває, хоч би з якої країни їхали', () => {
    expect(plan(sample.HOME, [trip('PL', '2026-12-01', null)])).toMatchObject({
      fit: { kind: 'close' },
      start: day('2026-12-01'),
      missing: null,
      next: { id: 't', country: 'PL', start: '2026-12-01', end: '2026-12-28' },
    });
    expect(plan(sample.HOME, [trip('DE', '2026-12-01', null)])).toMatchObject({
      fit: { kind: 'close' },
      country: 'DE',
      next: { country: 'DE' },
    });
  });

  test('уточнює виїзд, якщо він був інший', () => {
    expect(fit(sample.HOME, trip('PL', '2026-12-01', '2026-12-28'))).toBe('same');
    expect(fit(sample.HOME, trip('PL', '2026-12-01', '2027-01-04'))).toBe('update');
    expect(fit(sample.HOME, trip('PL', '2026-12-01', '2026-12-26'))).toBe('update');
    expect(fit(sample.HOME, trip('PL', '2026-10-01', '2026-10-20'))).toBe('new');
  });

  test("поїздки немає: день в'їзду називає людина", () => {
    expect(plan(sample.HOME, [], { start: day('2026-12-20') })).toMatchObject({
      missing: null,
      next: { country: 'PL', start: '2026-12-20', end: '2026-12-28' },
    });
  });
});

describe('запис', () => {
  const data = (...list: Trip[]) => ({ ...emptyData(), trips: list });
  const ids = () => {
    let n = 0;
    return () => `new${++n}`;
  };
  const line = (t: Trip) => `${t.id} ${t.travelerIds} ${t.country} ${t.start}..${t.end}`;
  const kept = (text: string, list: Trip[], edits?: Edits) => keepPlan(data(...list), plan(text, list, edits), ids()).trips.map(line);

  test('нова поїздка стає в кінець, оновлена лишається на місці', () => {
    expect(kept(BOTH, [])).toEqual(['new1 olena DE 2027-01-05..2027-01-13']);
    expect(kept(BOTH, [trip('DE', '2027-01-04', '2027-01-10')])).toEqual(['t olena DE 2027-01-05..2027-01-13']);
  });

  test('хто цим квитком не їде, лишається зі своїми датами', () => {
    const family = trip('PL', '2026-12-01', null, { travelerIds: ['olena', 'andrii'] });
    expect(kept(sample.HOME, [family], { who: ['olena'] })).toEqual([
      't andrii PL 2026-12-01..null',
      'new1 olena PL 2026-12-01..2026-12-28',
    ]);
  });

  test('поки чогось бракує, не записуємо нічого', () => expect(kept(sample.UZ_DAY, [])).toEqual([]));
});

test('жоден квиток не зменшує прожитих днів більше, ніж на три', () => {
  const lived = (list: Trip[]) => {
    const all = new Set<Day>();
    for (const t of list) for (let d = toDay(t.start); d <= Math.min(t.end === null ? TODAY : toDay(t.end), TODAY); d++) all.add(d);
    return all.size;
  };
  for (const length of [1, 2, 5, 12, 40])
    for (let back = 0; back < 60; back += 7)
      for (const open of [true, false]) {
        const start = TODAY - back - length;
        const old = trip('PL', toISO(start), open ? null : toISO(start + length));
        for (let from = TODAY - 50; from < TODAY + 10; from += 3)
          for (const days of [0, 3, 9]) {
            const way = draftOf(readTicket([trips(toISO(from), toISO(from + days))], TODAY)!);
            const next = keepPlan(
              { ...emptyData(), trips: [old] },
              planOf(way, {}, { trips: [old], me: 'olena', today: TODAY }),
              () => 'new',
            );
            expect(lived(next.trips)).toBeGreaterThanOrEqual(lived([old]) - 3);
          }
      }
});
