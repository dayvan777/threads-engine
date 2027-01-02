import { type Art, at, felt } from './shape';
import { circle } from './stork';
import { THREAD as C } from './thread';

/** Поле значка. Знизу дві точки запасу для товщини. */
export const ICON = { x: 0, y: 0, width: 34, height: 36 } as const;

export type FeltName = 'days' | 'plan' | 'border' | 'passport' | 'guide';

type Felt = {
  still: readonly Art[];
  /** Частина, яка ворушиться, коли вкладку відкрили, і вісь, навколо якої вона обертається. */
  moving?: readonly Art[];
  pivot?: readonly [number, number];
  /** На скільки градусів. */
  swing?: number;
};

const white = { fill: C.white, edge: C.whiteEdge, thick: 3 };

/** П'ять повстяних значків вкладок: календар із хрестиками, валіза, шлагбаум, паспорт, мапа. */
export const FELT: Record<FeltName, Felt> = {
  days: {
    still: [
      ...felt('M8 5H26A4 4 0 0 1 30 9V25A4 4 0 0 1 26 29H8A4 4 0 0 1 4 25V9A4 4 0 0 1 8 5Z', white),
      { d: 'M4 12V9A4 4 0 0 1 8 5H26A4 4 0 0 1 30 9V12Z', fill: C.red },
      { d: 'M11 2.5V8M23 2.5V8', stroke: C.navy, width: 3 },
    ],
    moving: [{ d: 'M10 18L15 23M15 18L10 23M19 18L24 23M24 18L19 23', stroke: C.blue, width: 2.6 }],
    pivot: [17, 20.5],
    swing: 90,
  },
  plan: {
    still: [
      ...felt('M7 9H27A4 4 0 0 1 31 13V25A4 4 0 0 1 27 29H7A4 4 0 0 1 3 25V13A4 4 0 0 1 7 9Z', {
        fill: C.blue,
        edge: C.blueEdge,
        thick: 3,
      }),
      { d: 'M10 9V29M24 9V29', stroke: C.yellow, width: 3.6, cap: 'butt' },
      { d: 'M3 19H31', stroke: C.white, width: 2, dash: [3.5, 2.6], cap: 'butt', opacity: 0.85 },
    ],
    moving: [{ d: 'M12 10V6A3 3 0 0 1 15 3H19A3 3 0 0 1 22 6V10', stroke: C.navy, width: 3 }],
    pivot: [22, 10],
    swing: 18,
  },
  border: {
    still: felt('M4 10H10V29H4Z', { fill: C.navy, edge: C.navyEdge, thick: 3 }),
    moving: [
      at(
        7,
        14,
        [
          at(-7, -14, [
            ...felt('M5 11H32V17H5Z', { ...white, thick: 2.4 }),
            { d: 'M10 11H15L12 17H7ZM19 11H24L21 17H16ZM28 11H32V13L30 17H25Z', fill: C.red },
            { d: circle(7, 14, 3.4), fill: C.yellow },
          ]),
        ],
        { rotate: -14 },
      ),
    ],
    pivot: [7, 14],
    swing: -42,
  },
  passport: {
    still: [
      ...felt('M9 3H25A4 4 0 0 1 29 7V26A4 4 0 0 1 25 30H9A3 3 0 0 1 6 27V6A3 3 0 0 1 9 3Z', {
        fill: '#B3243B',
        edge: '#7B1326',
        thick: 3,
      }),
      { d: 'M12 24.5H23', stroke: C.yellow, width: 2.4 },
    ],
    moving: [
      { d: circle(17.5, 14, 5.4), stroke: C.yellow, width: 2.2 },
      { d: 'M12.1 14H22.9M17.5 8.6C15 12 15 16 17.5 19.4C20 16 20 12 17.5 8.6', stroke: C.yellow, width: 1.4 },
    ],
    pivot: [17.5, 14],
    swing: 180,
  },
  guide: {
    still: [
      ...felt('M5 7L13 4L21 7L29 4V26L21 29L13 26L5 29Z', { fill: '#48B36A', edge: C.greenEdge, thick: 3 }),
      { d: 'M13 4V26M21 7V29', stroke: C.greenEdge, width: 1.8 },
      { d: 'M8.5 22C11 16 16 21 18 15C19.5 11 24 13 26 9', stroke: C.white, width: 2.4, dash: [4, 3.4] },
    ],
  },
};

/** Рейсовий автобус: ним тягнуть «Перетнути кордон». Поле 46×34. */
export const BUS = { x: 0, y: 0, width: 46, height: 34 } as const;
export const busArt: readonly Art[] = [
  ...felt('M4 4H36C40 4 43 8 44 14L45 20V26H1V8A4 4 0 0 1 4 4Z', { ...white, thick: 2 }),
  { d: 'M1 19.5H45V22.5H1Z', fill: C.yellow },
  { d: 'M5 8H13V15H5ZM16 8H24V15H16ZM27 8H36C38 8 40 11 40.6 15H27Z', fill: C.blue },
  { d: `${circle(11, 27, 5)}${circle(35, 27, 5)}`, fill: C.navy },
  { d: `${circle(11, 27, 2)}${circle(35, 27, 2)}`, fill: C.white },
];

/** Легкове авто. Те саме поле, що й в автобуса: стають в одну чергу. */
export const carArt: readonly Art[] = [
  ...felt(
    'M2 17C2 15 3 14 5 13.6L11 12.4L16 6.6C17 5.4 18 5 19.6 5H30C31.6 5 32.8 5.6 33.8 6.8L38.4 12.4L43 14C44.4 14.6 45 15.6 45 17V26H2Z',
    { fill: C.yellow, edge: C.yellowEdge, thick: 2 },
  ),
  { d: 'M15 12.6L18.4 8.4C18.8 7.9 19.4 7.6 20 7.6H24V12.6ZM26.4 7.6H29.6C30.4 7.6 31 7.9 31.5 8.5L34.8 12.6H26.4Z', fill: C.blue },
  { d: 'M41 18.4H45V21H41Z', fill: C.white },
  { d: `${circle(12, 27, 5)}${circle(35, 27, 5)}`, fill: C.navy },
  { d: `${circle(12, 27, 2)}${circle(35, 27, 2)}`, fill: C.white },
];

/** Шлагбаум справа. Стріла окремо: вона підіймається, коли під'їжджають. */
export const GATE = { x: 0, y: 0, width: 96, height: 70 } as const;
export const HINGE = [82, 44] as const;
export const gatePost: readonly Art[] = felt('M75 38H89V66H75Z', { fill: C.white, edge: '#9FB0CC', thick: 0 });
export const gateArm: readonly Art[] = [
  ...felt('M8 40H88V48H8Z', { fill: C.white, edge: '#9FB0CC', thick: 2 }),
  { d: 'M16 40H26L22 48H12ZM34 40H44L40 48H30ZM52 40H62L58 48H48Z', fill: C.red },
  { d: circle(82, 44, 6.5), fill: C.yellow },
  { d: circle(82, 44, 2.4), fill: C.yellowEdge },
];

/** Зняти колір, лишивши світле світлим: так виглядають вкладки, які зараз не відкрито. */
export function faded(art: readonly Art[], tint: (light: number) => string): Art[] {
  const gray = (hex?: string) =>
    hex && /^#[\dA-F]{6}$/i.test(hex)
      ? tint((0.3 * parseInt(hex.slice(1, 3), 16) + 0.59 * parseInt(hex.slice(3, 5), 16) + 0.11 * parseInt(hex.slice(5, 7), 16)) / 255)
      : hex;
  return art.map((a) =>
    'kids' in a
      ? { ...a, kids: faded(a.kids, tint) }
      : 'text' in a
        ? { ...a, fill: gray(a.fill) ?? a.fill }
        : { ...a, fill: gray(a.fill), stroke: gray(a.stroke) },
  );
}
