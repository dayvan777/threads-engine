import { STAMP, stampWidth } from '@/components/stamp-layout';
import { seeded } from '@/lib/seeded';

const RATIO = STAMP.height / STAMP.width;
/** На скільки сусідні штампи можуть зайти один на одного: лише рамкою, напис лишається чистим. */
export const LAP = 10;
/** Наскільки нерівно лягає відбиток. */
const SHAKE = 9;
/** Старіший штамп може стати вище за новіший щонайбільше на ряд: порядок на сторінці має читатись. */
const ROW = 140;

export type Spot = { id: string; x: number; y: number; width: number };

/**
 * Штампи лягають як у справжньому паспорті: кожен на найвище вільне місце, трохи нерівно.
 * Порядок зберігається, тож новіші завжди вгорі.
 */
export function stampPage(items: readonly { id: string; days: number }[], width: number): { spots: Spot[]; height: number } {
  // Два звичайні штампи мають стояти поруч: на вузькому екрані вбік їх не зсунути.
  const slack = Math.max(0, Math.min(SHAKE, (width + LAP) / 2 - stampWidth(7)));
  const spots: Spot[] = [];
  for (const { id, days } of items) {
    const w = Math.min(stampWidth(days), width);
    const random = seeded(id);
    const [dx, dy] = [random() * slack, random() * SHAKE];
    const last = spots.at(-1);
    const floor = Math.max(0, ...spots.map((s) => s.y - ROW));
    const shared = (s: Spot, x: number) => Math.min(s.x + s.width, x + w) - Math.max(s.x, x);
    const place = (x: number) => ({
      x,
      y: spots.reduce((y, s) => (shared(s, x) > LAP ? Math.max(y, s.y + s.width * RATIO - LAP) : y), floor),
      /** Наскільки місце під попереднім штампом: наступний стає праворуч від нього або з іншого боку. */
      under: last ? Math.max(0, shared(last, x) - LAP) : 0,
    });
    const best = [dx, ...spots.map((s) => s.x + s.width - LAP + Math.min(dx, 4)), width - w - dx]
      .filter((x) => x >= 0 && x + w <= width)
      .map(place)
      .sort((a, b) => (Math.abs(a.y - b.y) > SHAKE + 1 ? a.y - b.y : a.under - b.under || a.x - b.x))[0];
    spots.push({ id, x: best.x, y: best.y + dy, width: w });
  }
  // Ряд, коротший за сторінку, стоїть посередині.
  const left = Math.min(...spots.map((s) => s.x));
  const right = Math.max(...spots.map((s) => s.x + s.width));
  const shift = spots.length ? (width - right - left) / 2 : 0;
  return {
    spots: spots.map((s) => ({ ...s, x: s.x + shift })),
    height: Math.max(0, ...spots.map((s) => s.y + s.width * RATIO)),
  };
}
