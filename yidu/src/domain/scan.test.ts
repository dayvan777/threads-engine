import { toDay } from '@/lib/dates';
import { type Library, type Place, scan, type Snap, type Step } from './scan';

const DAY = 86_400_000;
const TODAY = toDay('2026-12-01');
const HERE: Place = { lat: 50.06, lon: 19.94 };

/** Бібліотека на памʼяті: рахує, скільки разів її питали. */
function library(snaps: (Snap & { place?: Place | null })[], more: Partial<Library> = {}) {
  const places = new Map(snaps.map((s) => [s.id, s.place === undefined ? HERE : s.place]));
  const asked: string[] = [];
  const spans: [number, number][] = [];
  const lib: Library = {
    list: async (from, to) => {
      spans.push([from, to]);
      return snaps.filter((s) => s.at >= from && s.at < to);
    },
    locate: async (id) => {
      asked.push(id);
      return places.get(id) ?? null;
    },
    ...more,
  };
  return { lib, asked, spans };
}

const on = (iso: string, count: number, place?: (i: number) => Place | null) =>
  Array.from({ length: count }, (_, i) => ({ id: `${iso}#${i}`, at: toDay(iso) * DAY + 6 * 3_600_000 + i * 60_000, place: place?.(i) }));
const run = (lib: Library, days = 60, more: Partial<Parameters<typeof scan>[1]> = {}) =>
  scan(lib, { since: TODAY - days + 1, today: TODAY, ...more });

test('проходить увесь час від сьогодні в минуле, без дірок і без повторів', async () => {
  const { lib, spans } = library([]);
  await run(lib, 70);
  expect(spans.length).toBeGreaterThan(1);
  // Добу запасу з обох боків: у різних країнах день починається не водночас.
  expect(spans[0][1]).toBe((TODAY + 2) * DAY);
  expect(spans.at(-1)![0]).toBe((TODAY - 69 - 1) * DAY);
  for (let i = 1; i < spans.length; i++) expect(spans[i][1]).toBe(spans[i - 1][0]);
});

test('на день питає кілька місць, а не всі знімки, і завжди перший та останній', async () => {
  const { lib, asked } = library(on('2026-11-20', 500));
  const shots = await run(lib);
  expect(shots).toHaveLength(4);
  expect(asked).toHaveLength(4);
  expect(asked).toEqual(expect.arrayContaining(['2026-11-20#0', '2026-11-20#499']));
  expect(shots[0]).toEqual({ at: toDay('2026-11-20') * DAY + 6 * 3_600_000, ...HERE });
});

test('коли знімок без місця, бере сусідній', async () => {
  // Місце лише в кожного п’ятого.
  const { lib } = library(on('2026-11-20', 100, (i) => (i % 5 === 0 ? HERE : null)));
  expect(await run(lib)).toHaveLength(4);
});

test('день зовсім без місць не з’їдає весь час', async () => {
  const { lib, asked } = library(on('2026-11-20', 400, () => null));
  expect(await run(lib)).toEqual([]);
  expect(asked.length).toBeLessThanOrEqual(24);
  expect(new Set(asked).size).toBe(asked.length);
});

test('кілька знімків за день перевіряє всі', async () => {
  const { lib } = library(on('2026-11-20', 3));
  expect(await run(lib)).toHaveLength(3);
});

test('один зіпсований знімок пошуку не спиняє', async () => {
  const snaps = on('2026-11-20', 3);
  const { lib } = library(snaps, {
    locate: async (id) => {
      if (id === snaps[0].id) throw new Error('немає файла');
      return HERE;
    },
  });
  expect(await run(lib)).toHaveLength(2);
});

test('якщо бібліотека не читається, про це треба знати', async () => {
  const { lib } = library([], { list: async () => Promise.reject(new Error('немає доступу')) });
  await expect(run(lib)).rejects.toThrow('немає доступу');
});

test('розповідає, де він зараз і що щойно знайшов', async () => {
  const { lib } = library([...on('2026-11-20', 2), ...on('2026-10-15', 2)]);
  const steps: Step[] = [];
  await run(lib, 60, { onStep: (s) => steps.push(s) });
  const done = steps.map((s) => s.done);
  expect(done).toEqual([...done].sort((a, b) => a - b));
  expect(done.at(-1)).toBe(1);
  const days = steps.filter((s) => s.shots.length > 0).map((s) => s.day);
  expect(days).toEqual([toDay('2026-11-20'), toDay('2026-10-15')]);
});

test('«Досить» спиняє пошук і лишає вже знайдене', async () => {
  const stop = new AbortController();
  const { lib, asked } = library([...on('2026-11-20', 2), ...on('2026-10-05', 2)]);
  const shots = await run(lib, 60, { signal: stop.signal, onStep: (s) => s.shots.length > 0 && stop.abort() });
  expect(shots).toHaveLength(2);
  expect(asked.every((id) => id.startsWith('2026-11-20'))).toBe(true);
});
