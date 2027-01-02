import { glue } from '@/lib/uk';
import metrics from '@/theme/metrics.json';
import type { Words } from './shape';

export type FontName = keyof typeof metrics;
/** Знак, якого немає в таблиці, вважаємо середнім. */
const USUAL = 0.55;

/** Ширина рядка в точках: таблицю готує scripts/build-metrics.py просто зі шрифтів. */
export function wordWidth(text: string, font: FontName, size: number, spacing = 0): number {
  const table = metrics[font] as Record<string, number>;
  const signs = [...text];
  return signs.reduce((sum, ch) => sum + (table[ch === '\u00a0' ? ' ' : ch] ?? USUAL), 0) * size + spacing * signs.length;
}

/** Ділить текст на рядки, не ширші за `max`. Прийменники не відриваються від слова. */
export function lines(text: string, font: FontName, size: number, max: number, spacing = 0): string[] {
  const out: string[] = [];
  let row = '';
  for (const word of glue(text).split(' ')) {
    const next = row ? `${row} ${word}` : word;
    if (row && wordWidth(next, font, size, spacing) > max) {
      out.push(row);
      row = word;
    } else row = next;
  }
  if (row) out.push(row);
  return out.map((r) => r.replace(/\u00a0/g, ' ').replace(/\u2060/g, ''));
}

/** Найбільший розмір, за якого рядок вміщається. */
export const fitSize = (text: string, font: FontName, max: number, width: number): number =>
  Math.min(max, Math.floor(width / wordWidth(text, font, 1)));

type Block = Omit<Words, 'text' | 'font'> & {
  font: FontName;
  /** Ширина, ширше за яку переносимо. */ max: number;
  /** Крок рядків у частках розміру. */ leading?: number;
};

/** Абзац: перший рядок стоїть на `y`. Повертає рядки і де закінчився останній. */
export function block(text: string, { max, leading = 1.2, ...at }: Block): { art: Words[]; bottom: number; count: number } {
  const rows = lines(text, at.font, at.size, max, at.spacing);
  const step = at.size * leading;
  return {
    art: rows.map((row, i) => ({ ...at, text: row, y: at.y + i * step })),
    bottom: at.y + (rows.length - 1) * step,
    count: rows.length,
  };
}
