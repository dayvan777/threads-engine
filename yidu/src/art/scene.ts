import type { SceneColors } from '@/theme/tokens';
import { type Art, at, felt } from './shape';
import { circle } from './stork';
import { THREAD as C } from './thread';

/** Через скільки точок пейзаж повторюється. */
export const TILE = 480;
/** Висота пейзажу над дорогою: пагорби, дерева, лелека. */
export const LAND = 176;

type Wave = readonly [times: number, height: number, shift: number];

const n = (v: number) => Math.round(v * 10) / 10;

/** Лінія пагорбів: сума хвиль, які вкладаються в плитку ціле число разів, тож стику не видно. */
export function ridge({ base, waves, width, depth = 260 }: { base: number; waves: readonly Wave[]; width: number; depth?: number }) {
  const y = (x: number) =>
    waves.reduce((sum, [times, height, shift]) => sum - height * Math.cos((2 * Math.PI * times * x) / TILE + shift), base);
  const step = 30;
  const from = -step;
  const to = width + step;
  let d = `M${from} ${n(y(from))}`;
  // Дотичні беремо із сусідніх точок: крива гладка, а точок мало.
  for (let x = from; x < to; x += step) {
    const slope = (p: number) => (y(p + 1) - y(p - 1)) / 2;
    d += `C${n(x + step / 3)} ${n(y(x) + (slope(x) * step) / 3)} ${n(x + (step * 2) / 3)} ${n(y(x + step) - (slope(x + step) * step) / 3)} ${n(x + step)} ${n(y(x + step))}`;
  }
  const end = from + Math.ceil((to - from) / step) * step;
  return { d: `${d}L${end} ${base + depth}L${from} ${base + depth}Z`, at: y };
}

const poplar = (x: number, y: number, h: number, c: SceneColors): Art =>
  at(
    x,
    y,
    felt(
      `M0 0C-8 0 -10 ${n(-h * 0.35)} -7 ${n(-h * 0.6)}C-5 ${n(-h * 0.85)} -3 ${-h} 0 ${-h}C3 ${-h} 5 ${n(-h * 0.85)} 7 ${n(-h * 0.6)}C10 ${n(-h * 0.35)} 8 0 0 0Z`,
      { fill: c.tree, edge: c.treeEdge, thick: 2 },
    ),
  );

/** Стовп із гніздом: перше, що видно з вікна автобуса під селом. */
const nest = (x: number, y: number, c: SceneColors): Art =>
  at(x, y, [
    { d: 'M0 4L0 -66M-13 -52L13 -52', stroke: c.roadEdge, width: 3.4 },
    ...felt('M-17 -66C-17 -59 -10 -56 0 -56C10 -56 17 -59 17 -66L20 -72L-20 -72Z', {
      fill: c.nearEdge,
      edge: c.roadEdge,
      seam: c.nearSeam,
      inset: 2.6,
      width: 1.2,
      thick: 2,
      dash: [3.4, 3],
    }),
  ]);

/** Мозаїчна зупинка. */
const busStop = (x: number, y: number, c: SceneColors): Art => {
  const tiles: Art[] = [];
  const colors = [c.sun, C.red, c.far, c.mid];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 6; i++) tiles.push({ d: `M${7 + i * 6} ${-26 + row * 6}h5.2v5.2h-5.2z`, fill: colors[(i * 3 + row * 2) % 4] });
  return at(x, y, [
    ...felt('M0 2L0 -32L50 -32L50 2L43 2L43 -13L7 -13L7 2Z', { fill: c.wall, edge: c.cloudEdge, thick: 2 }),
    ...tiles,
    ...felt('M-6 -31L56 -37L56 -31L-6 -25Z', { fill: C.red, edge: C.redEdge, thick: 2 }),
  ]);
};

/** Соняшник: ґудзик на стеблі. */
const sunflower = (x: number, y: number, h: number, c: SceneColors): Art =>
  at(x, y, [
    { d: `M0 4L0 ${-h}`, stroke: c.midEdge, width: 2.6 },
    { d: circle(0, -h + 1.6, 6.4), fill: c.nearEdge },
    { d: circle(0, -h, 6.4), fill: c.sun },
    { d: circle(0, -h, 2.6), fill: c.nearSeam },
  ]);

const furrows = (width: number, ground: (x: number) => number, c: SceneColors): Art[] =>
  Array.from({ length: Math.ceil(width / 40) + 6 }, (_, i) => {
    const x = i * 40 - 60;
    const top = ground(x) + 9;
    return {
      d: `M${x} ${n(top)}C${x - 6} ${n(top + 26)} ${x - 22} ${n(top + 54)} ${x - 44} ${n(top + 88)}`,
      stroke: c.nearSeam,
      width: 1.8,
      dash: [6, 6],
      opacity: 0.55,
    };
  });

export type Layer = { kids: readonly Art[]; width: number; ground: (x: number) => number };

/** Три смуги землі, далека, середня і ближня: кожна їде зі своєю швидкістю. */
export function hills(c: SceneColors, width: number): { far: Layer; mid: Layer; near: Layer } {
  const total = Math.ceil(width / TILE + 1) * TILE;
  const tiles = Array.from({ length: total / TILE }, (_, i) => i * TILE);
  const far = ridge({
    base: 66,
    waves: [
      [1, 13, 0.6],
      [2, 8, 2.1],
    ],
    width: total,
  });
  const mid = ridge({
    base: 104,
    waves: [
      [1, 12, 2.6],
      [2, 9, 0.4],
    ],
    width: total,
  });
  const near = ridge({
    base: 140,
    waves: [
      [1, 11, 4.2],
      [2, 5, 1.2],
    ],
    width: total,
  });
  const on = (r: { at: (x: number) => number }, x: number, thing: (x: number, y: number) => Art) => thing(x, r.at(x) + 1);
  return {
    far: {
      width: total,
      ground: far.at,
      kids: [
        ...tiles.flatMap((t) =>
          [
            [26, 24],
            [38, 33],
            [50, 28],
            [62, 21],
            [212, 22],
            [222, 28],
            [448, 26],
          ].map(([x, h]) => on(far, t + x, (px, py) => poplar(px, py + 3, h, c))),
        ),
        ...felt(far.d, { fill: c.far, edge: c.farEdge, seam: c.farSeam, inset: 6, thick: 0, seamOpacity: 0.7 }),
      ],
    },
    mid: {
      width: total,
      ground: mid.at,
      kids: [
        ...tiles.map((t) => on(mid, t + 112, (px, py) => nest(px, py, c))),
        ...felt(mid.d, { fill: c.mid, edge: c.midEdge, seam: c.midSeam, inset: 6, thick: 0, seamOpacity: 0.85 }),
        ...tiles.flatMap((t) => [on(mid, t + 342, (px, py) => at(px, py + 4, [busStop(0, 0, c)]))]),
      ],
    },
    near: {
      width: total,
      ground: near.at,
      kids: [
        ...tiles.flatMap((t) =>
          [14, 34, 52, 250, 268, 290].map((x, i) => on(near, t + x, (px, py) => sunflower(px, py, 13 + ((i * 7) % 9), c))),
        ),
        ...felt(near.d, {
          fill: c.near,
          edge: c.nearEdge,
          seam: c.nearSeam,
          inset: 6,
          thick: 0,
          print: furrows(total, near.at, c),
          seamOpacity: 0.8,
        }),
      ],
    },
  };
}

/** Чотири дірки, перехрещена нитка і обідок: сонце, головна кнопка, пункт на лінії кордону. */
export function sewButton(
  r: number,
  {
    face,
    edge,
    hole = edge,
    thread = C.white,
    thick = r * 0.14,
  }: { face: string; edge: string; hole?: string; thread?: string; thick?: number },
): Art[] {
  const g = r * 0.25;
  const spots = [
    [-g, -g],
    [g, -g],
    [g, g],
    [-g, g],
  ] as const;
  return [
    { d: circle(0, thick, r), fill: edge },
    { d: circle(0, 0, r), fill: face },
    { d: circle(0, 0, r * 0.74), stroke: edge, width: r * 0.09, opacity: 0.6 },
    ...spots.map(([x, y]) => ({ d: circle(x, y, r * 0.11), fill: hole })),
    { d: `M${-g} ${-g}L${g} ${g}`, stroke: thread, width: r * 0.12, opacity: 0.75 },
    { d: `M${g} ${-g}L${-g} ${g}`, stroke: thread, width: r * 0.12 },
  ];
}

export const cloudArt = (c: SceneColors): Art[] =>
  felt('M24 56C8 56 0 46 0 35C0 24 9 16 21 17C25 5 39 0 52 5C60 -5 80 -5 88 9C103 6 116 16 115 30C126 33 127 56 109 56Z', {
    fill: c.cloud,
    edge: c.cloudEdge,
    seam: c.cloudEdge,
    inset: 6,
  });

/** Де стоїть сонце: 1 високо, 0 за обрієм. За тиждень до кінця воно вже наполовину сіло. */
export const sunRise = (days: number): number => {
  const share = Math.min(1, Math.max(0, days / 90));
  return share ** 0.3;
};
