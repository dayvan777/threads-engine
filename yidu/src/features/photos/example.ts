import type { CountryCode } from '@/data/countries';
import type { Library, Place } from '@/domain/scan';
import type { Shot } from '@/domain/stays';
import { type Traveler, type Trip, tripEnd, tripsOf, tripStart } from '@/domain/travel';
import type { Day } from '@/lib/dates';

const p = (lat: number, lon: number): Place => ({ lat, lon });
const HOME = [p(50.45, 30.52), p(49.84, 24.03)];
/** Куди їздять у прикладі. */
const TOWNS: Partial<Record<CountryCode, Place>> = {
  PL: p(50.06, 19.94),
  HU: p(47.5, 19.04),
  SK: p(48.72, 21.26),
  RO: p(45.65, 25.6),
  MD: p(47.01, 28.86),
  BG: p(43.21, 27.8),
  IT: p(41.9, 12.5),
  DE: p(52.52, 13.4),
  CZ: p(50.08, 14.43),
  AT: p(48.21, 16.37),
  ES: p(41.4, 2.1),
  TR: p(41.01, 28.9),
  ME: p(42.45, 19.2),
};

/** Поїздки, про які в прикладі забули: країна, скільки днів тому, у які дні знімали. */
const FORGOTTEN: readonly [CountryCode, number, readonly number[]][] = [
  ['SK', 33, [0]],
  ['HU', 65, [0, 1, 3]],
  ['RO', 262, [0, 2, 3, 4]],
  ['MD', 318, [0]],
  ['DE', 436, [0, 1, 4, 5, 8, 11]],
  ['ES', 655, [0, 1, 2, 4, 6, 8, 10]],
  ['TR', 722, [0, 1, 3, 5, 7]],
  ['ME', 1000, [0, 1, 3, 4, 6, 7, 9]],
];
/** Поїздки прикладу, у яких день в'їзду записано на добу пізніше, ніж було. */
const LATE = new Set(['d3', 'd4']);

const MINUTE = 60_000;
const at = (day: Day, minutes: number, place: Place): Shot => ({ at: day * 1440 * MINUTE + minutes * MINUTE, ...place });
/** Три знімки за день: зранку, вдень і ввечері. */
const day = (on: Day, place: Place): Shot[] => [at(on, 8 * 60 + 12, place), at(on, 13 * 60 + 40, place), at(on, 18 * 60 + 5, place)];

/** Вигадані знімки: дім, записані поїздки і кілька забутих. Дати відносні, як і в усього прикладу. */
export function exampleShots(trips: readonly Trip[], me: Traveler, today: Day): Shot[] {
  const away: { from: Day; to: Day; shots: Shot[] }[] = [];
  for (const t of tripsOf(trips, me)) {
    const [start, end] = [tripStart(t) - (LATE.has(t.id) ? 1 : 0), tripEnd(t, today)];
    if (end >= today) continue;
    const days = Array.from({ length: end - start + 1 }, (_, i) => start + i).filter((d, i) => i % 2 === 0 || d === end);
    away.push({ from: start, to: end, shots: days.flatMap((d) => day(d, TOWNS[t.country]!)) });
  }
  for (const [code, ago, days] of FORGOTTEN) {
    const start = today - ago;
    const end = start + days.at(-1)!;
    const shots = days.flatMap((d) => day(start + d, TOWNS[code]!));
    // До Німеччини їхали через Польщу: туди вдень, назад зранку.
    if (code === 'DE') shots.push(at(start - 1, 15 * 60, TOWNS.PL!), at(end + 1, 9 * 60, TOWNS.PL!));
    away.push({ from: start - (code === 'DE' ? 1 : 0), to: end + (code === 'DE' ? 1 : 0), shots });
  }
  const isAway = (d: Day) => away.some((a) => d >= a.from && d <= a.to);
  const home = Array.from({ length: 1130 }, (_, i) => today - i).filter(
    (d) => !isAway(d) && (d % 3 === 0 || isAway(d + 1) || isAway(d - 1)),
  );
  return [...away.flatMap((a) => a.shots), ...home.flatMap((d) => day(d, HOME[Math.floor(d / 40) % 2]))];
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Вигадані знімки замість бібліотеки телефона. `pace`: скільки часу займає місяць, щоб пошук було видно. */
export const exampleLibrary = (shots: readonly Shot[], pace = 0): Library => ({
  async list(from, to) {
    if (pace) await wait(pace);
    return shots.flatMap((s, i) => (s.at >= from && s.at < to ? [{ id: String(i), at: s.at }] : []));
  },
  async locate(id) {
    if (pace) await wait(pace / 40);
    const { lat, lon } = shots[Number(id)];
    return { lat, lon };
  },
});
