import { encode } from 'uqr';
import type { Art, Paint } from './shape';

/** Клітинка сітки в одиницях малюнка. */
const CELL = 10;
/** Стільки чистого полотна лишаємо довкола. */
const QUIET = 3;
/** Стандарт просить чотири клітинки: четверту дає сама картка, на якій лежить полотно. */
export const LINEN = '#FBF6EA';
const BLACK = { base: '#1D1B22', thread: '#4B4753' };
const RED = { base: '#A81F27', thread: '#D8524F' };

/** Серце на місці, яке код може втратити: похибку виправляють запасні клітинки. */
const HEART = `
.##.##.
#######
#######
.#####.
..###..
...#...`
  .trim()
  .split('\n');

/** Довгому коду тісно, тож запас у нього менший: інакше клітинки стали б задрібні для камери. */
const SHORT = 110;
/** Довший код дав би клітинки, менші за три точки екрана: камера такі вже не розбирає. */
export const QR_ROOM = 620;

const square = (x: number, y: number) => `M${x * CELL} ${y * CELL}h${CELL}v${CELL}h-${CELL}z`;
const stitch = (x: number, y: number) => {
  const [l, t] = [x * CELL + 2, y * CELL + 2];
  return `M${l} ${t}l6 6M${l + 6} ${t}l-6 6`;
};

/**
 * QR як вишивка: кожна клітинка це хрестик, кути й серце червоні, решта чорна.
 * Під хрестиком лежить суцільний квадратик тієї ж нитки, тому камера читає його, як звичайний код.
 */
export function qrArt(text: string): { art: Art[]; size: number } {
  const { data, size: n } = encode(text, { ecc: text.length <= SHORT ? 'Q' : 'M', border: 0, minVersion: 5 });
  const middle = Math.floor(n / 2);
  const [left, top] = [middle - 3, middle - 2];
  const inHeart = (x: number, y: number) => HEART[y - top]?.[x - left] === '#';
  const cleared = (x: number, y: number) => Math.abs(x - middle) <= 4 && y >= top - 1 && y <= top + HEART.length;
  /** Три великі кути, за якими камера знаходить код. */
  const eye = (x: number, y: number) => (x < 7 && (y < 7 || y >= n - 7)) || (x >= n - 7 && y < 7);

  const cells = { red: [] as [number, number][], black: [] as [number, number][] };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (cleared(x, y) ? inHeart(x, y) : data[y][x]) cells[eye(x, y) || cleared(x, y) ? 'red' : 'black'].push([x + QUIET, y + QUIET]);
    }
  const sew = (list: [number, number][], { base, thread }: typeof RED): Paint[] => [
    { d: list.map(([x, y]) => square(x, y)).join(''), fill: base },
    { d: list.map(([x, y]) => stitch(x, y)).join(''), stroke: thread, width: 1.7, opacity: 0.75 },
  ];
  const size = (n + QUIET * 2) * CELL;
  return { size, art: [{ d: `M0 0h${size}v${size}h-${size}z`, fill: LINEN }, ...sew(cells.black, BLACK), ...sew(cells.red, RED)] };
}
