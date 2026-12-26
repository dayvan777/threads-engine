import { LIMIT, type Stay, WINDOW } from '@/domain/schengen';
import type { Day } from '@/lib/dates';

/** Вікно правила ліворуч від вказівника і найдовше можливе перебування праворуч. */
export const SPAN = WINDOW + LIMIT;
/** Висота риски порожнього дня і позначки останнього дозволеного. */
const LOW = 10;
export const MARK = 28;

type Input = {
  stays: readonly Stay[];
  day: Day;
  now: Day;
  until: Day | null;
  opensOn: Day | null;
  width: number;
  height: number;
};

export type Strip = {
  /** Шляхи для SVG: одна риска один день. */
  empty: string;
  past: string;
  planned: string;
  /** Дні, які ще можна бути, починаючи з вибраного. */
  free: string;
  pointer: number;
  /** Останній дозволений день або день, коли в'їзд відкриється. */
  mark: { x: number; day: Day } | null;
};

/** Одна шкала на все правило: ліворуч прожите, праворуч дозволене, посередині вибраний день. */
export function stripLayout({ stays, day, now, until, opensOn, width, height }: Input): Strip {
  const step = width / SPAN;
  const bar = Math.max(1, step * 0.62);
  const first = day - WINDOW + 1;
  const paths = { empty: '', past: '', planned: '', free: '' };
  for (let i = 0; i < SPAN; i++) {
    const d = first + i;
    const used = stays.some((s) => d >= s.start && d <= s.end);
    const kind = used ? (d > now ? 'planned' : 'past') : until !== null && d > day && d <= until ? 'free' : 'empty';
    const x = (i * step + (step - bar) / 2).toFixed(2);
    paths[kind] += `M${x} ${used ? 0 : height - LOW}h${bar.toFixed(2)}V${height}h-${bar.toFixed(2)}z`;
  }
  const pointer = (WINDOW - 0.5) * step;
  const target = until ?? opensOn;
  return { ...paths, pointer, mark: target === null || target > day + LIMIT ? null : { x: pointer + (target - day) * step, day: target } };
}

/** Табличка стоїть над вказівником, поки не впирається у стрілки по краях. */
export const pillLeft = ({ pointer, pill, width, edge }: { pointer: number; pill: number; width: number; edge: number }): number =>
  Math.max(edge, Math.min(pointer - pill / 2, width - edge - pill));
