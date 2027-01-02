import type { Day } from '@/lib/dates';
import { toISO } from '@/lib/dates';
import { daysWord } from '@/lib/uk';
import { figureWidth } from '@/theme/figure';

/** Розмір полотна штампа. */
export const STAMP = { width: 200, height: 132 };

export type Shape = 'rect' | 'oval' | 'octagon' | 'ticket';
export const SHAPES: readonly Shape[] = ['rect', 'oval', 'octagon', 'ticket'];

// Ширина знаків DINish Bold у частках розміру шрифту: великі літери назв, дати і слово «днів».
const EM: Record<string, number> = {
  А: 0.605,
  Б: 0.593,
  В: 0.598,
  Г: 0.503,
  Ґ: 0.526,
  Д: 0.687,
  Е: 0.531,
  Є: 0.598,
  Ж: 0.978,
  З: 0.615,
  И: 0.634,
  І: 0.248,
  Ї: 0.248,
  Й: 0.634,
  К: 0.609,
  Л: 0.604,
  М: 0.753,
  Н: 0.608,
  О: 0.6,
  П: 0.601,
  Р: 0.566,
  С: 0.598,
  Т: 0.495,
  У: 0.541,
  Ф: 0.709,
  Х: 0.593,
  Ц: 0.612,
  Ч: 0.613,
  Ш: 0.811,
  Щ: 0.871,
  Ь: 0.593,
  Ю: 0.814,
  Я: 0.6,
  д: 0.592,
  е: 0.517,
  н: 0.518,
  ь: 0.489,
  і: 0.24,
  в: 0.518,
  з: 0.51,
  0: 0.512,
  1: 0.348,
  2: 0.492,
  3: 0.504,
  4: 0.521,
  5: 0.496,
  6: 0.516,
  7: 0.456,
  8: 0.524,
  9: 0.516,
  '.': 0.215,
  '–': 0.417,
  ' ': 0.217,
};

export const textWidth = (text: string, size: number, track: number) =>
  [...text].reduce((sum, ch) => sum + (EM[ch] ?? 0.65), 0) * size + track * (text.length - 1);

/** Що довша поїздка, то більший відбиток. */
export const stampWidth = (days: number) => (days <= 3 ? 152 : days <= 9 ? 166 : 206);

const GAP = 7;
/** Скільки місця у формі на висоті назви країни і на висоті дат. */
const ROOM: Record<Shape, { name: number; dates: number }> = {
  rect: { name: 168, dates: 168 },
  ticket: { name: 168, dates: 168 },
  octagon: { name: 156, dates: 164 },
  oval: { name: 116, dates: 116 },
};

/** Рядок, який займає не більше ніж `room`. */
const line = (text: string, max: number, room: number, track: number) => ({
  text,
  track,
  size: Math.min(max, (room - track * (text.length - 1)) / textWidth(text, 1, 0)),
});

/** Де що стоїть на штампі: країна, велике число днів, іконка транспорту і дати. */
export function stampLayout(country: string, count: number, shape: Shape, dates: string) {
  const text = country.toLocaleUpperCase('uk');
  const name = (s: Shape) => line(text, 21, ROOM[s].name, 1);
  // Вгорі овал і восьмикутник вузькі: довга назва стала б дрібною, тож їй прямокутник.
  const own: Shape = name(shape).size < 15 ? 'rect' : shape;
  const digits = String(count);
  const size = digits.length > 2 ? 41 : 56;
  const half = figureWidth(digits, size) / 2;
  return {
    shape: own,
    name: { ...name(own), y: 38 },
    number: { text: digits, size, y: 87 },
    /** Лівий край іконки транспорту. */
    icon: STAMP.width / 2 - half - GAP - 16,
    unit: { text: daysWord(count), x: STAMP.width / 2 + half + GAP, size: 14.5 },
    dates: { ...line(dates, 16, ROOM[own].dates, 0.4), y: 110 },
  };
}

const short = (day: Day, year = true) => {
  const [y, m, d] = toISO(day).split('-');
  return year ? `${d}.${m}.${y.slice(2)}` : `${d}.${m}`;
};

/** «01.08–23.08.26». null: людина ще там. */
export function stampDates(start: Day, end: Day | null): string {
  if (end === null) return `з ${short(start)}`;
  if (end === start) return short(start);
  return `${short(start, toISO(start).slice(0, 4) !== toISO(end).slice(0, 4))}–${short(end)}`;
}
