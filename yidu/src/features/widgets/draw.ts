import { type Art, at } from '@/art/shape';
import type { Layer, Scene } from '@/widgets/place';

/** Верх рядка до базової лінії, у частках розміру. Літери-малюнки стоять просто на базовій лінії. */
const ASCENT = 0.9785;
const EDGE = 3;
const ANCHOR = { 0: 'start', 0.5: 'middle', 1: 'end' } as const;
const n = (value: number) => Math.round(value * 100) / 100;

/** Заокруглений прямокутник, такий самий м'який, як у системи. */
export function rounded(x: number, y: number, w: number, h: number, radius = 0): string {
  const r = Math.min(radius, w / 2, h / 2);
  if (r <= 0) return `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;
  const k = r * 0.45;
  return `M${n(x + r)} ${n(y)}H${n(x + w - r)}C${n(x + w - k)} ${n(y)} ${n(x + w)} ${n(y + k)} ${n(x + w)} ${n(y + r)}V${n(y + h - r)}C${n(x + w)} ${n(y + h - k)} ${n(x + w - k)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}C${n(x + k)} ${n(y + h)} ${n(x)} ${n(y + h - k)} ${n(x)} ${n(y + h - r)}V${n(y + r)}C${n(x)} ${n(y + k)} ${n(x + k)} ${n(y)} ${n(x + r)} ${n(y)}Z`;
}

/** Так час пише сама система: «5:07», «42:17», «1:42:17». */
export function ticks(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const [hours, minutes, seconds] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  const two = (v: number) => String(v).padStart(2, '0');
  return hours ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

/** Один шар віджета на полі w×h. `tint`: яким кольором система малює віджет без власних кольорів. */
function layer(l: Layer, w: number, h: number, now: number, tint: string): Art {
  const fill = l.fill === 'primary' ? tint : l.fill;
  const [x, y] = [l.ax * w + l.x, l.ay * h + l.y];
  const own = { fill, opacity: l.opacity };
  if (l.kind === 'patch') {
    const right = l.w === undefined ? w - (l.right ?? 0) : x + l.w;
    const bottom = l.h === undefined ? h - (l.bottom ?? 0) : y + l.h;
    if (!l.seam) return { d: rounded(x, y, right - x, bottom - y, l.radius), ...own };
    return {
      d: rounded(x + 0.6, y + 0.6, right - x - 1.2, bottom - y - 1.2, (l.radius ?? 0) - 0.6),
      stroke: fill,
      width: 1.2,
      dash: [4, 3.4],
      cap: 'butt',
      opacity: l.opacity,
    };
  }
  if (l.kind === 'bar')
    return { d: rounded(x, y, Math.max(0, Math.min(1, (now - l.from) / (l.to - l.from))) * (w - l.right - x), l.h), ...own };
  const drop = /^Yidu/.test(l.font) ? 1 : ASCENT;
  if (l.kind === 'sign')
    return { text: l.text, x: n(x), y: n(y + l.size * drop), size: n(l.size), font: l.font, anchor: ANCHOR[l.align], ...own };
  const time = ticks(now - l.from);
  return {
    text: l.last ? time.slice(-1) : time,
    x: n(l.align ? x + l.w : x),
    y: n(y + l.size * drop),
    size: n(l.size),
    font: l.font,
    anchor: ANCHOR[l.align],
    ...own,
  };
}

/** Віджет малюнком: ті самі шари, літери й кольори, що й у системи, лише пише їх не SwiftUI, а SVG. */
export function draw(
  scene: Scene,
  w: number,
  h: number,
  { now = 0, tint = '#FFFFFF', radius = 0 }: { now?: number; tint?: string; radius?: number } = {},
): Art[] {
  const { pad = 0, gap = 0, rows } = scene;
  const high = (h - pad * 2 - gap * (rows.length - 1)) / rows.length;
  const cells = rows.flatMap((row, r): Art[] => {
    const wide = (w - pad * 2 - gap * (row.length - 1)) / row.length;
    return row.flatMap((cell, i): Art[] => {
      const [x, y] = [pad + i * (wide + gap), pad + r * (high + gap)];
      const tall = cell.edge ? high - EDGE : high;
      return [
        ...(cell.edge ? [at(n(x), n(y + EDGE), [{ d: rounded(0, 0, wide, tall, cell.radius), fill: cell.edge }])] : []),
        at(
          n(x),
          n(y),
          cell.layers.map((l) => layer(l, wide, tall, now, tint)),
          cell.radius ? { clip: rounded(0, 0, wide, tall, cell.radius) } : {},
        ),
      ];
    });
  });
  const field = rounded(0, 0, w, h, radius);
  return [{ clip: field, kids: [...(scene.sky ? [{ d: field, fill: scene.sky }] : []), ...cells] }];
}
