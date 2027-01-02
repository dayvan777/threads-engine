import * as fc from 'fast-check';
import { toDay, toISO } from '@/lib/dates';
import { type Data, emptyData, saveTrip } from './changes';
import { amendPocket, keepPocket, ownerOf, type Pass, pocketOf, pocketWord, recordPocket, undoPocket } from './pocket';
import type { Traveler, Trip } from './travel';

const D = toDay('2026-12-25');
const person = (id: string, name: string): Traveler => ({ id, name, child: false, status: { kind: 'visaFree' }, passport: {} });
const people = [person('me', 'Марта'), person('son', 'Левко')];
const start = (trips: Trip[] = []): Data => ({ ...emptyData(), travelers: people, activeId: 'me', trips });
const trip = (more: Partial<Trip>): Trip => ({ id: 't', travelerIds: ['me'], country: 'PL', start: '2026-12-20', end: null, ...more });
const pass = (more: Partial<Pass> = {}): Pass => ({ kind: 'in', country: 'DE', on: D, at: D * 86_400_000, ...more });
const brief = (d: Data) => d.trips.map((t) => `${t.travelerIds.join('+')} ${t.country} ${t.start.slice(8)}–${t.end?.slice(8) ?? ''}`);

it('«Скасувати» повертає все, як було, зокрема закриту попередню поїздку й напрямок черг', () => {
  const before = start([trip({ travelerIds: ['me', 'son'] }), trip({ id: 'plan', country: 'IT', start: '2027-02-01', end: '2027-02-09' })]);
  const after = recordPocket(before, ['me'], [pass({ kind: 'out', country: 'PL' }), pass()]);
  expect(brief(after)).toEqual(['me PL 20–25', 'son PL 20–', 'me IT 01–09', 'me DE 25–']);
  expect(after.settings.direction).toBe('in');
  expect(undoPocket(after)).toEqual(before);
});

it('«Усе так» лишає поїздки й забуває, якими вони були', () => {
  const done = keepPocket(recordPocket(start(), ['me'], [pass()]));
  expect(brief(done)).toEqual(['me DE 25–']);
  expect(pocketOf(done)).toBeNull();
  expect(undoPocket(done)).toEqual(done);
});

it('нове лягає до непідтвердженого, і скасовується все разом', () => {
  const before = start();
  const one = recordPocket(before, ['me'], [pass()]);
  const two = recordPocket(one, ['me'], [pass({ kind: 'out', on: D + 3, at: pass().at + 1 })]);
  expect(brief(two)).toEqual(['me DE 25–28']);
  expect(pocketOf(two)!.passes).toHaveLength(2);
  expect(undoPocket(two)).toEqual(before);
});

it('людина поправила поїздку сама: підтверджувати нічого, і «Скасувати» її вже не зачепить', () => {
  const auto = recordPocket(start(), ['me'], [pass()]);
  const mine = saveTrip(auto, { ...auto.trips[0], start: '2026-12-24' });
  expect(pocketOf(mine)).toBeNull();
  expect(brief(undoPocket(mine))).toEqual(['me DE 24–']);
});

it('інша поїздка, додана тим часом, скасуванню не заважає', () => {
  const auto = recordPocket(start(), ['me'], [pass()]);
  const plan = trip({ id: 'plan', start: '2027-03-01', end: '2027-03-05' });
  expect(undoPocket(saveTrip(auto, plan)).trips).toEqual([plan]);
});

it('додає інших людей і міняє день, а скасування й далі повертає початок', () => {
  const plan = trip({ id: 'plan', travelerIds: ['me', 'son'], country: 'DE', start: '2026-12-26', end: '2027-01-03' });
  const before = start([plan]);
  const auto = recordPocket(before, ['me'], [pass({ doubt: D - 1 })]);
  expect(brief(auto)).toEqual(['me DE 25–03', 'son DE 26–03']);
  const all = amendPocket(auto, (p) => ({ ...p, who: ['me', 'son'] }));
  expect(brief(all)).toEqual(['me+son DE 25–03']);
  const earlier = amendPocket(all, (p) => ({ ...p, on: p.doubt!, doubt: p.on }));
  expect(brief(earlier)).toEqual(['me+son DE 24–03']);
  expect(undoPocket(earlier)).toEqual(before);
});

it('той самий перетин, записаний двічі, не стає двома поїздками', () => {
  const once = recordPocket(start(), ['me'], [pass()]);
  expect(brief(recordPocket(once, ['me'], [pass()]))).toEqual(['me DE 25–']);
});

describe('сповіщення про записане', () => {
  const told = (data: Data, passes: Pass[]) => pocketWord(recordPocket(data, ['me'], passes), passes, 'me');
  const alone = { ...start(), travelers: [people[0]] };

  it('каже, що саме записано, і веде до цієї поїздки', () => {
    expect(told(alone, [pass()])).toEqual({
      id: 'fence-wrote',
      title: "Записано в'їзд до Німеччини",
      body: '25 грудня. Щось не так? Торкнись і виправ.',
      href: `/trip?id=auto-${pass().at.toString(36)}`,
    });
    const home = { ...alone, trips: [trip({})] };
    expect(told(home, [pass({ kind: 'out', country: 'PL' })])).toMatchObject({ title: 'Записано виїзд з Польщі', href: '/trip?id=t' });
  });

  it('попередню поїздку закрито: про це теж каже', () => {
    const from = { ...alone, trips: [trip({ country: 'MD' })] };
    expect(told(from, [pass({ kind: 'out', country: 'MD' }), pass({ country: 'RO' })]).body).toBe(
      '25 грудня, а поїздку до Молдови закрито. Щось не так? Торкнись і виправ.',
    );
  });

  it('день непевний: просить звірити саме його', () => {
    expect(told(alone, [pass({ doubt: D - 1 })]).body).toBe('25 грудня. Кордон випав на північ, тож торкнись і звір день.');
  });

  it('у застосунку кілька людей: називає, кого записано, і пропонує додати інших', () => {
    expect(told(start(), [pass()]).body).toBe('Марта, 25 грудня. Їдеш не наодинці? Торкнись і додай інших.');
  });
});

it('телефон належить тому, кого вибрано, інакше тому, на чиї дні дивляться', () => {
  const data = { ...start(), activeId: 'son' };
  const owned = (phoneOf: string | null) => ownerOf({ ...data, settings: { ...data.settings, phoneOf } })?.id;
  expect([owned(null), owned('me'), owned('gone')]).toEqual(['son', 'me', 'son']);
  expect(ownerOf({ ...data, activeId: 'gone' })?.id).toBe('me');
  expect(ownerOf(emptyData())).toBeUndefined();
});

it('хоч би що було в записах, скасування повертає їх до останньої дати', () => {
  const day = fc.integer({ min: D - 20, max: D + 20 });
  const trips = fc.array(
    fc.record({
      who: fc.constantFrom<string[]>(['me'], ['son'], ['me', 'son']),
      country: fc.constantFrom('PL' as const, 'DE' as const, 'MD' as const),
      start: day,
      long: fc.option(fc.integer({ min: 0, max: 15 })),
    }),
    { maxLength: 5 },
  );
  const passes = fc.array(
    fc.record({
      kind: fc.constantFrom('in' as const, 'out' as const),
      country: fc.constantFrom('PL' as const, 'DE' as const, 'MD' as const),
      on: day,
    }),
    { minLength: 1, maxLength: 4 },
  );
  fc.assert(
    fc.property(trips, passes, fc.constantFrom<string[]>(['me'], ['me', 'son']), (list, steps, who) => {
      const before = start(
        list.map((t, i) => ({
          id: `t${i}`,
          travelerIds: t.who,
          country: t.country,
          start: toISO(t.start),
          end: t.long === null ? null : toISO(t.start + t.long),
        })),
      );
      const after = steps.reduce((d, p, i) => recordPocket(d, who, [{ ...p, at: i + 1 }]), before);
      // Нічого не змінилось: картки немає, і скасовувати нема чого.
      if (!pocketOf(after)) return expect(after.trips).toEqual(before.trips);
      expect(undoPocket(after)).toEqual({ ...before, settings: { ...before.settings } });
      expect(amendPocket(after, (p) => p).trips).toEqual(after.trips);
    }),
  );
});
