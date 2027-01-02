import { type Art, at, felt, type Group } from './shape';
import { THREAD as C } from './thread';

/** Очі й дзьоб: єдине, чим лелека показує настрій. */
export type Mood = 'ok' | 'happy' | 'worry' | 'sleep' | 'talk' | 'wow';

/** Поле малюнка: лелека стоїть на y = STORK.ground, дзьобом праворуч. Поля навколо для крила, що злітає. */
export const STORK = { x: -40, y: -40, width: 380, height: 400, ground: 340 } as const;

/** Осі, навколо яких рухаються частини. */
export const PIVOT = {
  legBack: [142, 220],
  legFront: [112, 220],
  wing: [128, 158],
  head: [166, 116],
  eye: [193, 71],
  beak: [208, 80],
} as const;

const leg = (bend: number): Art[] => {
  const d = `M0 0L${bend} 56L0 112L17 112`;
  return [at(0, 3, [{ d, stroke: C.redEdge, width: 9 }]), { d, stroke: C.red, width: 9 }, { d: circle(bend, 56, 7), fill: C.red }];
};

export function circle(x: number, y: number, r: number): string {
  const k = r * 0.5523;
  return `M${x} ${y - r}C${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y}C${x + r} ${y + k} ${x + k} ${y + r} ${x} ${y + r}C${x - k} ${y + r} ${x - r} ${y + k} ${x - r} ${y}C${x - r} ${y - k} ${x - k} ${y - r} ${x} ${y - r}Z`;
}

const white = { fill: C.white, edge: C.whiteEdge, seam: C.whiteSeam, inset: 6 };
const BODY =
  'M46 152C46 146 50 142 56 142L144 142C150 142 154 138 154 132L154 90L206 90L206 150C206 200 174 232 126 232C78 232 46 198 46 152Z';
const WING = 'M22 156C22 150 26 146 32 146L126 146C132 146 136 150 136 156C136 190 110 212 78 212C46 212 22 188 22 156Z';
const TIP = 'M22 156C22 150 26 146 32 146L72 146L72 212C42 210 22 186 22 156Z';
const UPPER = 'M204 54C238 60 272 74 296 86C301 89 299 94 294 93L204 86Z';
const LOWER = 'M204 78L294 88C298 89 298 94 294 94L204 96Z';

const eyes: Record<Mood, Art[]> = {
  ok: [
    { d: circle(191, 72, 8), fill: C.navy },
    { d: circle(194, 69, 2.7), fill: C.white },
  ],
  talk: [
    { d: circle(191, 72, 8), fill: C.navy },
    { d: circle(194, 69, 2.7), fill: C.white },
  ],
  wow: [
    { d: circle(191, 71, 10), fill: C.navy },
    { d: circle(195, 67, 3.4), fill: C.white },
  ],
  happy: [{ d: 'M181 76C185 66 197 66 201 76', stroke: C.navy, width: 5 }],
  sleep: [{ d: 'M181 72C185 79 197 79 201 72', stroke: C.navy, width: 4.6 }],
  worry: [
    { d: circle(191, 74, 7.5), fill: C.navy },
    { d: circle(193.5, 71, 2.5), fill: C.white },
    { d: 'M180 59L197 62', stroke: C.navy, width: 4.4 },
  ],
};

/** Частини лелеки окремо, щоб кожна рухалась навколо своєї осі. */
export const storkParts = {
  legBack: at(142, 220, leg(-6)),
  legFront: at(112, 220, leg(-2)),
  body: { kids: felt(BODY, white) } satisfies Group,
  beakLower: { kids: felt(LOWER, { fill: C.redDeep, edge: C.redEdge, thick: 3 }) } satisfies Group,
  beakUpper: { kids: felt(UPPER, { fill: C.red, edge: C.redEdge, thick: 2 }) } satisfies Group,
  skull: {
    kids: [...felt(circle(178, 76, 40), { ...white, thick: 0 }), { d: circle(176, 93, 7), fill: C.cheek, opacity: 0.75 }],
  } satisfies Group,
  wing: {
    kids: [...felt(WING, { ...white, fill: C.wing }), ...felt(TIP, { fill: C.navy, edge: C.navyEdge, seam: C.navySeam, inset: 6 })],
  } satisfies Group,
};

export const storkEye = (mood: Mood): Group => ({ kids: eyes[mood] });

export type Pose = {
  mood?: Mood;
  legs?: readonly [number, number];
  head?: number;
  wing?: number;
  /** Наскільки розкрито дзьоб, у градусах. */
  open?: number;
  /** Річ у дзьобі, під крилом або поруч. */
  held?: readonly Art[];
  behind?: readonly Art[];
};

const turn = (pivot: readonly [number, number], rotate: number, kids: readonly Art[]): Group =>
  at(pivot[0], pivot[1], [at(-pivot[0], -pivot[1], kids)], { rotate });

/** Нерухомий лелека одним малюнком: наліпки, картки, іконка, порожні екрани. */
export function storkArt({
  mood = 'ok',
  legs = [0, 0],
  head = 0,
  wing = 0,
  open = mood === 'talk' ? 10 : 0,
  held = [],
  behind = [],
}: Pose = {}): Art[] {
  const p = storkParts;
  return [
    ...behind,
    turn(PIVOT.legBack, legs[1], [p.legBack]),
    turn(PIVOT.legFront, legs[0], [p.legFront]),
    p.body,
    turn(PIVOT.head, head, [
      turn(PIVOT.beak, open, [p.beakLower]),
      turn(PIVOT.beak, -open * 0.7, [p.beakUpper]),
      p.skull,
      storkEye(mood),
      ...held,
    ]),
    turn(PIVOT.wing, wing, [p.wing]),
  ];
}
