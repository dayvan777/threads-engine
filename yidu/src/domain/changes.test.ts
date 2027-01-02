import { toDay, toISO } from '@/lib/dates';
import { checkIn, checkOut, crossingNow, emptyData, removeTraveler, saveTrip, type Data } from './changes';
import type { Traveler, Trip } from './travel';

const TODAY = toDay('2026-12-25');
const iso = (offset: number) => toISO(TODAY + offset);
const person = (id: string): Traveler => ({ id, name: id, child: false, status: { kind: 'visaFree' }, passport: {} });
const trip = (id: string, start: number, end: number | null, travelerIds = ['a', 'b']): Trip => ({
  id,
  travelerIds,
  country: 'PL',
  start: iso(start),
  end: end === null ? null : iso(end),
});
const data = (trips: Trip[] = []): Data => ({ ...emptyData(), travelers: [person('a'), person('b')], activeId: 'a', trips });

describe("відмітка про в'їзд", () => {
  it('відкриває нову поїздку без дати виїзду', () => {
    const next = checkIn(data(), { id: 'new', travelerIds: ['a'], country: 'RO', on: TODAY, transport: 'bus', crossingId: 'x' });
    expect(next.trips).toEqual([
      { id: 'new', travelerIds: ['a'], country: 'RO', start: iso(0), end: null, transport: 'bus', crossingId: 'x' },
    ]);
  });

  it('починає заплановану поїздку, а не створює другу', () => {
    const next = checkIn(data([trip('plan', 1, 8)]), { id: 'new', travelerIds: ['a', 'b'], country: 'PL', on: TODAY });
    expect(next.trips).toHaveLength(1);
    expect(next.trips[0]).toMatchObject({ id: 'plan', start: iso(0), end: iso(8) });
  });

  it('у день запланованої поїздки підтверджує її, а не створює другу', () => {
    const next = checkIn(data([trip('plan', 0, 8)]), { id: 'new', travelerIds: ['a', 'b'], country: 'PL', on: TODAY, crossingId: 'x' });
    expect(next.trips).toEqual([{ ...trip('plan', 0, 8), crossingId: 'x' }]);
  });

  it("другий в'їзд того ж дня це нова поїздка, а не та, що вже скінчилась", () => {
    const next = checkIn(data([trip('morning', 0, 0)]), { id: 'new', travelerIds: ['a', 'b'], country: 'PL', on: TODAY });
    expect(next.trips.map((t) => [t.id, t.end])).toEqual([
      ['morning', iso(0)],
      ['new', null],
    ]);
  });

  it("закриває поїздку, з якої ще не виїхали: в'їхав далі, отже там уже не є", () => {
    const next = checkIn(data([trip('pl', -5, null), trip('old', -40, -30)]), {
      id: 'cz',
      travelerIds: ['a', 'b'],
      country: 'CZ',
      on: TODAY,
    });
    expect(next.trips.map((t) => [t.id, t.end])).toEqual([
      ['pl', iso(0)],
      ['old', iso(-30)],
      ['cz', null],
    ]);
  });

  it('хто далі не поїхав, для того попередня поїздка триває', () => {
    const next = checkIn(data([trip('pl', -5, null)]), { id: 'cz', travelerIds: ['a'], country: 'CZ', on: TODAY - 1 });
    const of = (who: string) => next.trips.filter((t) => t.travelerIds.includes(who)).map((t) => [t.country, t.end]);
    expect(of('a')).toEqual([
      ['PL', iso(-1)],
      ['CZ', null],
    ]);
    expect(of('b')).toEqual([['PL', null]]);
    expect(new Set(next.trips.map((t) => t.id)).size).toBe(3);
  });

  it('поїздку з відомою датою виїзду не скорочує: до сусідньої країни могли заїхати на день', () => {
    const next = checkIn(data([trip('pl', -5, 6)]), { id: 'cz', travelerIds: ['a', 'b'], country: 'CZ', on: TODAY });
    expect(next.trips[0].end).toBe(iso(6));
  });

  it('далеку заплановану поїздку не чіпає', () => {
    const next = checkIn(data([trip('plan', 20, 28)]), { id: 'new', travelerIds: ['a', 'b'], country: 'PL', on: TODAY });
    expect(next.trips.map((t) => t.id).sort()).toEqual(['new', 'plan']);
  });
});

describe('напрямок на екрані кордону', () => {
  const away = checkIn(data(), { id: 'new', travelerIds: ['a'], country: 'PL', on: TODAY });
  it("після в'їзду показує дорогу додому, після виїзду знову за кордон", () => {
    expect(away.settings.direction).toBe('in');
    expect(checkOut(away, ['a'], TODAY + 5, () => 'x').settings.direction).toBe('out');
  });
  it('чужа відмітка напрямку не міняє', () => {
    expect(checkIn(data(), { id: 'new', travelerIds: ['b'], country: 'PL', on: TODAY }).settings.direction).toBe('out');
  });
});

describe('відмітка про виїзд', () => {
  it('закриває поточну поїздку сьогоднішнім днем, навіть якщо планували довше', () => {
    expect(checkOut(data([trip('t', -5, null)]), ['a', 'b'], TODAY, () => 'x').trips[0].end).toBe(iso(0));
    expect(checkOut(data([trip('t', -5, 6)]), ['a', 'b'], TODAY, () => 'x').trips[0].end).toBe(iso(0));
  });

  it('якщо виїжджає лише частина родини, для решти поїздка триває', () => {
    const next = checkOut(data([trip('t', -5, null)]), ['a'], TODAY, () => 'split');
    expect(next.trips).toHaveLength(2);
    expect(next.trips.find((t) => t.travelerIds.includes('a'))).toMatchObject({ end: iso(0), travelerIds: ['a'] });
    expect(next.trips.find((t) => t.travelerIds.includes('b'))).toMatchObject({ end: null, travelerIds: ['b'] });
    expect(new Set(next.trips.map((t) => t.id)).size).toBe(2);
  });

  it('минулі й майбутні поїздки не чіпає', () => {
    const trips = [trip('old', -30, -20), trip('plan', 5, 9)];
    expect(checkOut(data(trips), ['a', 'b'], TODAY, () => 'x').trips).toEqual(trips);
  });
});

describe('люди', () => {
  it('разом з людиною зникають її поїздки, спільні лишаються іншим', () => {
    const next = removeTraveler(data([trip('mine', -9, -5, ['a']), trip('ours', 3, 5)]), 'a');
    expect(next.travelers.map((t) => t.id)).toEqual(['b']);
    expect(next.trips).toEqual([trip('ours', 3, 5, ['b'])]);
    expect(next.activeId).toBe('b');
  });

  it('останню людину видалити не можна', () => {
    const one = { ...data(), travelers: [person('a')] };
    expect(removeTraveler(one, 'a')).toBe(one);
  });
});

describe('збереження поїздки', () => {
  it('додає нову і замінює стару за id', () => {
    const added = saveTrip(data(), trip('t', 1, 2));
    expect(added.trips).toHaveLength(1);
    expect(saveTrip(added, trip('t', 1, 5)).trips).toEqual([trip('t', 1, 5)]);
  });
});

describe('кордон одним рухом', () => {
  const me = person('a');

  it('хто за кордоном, той виїжджає: з тією ж країною і людьми', () => {
    expect(crossingNow(data([trip('t', -5, null)]), me, TODAY)).toEqual({
      kind: 'out',
      country: 'PL',
      travelerIds: ['a', 'b'],
      transport: undefined,
    });
  });

  it('поїздка вже ось-ось: країну, людей і транспорт беремо з плану', () => {
    const plan: Trip = { ...trip('plan', 2, 9), country: 'AT', transport: 'train' };
    expect(crossingNow(data([trip('old', -40, -30), plan]), me, TODAY)).toEqual({
      kind: 'in',
      country: 'AT',
      travelerIds: ['a', 'b'],
      transport: 'train',
    });
  });

  it('до далекого плану ще рано: їдемо туди, куди їздили востаннє, і лише я', () => {
    const last: Trip = { ...trip('last', -20, -10), country: 'RO', transport: 'car' };
    const next = crossingNow(data([trip('old', -90, -80), last, { ...trip('plan', 30, 40), country: 'AT' }]), me, TODAY);
    expect(next).toEqual({ kind: 'in', country: 'RO', travelerIds: ['a'], transport: 'car' });
  });

  it('перша поїздка в житті: куди, ще невідомо, треба запитати', () => {
    expect(crossingNow(data(), me, TODAY)).toEqual({ kind: 'in', country: null, travelerIds: ['a'], transport: undefined });
  });
});
