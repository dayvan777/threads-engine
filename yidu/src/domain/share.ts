import type { CardData, CardShape, ClothCard } from '@/art/cards';
import { country, SCHENGEN } from '@/data/countries';
import { crossing } from '@/data/crossings';
import type { Day } from '@/lib/dates';
import { clockTime, dateRange, days, plural } from '@/lib/uk';
import type { Direction, Mode, QueueReport, QueueSession } from './changes';
import { passportOf, type Sewn } from './passport';
import { levelOf } from './queues';
import { sayAnswer } from './say';
import { overview, type Traveler, type Trip } from './travel';

export type CardId = CardData['kind'];
export type Shareable = { id: CardId; label: string; data: CardData; shapes: readonly CardShape[] };

const BOTH: readonly CardShape[] = ['story', 'square'];
const HOUR = 3_600_000;
/** Скільки часу замір черги ще цікавий чатові автобуса. */
const FRESH = 2 * HOUR;

type Ask = {
  trips: readonly Trip[];
  me: Traveler;
  today: Day;
  now: number;
  queue: QueueSession | null;
  reports: readonly QueueReport[];
  /** Поїздка, з якої відкрили «Поділитись». */
  tripId?: string;
};

const tripsWord = (n: number) => `${n} ${plural(n, 'поїздка', 'поїздки', 'поїздок')}`;
const placesWord = (n: number) => `${n} ${plural(n, 'країна', 'країни', 'країн')}`;

/** Одна смуга рушника для картинки. */
export const clothRow = ({ trip, start, end, days: n, open }: Sewn): ClothCard['rows'][number] => ({
  id: trip.id,
  code: trip.country,
  days: n,
  label: `${country(trip.country).name}, ${days(n)}`,
  dates: open ? `з ${dateRange(start, start)}` : dateRange(start, end),
});

function queueCard(now: number, queue: QueueSession | null, reports: readonly QueueReport[]): CardData | null {
  const say = (
    at: { crossingId: string; mode: Mode; direction: Direction },
    minutes: number,
    more: { when: string; done: boolean },
  ): CardData => {
    const c = crossing(at.crossingId)!;
    const [from, to] = at.direction === 'out' ? [c.ua, c.foreign] : [c.foreign, c.ua];
    return { kind: 'queue', from, to, mode: at.mode, minutes, state: levelOf(minutes), ...more };
  };
  if (queue)
    return crossing(queue.crossingId)
      ? say(queue, Math.floor((now - queue.startedAt) / 60_000), { when: `станом на ${clockTime(now)}`, done: false })
      : null;
  const last = reports.reduce<QueueReport | null>((a, b) => (a && a.at >= b.at ? a : b), null);
  return last && now - last.at <= FRESH && last.at <= now && crossing(last.crossingId)
    ? say(last, last.minutes, { when: `о ${clockTime(last.at)}`, done: true })
    : null;
}

/** Усе, чим зараз є сенс поділитись. Перша картка найдоречніша саме в цю мить. */
export function cardsOf({ trips, me, today, now, queue, reports, tripId }: Ask): Shareable[] {
  const view = passportOf(trips, me, today);
  const o = overview(trips, me, today, today);
  const all = [...view.sewn, ...view.chalk];
  const trip = all.find((t) => t.trip.id === tripId) ?? view.sewn.find((t) => t.open) ?? view.chalk.at(-1);
  const wait = queueCard(now, queue, reports);
  const { headline, number, line } = sayAnswer(o, today, today);

  const cards: (Shareable | null)[] = [
    wait && { id: 'queue', label: 'Черга', data: wait, shapes: BOTH },
    trip
      ? {
          id: 'trip',
          label: 'Поїздка',
          data: {
            kind: 'trip',
            code: trip.trip.country,
            arrived: trip.start <= today,
            dates: dateRange(trip.start, trip.end),
            days: days(trip.days),
          },
          shapes: BOTH,
        }
      : null,
    // Перебором ліміту чи закритим в'їздом не хваляться.
    o.over > 0 || o.until === null
      ? null
      : { id: 'days', label: 'Мої дні', data: { kind: 'days', state: o.state, headline, number, line }, shapes: [...BOTH, 'sticker'] },
    view.sewn.length > 0
      ? {
          id: 'cloth',
          label: 'Рушник',
          data: {
            kind: 'cloth',
            rows: view.sewn.map(clothRow),
            title: 'Мій рушник поїздок',
            line: `${tripsWord(view.sewn.length)}, ${placesWord(view.places.length)}, ${days(view.days)}`,
          },
          shapes: BOTH,
        }
      : null,
    view.places.length > 0
      ? {
          id: 'map',
          label: 'Мапа',
          data: {
            kind: 'map',
            places: view.places.map((p) => p.code),
            line: `${placesWord(view.places.length)} ${view.places.every((p) => SCHENGEN.some((c) => c.code === p.code)) ? `з ${SCHENGEN.length}` : ''}`.trim(),
          },
          shapes: BOTH,
        }
      : null,
    { id: 'wall', label: 'Шпалери', data: { kind: 'wall' }, shapes: ['wall'] },
  ];
  return cards.filter((c) => c !== null);
}
