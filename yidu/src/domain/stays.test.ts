import { toDay, toISO } from '@/lib/dates';
import { emptyData } from './changes';
import { addFound, dayThere, findTrips, type Found, guessed, type Shot, SINCE, type Span } from './stays';
import type { Traveler, Trip } from './travel';

const PLACES = {
  kyiv: [50.45, 30.52],
  lviv: [49.84, 24.03],
  krakow: [50.06, 19.94],
  berlin: [52.52, 13.4],
  prague: [50.08, 14.43],
  vienna: [48.21, 16.37],
  budapest: [47.5, 19.04],
  chisinau: [47.01, 28.86],
  bucharest: [44.43, 26.1],
  belgrade: [44.81, 20.46],
  solotvyno: [47.9567, 23.8697],
  sea: [43.5, 34],
} as const;
type Place = keyof typeof PLACES;

const day = (n: number) => toDay('2026-09-01') + n - 1;
const TODAY = toDay('2026-12-01');
/** Знімок n-го вересня 2026 о цій годині за Гринвічем. */
const shot = (n: number, place: Place, hour = 12): Shot => ({
  at: day(n) * 86_400_000 + hour * 3_600_000,
  lat: PLACES[place][0],
  lon: PLACES[place][1],
});

const me: Traveler = { id: 'me', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const protectedIn = (country: 'DE' | 'PL'): Traveler => ({ ...me, status: { kind: 'protection', country } });
const trip = (country: Trip['country'], start: number, end: number | null, more: Partial<Trip> = {}): Trip => ({
  id: `${country}-${start}`,
  travelerIds: ['me'],
  country,
  start: toISO(day(start)),
  end: end === null ? null : toISO(day(end)),
  ...more,
});

const find = (
  shots: Shot[],
  { trips = [], who = me, today = TODAY, since = day(-30) }: { trips?: Trip[]; who?: Traveler; today?: number; since?: number } = {},
) => findTrips(shots, { trips, me: who, today, since });
/** Коротко: країна і числа вересня. */
const short = (list: Found[]) => list.map((f) => `${f.country} ${f.start - day(1) + 1}-${f.end - day(1) + 1}`);
const nights = (list: number[]) => list.map((d) => d - day(1) + 1);

describe('день на годиннику там, де зроблено знімок', () => {
  const at = (iso: string) => Date.parse(iso);

  test('у Польщі влітку на дві години більше за Гринвіч, взимку на одну', () => {
    expect(toISO(dayThere(at('2026-07-01T22:30:00Z'), 'PL'))).toBe('2026-07-02');
    expect(toISO(dayThere(at('2026-12-01T22:30:00Z'), 'PL'))).toBe('2026-12-01');
    expect(toISO(dayThere(at('2026-12-01T23:30:00Z'), 'PL'))).toBe('2026-12-02');
  });

  test('літній час починається й закінчується в останню неділю місяця', () => {
    // 28 березня 2026 субота, 29 неділя: перехід о першій за Гринвічем.
    expect(toISO(dayThere(at('2026-03-28T22:30:00Z'), 'DE'))).toBe('2026-03-28');
    expect(toISO(dayThere(at('2026-03-29T22:30:00Z'), 'DE'))).toBe('2026-03-30');
    expect(toISO(dayThere(at('2026-10-24T22:30:00Z'), 'DE'))).toBe('2026-10-25');
    expect(toISO(dayThere(at('2026-10-25T22:30:00Z'), 'DE'))).toBe('2026-10-25');
  });

  test('Туреччина й Грузія годинник не переводять', () => {
    expect(toISO(dayThere(at('2026-12-01T21:30:00Z'), 'TR'))).toBe('2026-12-02');
    expect(toISO(dayThere(at('2026-07-01T20:30:00Z'), 'TR'))).toBe('2026-07-01');
    expect(toISO(dayThere(at('2026-12-01T20:30:00Z'), 'GE'))).toBe('2026-12-02');
  });

  test('Португалія йде за Гринвічем, Україна попереду на дві-три години', () => {
    expect(toISO(dayThere(at('2026-12-01T23:30:00Z'), 'PT'))).toBe('2026-12-01');
    expect(toISO(dayThere(at('2026-12-01T22:30:00Z'), 'UA'))).toBe('2026-12-02');
    expect(toISO(dayThere(at('2026-07-01T21:30:00Z'), 'UA'))).toBe('2026-07-02');
  });
});

describe('з окремих знімків складаються поїздки', () => {
  test('дні однієї країни стають однією поїздкою', () => {
    const { found, known } = find([shot(3, 'kyiv'), shot(4, 'krakow'), shot(5, 'krakow'), shot(6, 'krakow'), shot(8, 'kyiv')]);
    expect(short(found)).toEqual(['PL 4-6']);
    expect(nights(found[0].seen)).toEqual([4, 5, 6]);
    expect(guessed(found[0])).toBe(0);
    expect(known).toBe(0);
  });

  test('знімки можуть прийти в будь-якому порядку', () => {
    expect(short(find([shot(6, 'krakow'), shot(4, 'krakow'), shot(9, 'kyiv'), shot(1, 'kyiv')]).found)).toEqual(['PL 4-6']);
  });

  test('день кордону належить поїздці, навіть коли знімали з обох боків', () => {
    const { found } = find([shot(4, 'lviv', 6), shot(4, 'krakow', 18), shot(6, 'krakow', 6), shot(6, 'lviv', 18)]);
    expect(short(found)).toEqual(['PL 4-6']);
  });

  test('між знімками однієї країни пропуск заповнюємо, але видно, що це припущення', () => {
    const { found } = find([shot(4, 'krakow'), shot(9, 'krakow')]);
    expect(short(found)).toEqual(['PL 4-9']);
    expect(nights(found[0].seen)).toEqual([4, 9]);
    expect(guessed(found[0])).toBe(4);
  });

  test('довгу перерву не вигадуємо: це дві поїздки', () => {
    expect(short(find([shot(1, 'krakow'), shot(15, 'krakow')]).found)).toEqual(['PL 1-15']);
    expect(short(find([shot(1, 'krakow'), shot(16, 'krakow')]).found)).toEqual(['PL 16-16', 'PL 1-1']);
  });

  test('знімок в Україні закриває поїздку, хоч би який короткий пропуск', () => {
    const { found } = find([shot(4, 'krakow'), shot(5, 'krakow'), shot(7, 'lviv'), shot(9, 'krakow')]);
    expect(short(found)).toEqual(['PL 9-9', 'PL 4-5']);
  });

  test('один знімок біля кордону, прийнятий за Україну, поїздку не розриває', () => {
    const { found } = find([shot(4, 'krakow', 8), shot(4, 'lviv', 12), shot(4, 'krakow', 16), shot(5, 'krakow')]);
    expect(short(found)).toEqual(['PL 4-5']);
  });

  test('море й країни, яких немає в застосунку, нічого не вирішують', () => {
    const { found, shots } = find([shot(4, 'krakow'), shot(5, 'sea'), shot(6, 'krakow')]);
    expect(short(found)).toEqual(['PL 4-6']);
    expect(nights(found[0].seen)).toEqual([4, 6]);
    expect(shots).toBe(3);
  });

  test('майбутнє з годинника, який збився, відкидаємо', () => {
    expect(find([shot(4, 'krakow')], { today: day(3) }).found).toEqual([]);
  });

  test('найновіші згори, поїздки поза обраним часом не показуємо', () => {
    const shots = [shot(1, 'krakow'), shot(3, 'kyiv'), shot(10, 'budapest'), shot(12, 'kyiv')];
    expect(short(find(shots).found)).toEqual(['HU 10-10', 'PL 1-1']);
    expect(short(find(shots, { since: day(2) }).found)).toEqual(['HU 10-10']);
    // Почалась раніше, але ще зачіпає цей час: лишається цілою.
    expect(short(find([shot(1, 'krakow'), shot(4, 'krakow')], { since: day(3) }).found)).toEqual(['PL 1-4']);
  });

  test('памʼятає останній знімок удома перед поїздкою і перший після', () => {
    const [pl] = find([shot(2, 'kyiv'), shot(5, 'krakow'), shot(8, 'krakow'), shot(11, 'lviv')]).found;
    expect(nights([pl.left!, pl.back!])).toEqual([2, 11]);
    const [alone] = find([shot(5, 'krakow')]).found;
    expect([alone.left, alone.back]).toEqual([null, null]);
  });

  test('хто щойно знімав за кордоном і додому ще не повернувся, той, мабуть, досі там', () => {
    expect(find([shot(4, 'krakow'), shot(9, 'krakow')], { today: day(10) }).found[0].open).toBe(true);
    expect(find([shot(4, 'krakow'), shot(9, 'krakow')], { today: day(20) }).found[0].open).toBe(false);
    expect(find([shot(4, 'krakow'), shot(9, 'krakow'), shot(10, 'lviv')], { today: day(10) }).found[0].open).toBe(false);
  });

  test('знімки біля самого кордону непевні: мапа спрощена', () => {
    const { found } = find([shot(4, 'solotvyno'), shot(5, 'solotvyno')]);
    expect(short(found)).toEqual(['RO 4-5']);
    expect(found[0].edge).toBe(true);
    // Є ще хоч один знімок далі від кордону, отже людина справді там.
    expect(find([shot(4, 'solotvyno'), shot(5, 'bucharest')]).found[0].edge).toBe(false);
    expect(find([shot(4, 'krakow')]).found[0].edge).toBe(false);
  });
});

describe('дорогою через інші країни', () => {
  test('день у Польщі дорогою до Німеччини стає частиною поїздки до Німеччини', () => {
    const { found } = find([
      shot(1, 'lviv', 6),
      shot(1, 'krakow', 14),
      shot(2, 'berlin'),
      shot(8, 'berlin'),
      shot(9, 'krakow', 8),
      shot(9, 'krakow', 12),
      shot(9, 'lviv', 20),
    ]);
    expect(short(found)).toEqual(['DE 1-9']);
    expect(found[0].via).toEqual(['PL']);
    expect(nights(found[0].seen)).toEqual([1, 2, 8, 9]);
  });

  test('кілька країн дорогою збираються по черзі', () => {
    const { found } = find([
      shot(1, 'krakow', 8),
      shot(1, 'prague', 16),
      shot(2, 'vienna'),
      shot(6, 'vienna'),
      shot(7, 'krakow'),
      shot(8, 'kyiv'),
    ]);
    expect(short(found)).toEqual(['AT 1-7']);
    expect(found[0].via).toEqual(['PL', 'CZ']);
  });

  test('нічна дорога на дві дати теж лише дорога', () => {
    const { found } = find([shot(1, 'krakow', 20), shot(2, 'krakow', 5), shot(2, 'berlin', 12), shot(6, 'berlin')]);
    expect(short(found)).toEqual(['DE 1-6']);
  });

  test('ночівля в іншій країні це вже окрема поїздка', () => {
    const { found } = find([shot(1, 'krakow', 10), shot(2, 'krakow', 16), shot(3, 'berlin'), shot(6, 'berlin')]);
    expect(short(found)).toEqual(['DE 3-6', 'PL 1-2']);
    expect(found.every((f) => !f.transit && f.via.length === 0)).toBe(true);
  });

  test('де в людини захист, там дні не рахуються, а дорогою рахуються: зливати не можна', () => {
    const { found } = find([shot(1, 'krakow'), shot(2, 'berlin'), shot(8, 'berlin')], { who: protectedIn('DE') });
    expect(short(found)).toEqual(['DE 2-8', 'PL 1-1']);
    expect(found.map((f) => f.transit)).toEqual([false, true]);
  });

  test('Молдова дорогою до Румунії окремо: там дні не рахуються', () => {
    const { found } = find([shot(1, 'chisinau', 8), shot(1, 'bucharest', 18), shot(5, 'bucharest')]);
    expect(short(found)).toEqual(['RO 1-5', 'MD 1-1']);
    expect(found.map((f) => f.transit)).toEqual([false, true]);
  });

  test('одноденна поїздка сама по собі це не дорога', () => {
    const { found } = find([shot(3, 'lviv'), shot(4, 'krakow'), shot(5, 'lviv')]);
    expect(short(found)).toEqual(['PL 4-4']);
    expect(found[0].transit).toBe(false);
  });

  test('коли всюди були по кілька годин, головна та країна, де були довше', () => {
    const { found } = find([shot(4, 'krakow', 6), shot(4, 'budapest', 10), shot(4, 'budapest', 18), shot(5, 'kyiv')]);
    expect(short(found)).toEqual(['HU 4-4']);
    expect(found[0].via).toEqual(['PL']);
  });

  test('день чи два без знімків між двома країнами не губляться', () => {
    const { found } = find([shot(1, 'krakow'), shot(3, 'krakow'), shot(6, 'berlin'), shot(9, 'berlin')]);
    expect(short(found)).toEqual(['DE 6-9', 'PL 1-5']);
    expect(guessed(found[1])).toBe(3);
  });

  test('непевні дні між Молдовою й Румунією дістаються тій, де вони рахуються', () => {
    const { found } = find([shot(1, 'chisinau', 6), shot(3, 'chisinau'), shot(6, 'bucharest'), shot(9, 'bucharest')]);
    expect(short(found)).toEqual(['RO 4-9', 'MD 1-3']);
  });

  test('далекі одна від одної країни без знімків між ними не зшиваємо', () => {
    expect(short(find([shot(1, 'krakow'), shot(3, 'krakow'), shot(12, 'berlin'), shot(14, 'berlin')]).found)).toEqual([
      'DE 12-14',
      'PL 1-3',
    ]);
  });
});

describe('записане вдруге не пропонуємо', () => {
  const krakow = [shot(4, 'krakow'), shot(5, 'krakow'), shot(6, 'krakow')];

  test('поїздка, яка вже є, лише рахується', () => {
    expect(find(krakow, { trips: [trip('PL', 4, 6)] })).toMatchObject({ found: [], known: 1 });
    expect(find(krakow, { trips: [trip('PL', 1, 20)] })).toMatchObject({ found: [], known: 1 });
    // Хто ще там, той там до сьогодні.
    expect(find(krakow, { trips: [trip('PL', 4, null)] })).toMatchObject({ found: [], known: 1 });
  });

  test('чужа поїздка не рахується за свою', () => {
    expect(short(find(krakow, { trips: [trip('PL', 4, 6, { travelerIds: ['other'] })] }).found)).toEqual(['PL 4-6']);
  });

  test('день у сусідній країні під час записаної поїздки вже пораховано', () => {
    const shots = [shot(3, 'berlin'), shot(5, 'krakow'), shot(6, 'krakow', 20), shot(8, 'berlin')];
    expect(find(shots, { trips: [trip('DE', 1, 10)] })).toMatchObject({ found: [] });
  });

  test('а якщо записано країну, де дні не рахуються, то знімки з іншої важливі', () => {
    const { found } = find(krakow, { trips: [trip('DE', 1, 10)], who: protectedIn('DE') });
    expect(short(found)).toEqual(['PL 4-6']);
  });

  test('знімки до в’їзду чи після виїзду подовжують записану поїздку', () => {
    const { found } = find([shot(3, 'krakow'), ...krakow, shot(7, 'krakow')], { trips: [trip('PL', 4, 5)] });
    expect(short(found)).toEqual(['PL 3-7']);
    expect(found[0].tripId).toBe('PL-4');
    expect(nights([found[0].was!.start, found[0].was!.end])).toEqual([4, 5]);
  });

  test('нову поїздку до тієї ж країни не приклеюємо до старої через здогад', () => {
    // Виїзд пʼятого людина записала сама, отже знімок десятого це інша поїздка.
    const { found } = find([shot(4, 'krakow'), shot(10, 'krakow')], { trips: [trip('PL', 3, 5)] });
    expect(short(found)).toEqual(['PL 10-10']);
    expect(found[0].tripId).toBeNull();
  });

  test('припущення між двома записаними поїздками не доказ', () => {
    const { found, known } = find([shot(4, 'krakow'), shot(12, 'krakow')], { trips: [trip('PL', 3, 5), trip('PL', 12, 14)] });
    expect(found).toEqual([]);
    expect(known).toBe(1);
  });

  test('нова країна одразу після записаної починається зі спільного дня', () => {
    const { found } = find([shot(8, 'berlin'), shot(9, 'berlin', 6), shot(9, 'prague', 18), shot(12, 'prague')], {
      trips: [trip('DE', 1, 9)],
    });
    expect(short(found)).toEqual(['CZ 9-12']);
  });

  test('подовжена поїздка, з якої ще не виїхали, лишається відкритою', () => {
    const { found } = find([shot(3, 'krakow'), shot(6, 'krakow')], { trips: [trip('PL', 5, null)], today: day(7) });
    expect(short(found)).toEqual(['PL 3-7']);
    expect(found[0]).toMatchObject({ tripId: 'PL-5', open: true });
  });
});

describe('пришити знайдене', () => {
  let n = 0;
  const newId = () => `new-${++n}`;
  beforeEach(() => (n = 0));
  const data = (trips: Trip[] = []) => ({ ...emptyData(), travelers: [me, { ...me, id: 'kid', name: 'Софійка' }], activeId: 'me', trips });

  test('кожна знахідка стає поїздкою обраних людей', () => {
    const { found } = find([shot(4, 'krakow'), shot(6, 'krakow'), shot(8, 'kyiv'), shot(10, 'budapest')]);
    const { trips } = addFound(data(), found, ['me', 'kid'], TODAY, newId);
    expect(trips).toEqual([
      { id: 'new-1', travelerIds: ['me', 'kid'], country: 'HU', start: '2026-09-10', end: '2026-09-10' },
      { id: 'new-2', travelerIds: ['me', 'kid'], country: 'PL', start: '2026-09-04', end: '2026-09-06' },
    ]);
  });

  test('хто ще там, у того поїздка без дати виїзду', () => {
    const { found } = find([shot(4, 'krakow'), shot(9, 'krakow')], { today: day(9) });
    expect(addFound(data(), found, ['me'], day(9), newId).trips[0].end).toBeNull();
  });

  test('подовжує записану, не створюючи другої', () => {
    const old = trip('PL', 5, 6, { travelerIds: ['me'], transport: 'car', crossingId: 'krakivets-korczowa' });
    const { found } = find([shot(4, 'krakow'), shot(7, 'krakow')], { trips: [old] });
    expect(addFound(data([old]), found, ['me'], TODAY, newId).trips).toEqual([{ ...old, start: '2026-09-04', end: '2026-09-07' }]);
  });

  test('кого не обрали, тому спільну поїздку не подовжуємо', () => {
    const old = trip('PL', 5, 6, { travelerIds: ['me', 'kid'] });
    const { found } = find([shot(4, 'krakow'), shot(7, 'krakow')], { trips: [old] });
    expect(addFound(data([old]), found, ['me'], TODAY, newId).trips).toEqual([
      { ...old, travelerIds: ['kid'] },
      { ...old, id: 'new-1', travelerIds: ['me'], start: '2026-09-04', end: '2026-09-07' },
    ]);
  });

  test('у кого ця поїздка вже є, тому вдруге не записуємо', () => {
    const kids = trip('PL', 4, 6, { travelerIds: ['kid'] });
    const { found } = find([shot(4, 'krakow'), shot(6, 'krakow')], { trips: [kids] });
    expect(addFound(data([kids]), found, ['me', 'kid'], TODAY, newId).trips.at(-1)?.travelerIds).toEqual(['me']);
  });

  test('виправлені дати важливіші за знайдені', () => {
    const { found } = find([shot(4, 'krakow'), shot(6, 'krakow')]);
    const fixed: Record<string, Span> = { [found[0].id]: { start: day(3), end: day(8) } };
    const picks = found.map((f) => ({ ...f, ...fixed[f.id] }));
    expect(addFound(data(), picks, ['me'], TODAY, newId).trips[0]).toMatchObject({ start: '2026-09-03', end: '2026-09-08' });
  });
});

test('для лічильника шукаємо 180 днів, для «Моєї Європи» три роки', () => {
  expect(TODAY - SINCE.count(TODAY) + 1).toBe(180);
  expect(toISO(SINCE.europe(TODAY))).toBe('2023-12-01');
});
