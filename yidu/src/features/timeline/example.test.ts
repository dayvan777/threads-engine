import { findTrips, guessed, SINCE } from '@/domain/stays';
import { readTimeline } from '@/domain/timeline';
import { toDay } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { exampleFile, PIECE } from './example';

const today = toDay('2026-12-25');
const { trips, travelers } = demoData(today);
const me = travelers[0];

test('вигаданий файл читає той самий читач, що й справжній, і знаходить у ньому забуті поїздки', async () => {
  const read = await readTimeline(exampleFile(trips, me, today), { since: SINCE.europe(today) - 30, today });
  if ('fault' in read) throw new Error(read.fault);
  const { found } = findTrips(read.shots, { trips, me, today, since: SINCE.europe(today) });
  expect(new Set(found.map((f) => f.country)).size).toBeGreaterThanOrEqual(8);
  expect(found.some((f) => f.tripId !== null)).toBe(true);
  // Хронологія, на відміну від фото, знає кожен день.
  expect(found.filter((f) => guessed(f) > 0)).toEqual([]);
});

test('читається за кілька разів: Клек устигає пройтись', () => {
  const pieces = exampleFile(trips, me, today).size / PIECE;
  expect(pieces).toBeGreaterThan(12);
  expect(pieces).toBeLessThan(40);
});
