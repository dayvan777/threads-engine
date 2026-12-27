import { scan } from '@/domain/scan';
import { type Depth, findTrips, guessed, SINCE } from '@/domain/stays';
import { tripEnd, tripsOf } from '@/domain/travel';
import { countryAt } from '@/domain/where';
import { toDay } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { exampleLibrary, exampleShots } from './example';

const today = toDay('2026-12-25');
const data = demoData(today);

const search = async (id: string, depth: Depth) => {
  const me = data.travelers.find((t) => t.id === id)!;
  const since = SINCE[depth](today);
  const shots = await scan(exampleLibrary(exampleShots(data.trips, me, today)), { since: since - 30, today });
  return { me, ...findTrips(shots, { trips: data.trips, me, today, since }) };
};

test('кожне вигадане місце справді лежить у своїй країні', () => {
  const shots = exampleShots(data.trips, data.travelers[0], today);
  expect(shots.length).toBeGreaterThan(100);
  expect(shots.map((s) => countryAt(s.lat, s.lon)).filter((c) => c === null)).toEqual([]);
});

test('за 180 днів приклад показує забуту поїздку, одноденну і неточні дати', async () => {
  const { found } = await search('olena', 'count');
  expect(found.map((f) => f.country)).toEqual(['SK', 'HU', 'IT']);
  const [sk, hu, it] = found;
  expect(sk.end - sk.start).toBe(0);
  expect(guessed(hu)).toBeGreaterThan(0);
  expect(it.tripId).toBe('d3');
});

test('за три роки знаходяться ще й давні країни, зокрема дорога через Польщу', async () => {
  const { found } = await search('olena', 'europe');
  expect(new Set(found.map((f) => f.country)).size).toBeGreaterThanOrEqual(8);
  expect(found.find((f) => f.country === 'DE')?.via).toEqual(['PL']);
  expect(found.every((f) => !f.edge && !f.open)).toBe(true);
});

test.each(['olena', 'andrii', 'sofiia'])('записані поїздки приклад не пропонує вдруге: %s', async (id) => {
  const { me, found, known } = await search(id, 'count');
  const past = tripsOf(data.trips, me).filter((t) => tripEnd(t, today) < today);
  expect(known).toBe(past.length - found.filter((f) => f.tripId).length);
});
