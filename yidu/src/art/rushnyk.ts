import type { CountryCode } from '@/data/countries';
import type { Style } from '@/data/embroidery';
import { type Motif, MOTIFS } from '@/data/motifs';
import { seeded } from '@/lib/seeded';
import type { Art, Paint } from './shape';

type Rows = readonly string[];
/** Товщина нитки відносно клітинки. */
const STITCH = 0.42;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Хрестики одного кольору одним контуром: сотні стібків малюються за один прохід. */
export function crossPath(rows: Rows, mark: string, cell: number, x0 = 0, y0 = 0): string {
  const pad = cell * 0.16;
  let d = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== mark) continue;
      const [l, t] = [x0 + x * cell + pad, y0 + y * cell + pad];
      const [r, b] = [x0 + (x + 1) * cell - pad, y0 + (y + 1) * cell - pad];
      d += `M${r1(l)} ${r1(t)}L${r1(r)} ${r1(b)}M${r1(r)} ${r1(t)}L${r1(l)} ${r1(b)}`;
    }
  });
  return d;
}

/** Повторює мотив на всю ширину тканини, `gap` порожніх клітинок між повторами. */
export function tile(rows: Rows, cells: number, gap: number): string[] {
  const w = rows[0].length;
  const n = Math.max(1, Math.floor((cells + gap) / (w + gap)));
  const left = Math.max(0, Math.floor((cells - (n * (w + gap) - gap)) / 2));
  return rows.map((row) => ('.'.repeat(left) + Array.from({ length: n }, () => row).join('.'.repeat(gap))).padEnd(cells, '.'));
}

/** Лише обрис: клітинки, які мають порожнього сусіда. */
const outline = (rows: Rows): string[] =>
  rows.map((row, y) =>
    [...row]
      .map((c, x) => (c === '#' && [rows[y - 1]?.[x], rows[y + 1]?.[x], row[x - 1], row[x + 1]].every((n) => n === '#') ? '.' : c))
      .join(''),
  );

/** До трьох днів вузька смужка, далі повний візерунок. */
const SHORT = 3;

/**
 * Візерунок залежить від поїздки і від тієї, що під нею: сусідні смуги завжди різні.
 * Рахуємо від найстарішої, тому нова смуга зверху не перешиває решту.
 */
function motifsFor(trips: readonly RushnykTrip[], style: Style): Motif[] {
  let below: Motif | null = null;
  return [...trips]
    .reverse()
    .map((t) => {
      const list = t.days <= SHORT ? style.thin : style.tall;
      const i = Math.floor(seeded(t.id)() * list.length);
      below = list[i] === below ? list[(i + 1) % list.length] : list[i];
      return below;
    })
    .reverse();
}

/** Нитки смуги: хрестик, тінь під білою ниткою, світлий візерунок по темному. */
export function sew(rows: Rows, style: Style, i: number, cell: number, x: number, y: number): Art[] {
  const width = r1(cell * STITCH);
  const main = style.main[i % style.main.length];
  const second = style.second[i % style.second.length];
  const line = (mark: string, stroke: string, dx = 0, dy = 0, source = rows): Paint[] => {
    const d = crossPath(source, mark, cell, x + dx, y + dy);
    return d ? [{ d, stroke, width }] : [];
  };
  if (style.stitching === 'relief') {
    const shade = 'rgba(120,96,52,0.55)';
    return [...line('#', shade, 0.7, 0.9), ...line('o', shade, 0.5, 0.7), ...line('#', main), ...line('o', second)];
  }
  if (style.stitching === 'ground') return [...line('#', style.cloth), ...line('o', second)];
  if (style.stitching === 'outline') return [...line('#', main, 0, 0, outline(rows)), ...line('o', second)];
  return [...line('#', main), ...line('o', second)];
}

/** Смужка днів: по сім хрестиків, як тижні в календарі. */
export function dayRows(days: number, cells: number): string[] {
  if (cells < 1) return [];
  const line = Array.from({ length: days }, (_, i) => (i > 0 && i % 7 === 0 ? '.#' : '#')).join('');
  const rows: string[] = [];
  for (let at = 0; at < line.length; at += cells) rows.push(line.slice(at, at + cells).padEnd(cells, '.'));
  return rows;
}

export type RushnykTrip = { id: string; code: CountryCode; days: number; label: string };
export type Band = {
  id: string;
  label: string;
  motif: Motif;
  y: number;
  height: number;
  art: Art[];
  daysPath: string;
  daysColor: string;
  textY: number;
};

type Size = { width: number; cell: number; /** Місце для підпису під візерунком. */ label?: number; margin?: number };

/**
 * Рушник дороги. Кожна поїздка це смуга: що довша поїздка, то ширша смуга, кожен день у ній один хрестик.
 * Нову смугу вишивають зверху, старі опускаються до краю.
 */
export function rushnyk(
  trips: readonly RushnykTrip[],
  style: Style,
  { width, cell, label = 22, margin = 14 }: Size,
): { bands: Band[]; height: number } {
  const cells = Math.floor((width - margin * 2) / cell);
  // Екран ще не виміряно або його сховали: шити ні на чому.
  if (!(cells >= 1)) return { bands: [], height: 0 };
  const x = (width - cells * cell) / 2;
  let y = margin;
  const motifs = motifsFor(trips, style);
  const bands = trips.map((t, i): Band => {
    const rows = tile(MOTIFS[motifs[i]], cells, 1);
    const seam = [Array.from({ length: cells }, (_, c) => (c % 2 ? '.' : '#')).join('')];
    const border = style.main[i % style.main.length];
    const top = y;
    const patternY = top + cell * 2;
    const patternH = rows.length * cell;
    const ground = style.stitching === 'ground';
    const [from, to] = [patternY - cell, patternY + patternH + cell];
    const edges: Paint = {
      d: crossPath(seam, '#', cell, x, top) + crossPath(seam, '#', cell, x, patternY + patternH + cell),
      stroke: border,
      width: r1(cell * STITCH),
    };
    const art: Art[] = [
      ...(ground ? [{ d: `M0 ${r1(from)}H${width}V${r1(to)}H0Z`, fill: border }] : [edges]),
      ...sew(rows, style, i, cell, x, patternY),
    ];
    const textY = patternY + patternH + cell * 2 + label;
    const days = dayRows(t.days, cells);
    const daysY = textY + cell;
    const height = daysY + days.length * cell + cell * 3 - top;
    y = top + height;
    return {
      id: t.id,
      label: t.label,
      motif: motifs[i],
      y: top,
      height,
      art,
      daysPath: crossPath(days, '#', cell, x, daysY),
      daysColor: style.stitching === 'relief' ? '#FFFFFF' : style.second[i % style.second.length],
      textY: textY - 5,
    };
  });
  return { bands, height: y + margin };
}

/** Край рушника: зубці й торочка. */
export function hem(style: Style, width: number, cell: number): { art: Art[]; height: number } {
  const cells = Math.floor(width / cell);
  const x = (width - cells * cell) / 2;
  const rows = tile(MOTIFS.teeth, cells, 0);
  const h = rows.length * cell;
  const threads = Array.from({ length: Math.floor(width / (cell * 1.5)) }, (_, i) => `M${r1((i + 0.5) * cell * 1.5)} 0v${cell * 5}`).join(
    '',
  );
  const edge = h + cell * 2;
  return {
    art: [
      { d: `M0 0H${width}V${r1(edge)}H0Z`, fill: style.cloth },
      ...sew(rows, style.stitching === 'ground' ? { ...style, stitching: 'cross' } : style, 0, cell, x, 0),
      { kids: [{ d: threads, stroke: style.cloth, width: cell * 0.8 }], y: edge - 1 },
    ],
    height: h + cell * 7,
  };
}
