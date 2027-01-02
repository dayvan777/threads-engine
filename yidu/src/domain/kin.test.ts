import * as fc from 'fast-check';
import { toDay, toISO } from '@/lib/dates';
import { type Guest, guests, pack, shareable, unpack } from './kin';
import { overview, type Traveler, type Trip } from './travel';

const TODAY = toDay('2026-12-25');
const NOW = Date.UTC(2026, 11, 25, 12);
const day = (n: number) => toISO(TODAY + n);
const olena: Traveler = {
  id: 'olena',
  name: 'Олена',
  child: false,
  status: { kind: 'visaFree' },
  passport: { issued: '2022-11-16', expires: '2032-11-13' },
};
const andrii: Traveler = {
  id: 'andrii',
  name: 'Андрій',
  child: false,
  status: { kind: 'protection', country: 'DE', until: '2027-03-04' },
  passport: {},
};
const trip = (id: string, travelerIds: string[], from: number, to: number | null, more: Partial<Trip> = {}): Trip => ({
  id,
  travelerIds,
  country: 'PL',
  start: day(from),
  end: to === null ? null : day(to),
  ...more,
});
const trips = [
  trip('old', ['olena'], -260, -200),
  trip('both', ['olena', 'andrii'], -30, -20, { transport: 'bus', crossingId: 'krakivets-korczowa' }),
  trip('now', ['olena'], -3, null),
  trip('next', ['andrii'], 40, 45, { country: 'CZ' }),
];
const share = (ids: string[]) => shareable({ travelers: [olena, andrii], trips }, ids, TODAY, NOW);
const count = ({ traveler, trips: own }: Guest) => overview(own, traveler, TODAY, TODAY);

describe('що бачать рідні', () => {
  it('те саме число, що й на моєму телефоні', () => {
    const [mine, his] = guests('mama', share(['olena', 'andrii']));
    expect(count(mine)).toEqual(overview(trips, olena, TODAY, TODAY));
    expect(count(his)).toEqual(overview(trips, andrii, TODAY, TODAY));
  });

  it('лише вибраних людей і лише поїздки, які ще щось важать', () => {
    const { people } = share(['olena']);
    expect(people.map((p) => p.name)).toEqual(['Олена']);
    expect(people[0].trips.map((t) => t.start)).toEqual([day(-30), day(-3)]);
  });

  it('ні пункту пропуску, ні транспорту, ні з ким їхали', () => {
    expect(JSON.stringify(share(['olena']))).not.toMatch(/krakivets|bus|andrii|Андрій/);
  });

  it('люди з двох телефонів не змішуються, навіть коли id однакові', () => {
    const ids = [...guests('a', share(['olena'])), ...guests('b', share(['olena']))].map((g) => g.traveler.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('документів у людини було кілька', () => {
  const permit = (until: number) => ({ kind: 'residence' as const, country: 'PL' as const, since: day(until - 90), until: day(until) });
  const both = shareable({ travelers: [{ ...andrii, earlier: [permit(-20), permit(-200)] }], trips }, ['andrii'], TODAY, NOW);

  it('число в рідних те саме: давній документ уже нічого не важить, недавній їде разом', () => {
    expect(both.people[0].earlier).toEqual([permit(-20)]);
    expect(unpack(JSON.parse(JSON.stringify(pack(both))))).toEqual(both);
  });
});

describe('запис для пересилання', () => {
  it('повертається таким самим', () => {
    const shared = share(['olena', 'andrii']);
    expect(unpack(JSON.parse(JSON.stringify(pack(shared))))).toEqual(shared);
  });

  it('коротший за половину звичайного JSON', () => {
    const shared = share(['olena', 'andrii']);
    expect(JSON.stringify(pack(shared)).length).toBeLessThan(JSON.stringify(shared).length / 2);
  });

  it.each([
    null,
    7,
    'ні',
    [],
    [2, 0, []],
    [1, 0, []],
    [1, 'x', [['Олена']]],
    [1, 0, [['', 0, 0, 0, 0, '']]],
    [1, 0, [['Олена', 0, 0, 0, 0, 'XXg25']]],
    [1, 0, [['Олена', 0, 0, 0, 0, 'PL!!']]],
  ])('чуже чи зламане не читається: %j', (x) => expect(unpack(x)).toBeNull());

  it('ніколи не падає', () => {
    fc.assert(fc.property(fc.jsonValue(), (x) => void unpack(x)));
  });
});
