import { type Day, daysInMonth, fromParts, weekday, yearMonth } from '@/lib/dates';

export type Range = { start: Day | null; end: Day | null };
export type Week = readonly (Day | null)[];

/** Тижні місяця з понеділка. `from` прибирає ті, що минули ще до тижня цього дня. */
export function monthWeeks(month: Day, from?: Day): Week[] {
  const { year, month: m } = yearMonth(month);
  const first = fromParts(year, m, 1);
  const cells: (Day | null)[] = [...Array(weekday(first)).fill(null), ...Array.from({ length: daysInMonth(year, m) }, (_, i) => first + i)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return from === undefined ? weeks : weeks.filter((week) => week.some((d) => d !== null && d >= from - weekday(from)));
}

/** Де закінчується смуга: на краю вибору, на краю рядка чи впритул до сусідньої. */
type Side = 'edge' | 'row' | 'flat';
export type Band = {
  from: number;
  to: number;
  /** Вибрані дні, вибрані дні понад ліміт або дні, до яких ще можна тягнути вибір. */
  kind: 'range' | 'over' | 'free';
  left: Side;
  right: Side;
};

/** Смуги вибору в одному тижні. `until`: останній день, коли ще можна бути; null: не можна навіть в'їхати. */
export function weekBands(week: Week, { start, end }: Range, until: Day | null | undefined): Band[] {
  if (start === null) return [];
  const last = end ?? until ?? start;
  const kind = (d: Day | null): Band['kind'] | null => {
    if (d === null || d < start || d > last) return null;
    if (end === null) return until == null ? null : 'free';
    return until !== undefined && (until === null || d > until) ? 'over' : 'range';
  };
  const bands: Band[] = [];
  week.forEach((d, i) => {
    const k = kind(d);
    if (k === null) return;
    const open = bands[bands.length - 1];
    if (open && open.to === i - 1 && open.kind === k) open.to = i;
    else {
      const joined = open?.to === i - 1;
      if (joined) open.right = 'flat';
      bands.push({ from: i, to: i, kind: k, left: d === start ? 'edge' : joined ? 'flat' : 'row', right: 'row' });
    }
    if (d === last) bands[bands.length - 1].right = 'edge';
  });
  return bands;
}

export type CalendarTrip = { id: string; start: Day; end: Day; name: string; code: string };
export type TripSpan = { from: number; to: number; first: boolean; last: boolean; trip: CalendarTrip };

/** Поїздки в одному тижні. Коли вони перетинаються, день лишається за тією, що почалась раніше. */
export function weekTrips(week: Week, trips: readonly CalendarTrip[]): TripSpan[] {
  const spans: TripSpan[] = [];
  week.forEach((d, i) => {
    const trip = d === null ? undefined : trips.find((t) => d >= t.start && d <= t.end);
    if (!trip || d === null) return;
    const open = spans[spans.length - 1];
    if (open && open.to === i - 1 && open.trip === trip) open.to = i;
    else spans.push({ from: i, to: i, first: d === trip.start, last: false, trip });
    spans[spans.length - 1].last = d === trip.end;
  });
  return spans;
}
