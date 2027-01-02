import type { Shot } from '@/domain/stays';
import type { Traveler, Trip } from '@/domain/travel';
import { exampleShots } from '@/features/photos/example';
import type { Day } from '@/lib/dates';
import type { Picked } from '@/lib/timeline-file';

/** Приклад малий, тож читаємо його дрібніше за справжній: інакше дороги не видно. */
export const PIECE = 480;

const same = (a: Shot, b: Shot) => a.lat === b.lat && a.lon === b.lon;
const time = (at: number) => new Date(at).toISOString();

/**
 * Ті самі вигадані поїздки, що й у фото, але файлом, який вивантажує iPhone: місце й увесь час, проведений там.
 * `pace`: скільки чекати перед кожним шматком, щоб було видно, як Клек іде.
 */
export function exampleFile(trips: readonly Trip[], me: Traveler, today: Day, pace = 0): Picked {
  const stays: { place: Shot; until: number }[] = [];
  for (const shot of exampleShots(trips, me, today).sort((a, b) => a.at - b.at)) {
    const last = stays.at(-1);
    if (last && same(last.place, shot)) last.until = shot.at;
    else stays.push({ place: shot, until: shot.at });
  }
  const text = JSON.stringify(
    stays.map(({ place, until }) => ({
      startTime: time(place.at),
      endTime: time(until),
      visit: { topCandidate: { placeLocation: `geo:${place.lat},${place.lon}` } },
    })),
  );
  return {
    size: text.length,
    async read(from, length) {
      if (pace) await new Promise((next) => setTimeout(next, pace));
      return text.slice(from, from + length);
    },
    close() {},
  };
}
