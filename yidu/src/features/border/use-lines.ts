import { CROSSINGS, type Crossing, type Neighbour } from '@/data/crossings';
import type { Direction, Mode } from '@/domain/changes';
import { type Line, type Reading, readingFor, takes } from '@/domain/queues';
import { agoMinutes, clockTime, plural } from '@/lib/uk';
import { useNow } from '@/state/hooks';
import { useLive } from '@/state/live';
import { useStore } from '@/state/store';

/** Показання для одного пункту в поточну хвилину. */
export function useReading(): (c: Crossing, mode: Mode, direction: Direction) => Reading | null {
  const now = useNow(30_000);
  const reports = useStore((s) => s.reports);
  const sample = useStore((s) => s.settings.sample);
  const live = useLive((s) => s.readings);
  return (c, mode, direction) => readingFor(c, mode, direction, now, { reports, live, sample });
}

/** Пункти вибраної країни, де можна перетнути кордон вибраним способом. */
export function useLines(mode: Mode, direction: Direction, country: Neighbour | null): Line[] {
  const read = useReading();
  return CROSSINGS.filter((c) => (country === null || c.country === country) && takes(c, mode, direction)).map((crossing) => ({
    crossing,
    reading: read(crossing, mode, direction),
  }));
}

/** Звідки число: коротко, завжди поруч із ним. */
export function sourceLine(reading: Reading, now: number): string {
  const ago = agoMinutes((now - reading.at) / 60_000);
  switch (reading.source) {
    case 'mine':
      return `твій час, ${ago}`;
    case 'nakordoni':
      return `Nakordoni, ${ago}`;
    case 'granica':
      return `granica.gov.pl, на ${clockTime(reading.at)}`;
    case 'community': {
      const people = reading.people ?? 1;
      return `зі слів ${people} ${plural(people, 'людини', 'людей', 'людей')}, ${ago}`;
    }
    case 'sample':
      return 'приклад';
  }
}
