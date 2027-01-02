import { type Art, at, felt } from './shape';
import { circle } from './stork';
import { THREAD as C } from './thread';

/** Речі з дороги: те, що кожен хоч раз віз через кордон. */

const BAG = 'M0 10C0 4 4 0 10 0L74 0C80 0 84 4 84 10L84 60C84 66 80 70 74 70L10 70C4 70 0 66 0 60Z';
const check = (): Art[] =>
  Array.from({ length: 6 }, (_, i): Art[] => [
    { d: `M${8 + i * 15} -4V78`, stroke: i % 2 ? C.redDeep : C.blue, width: 6, opacity: 0.85 },
    { d: `M-6 ${6 + i * 14}H96`, stroke: i % 2 ? C.redDeep : C.blue, width: 6, opacity: 0.5 },
  ]).flat();
const tartan = { fill: '#F4F7FC', edge: '#B9C6DB', thick: 4 };

/** Картата торба. Поле 84×96 разом із ручкою. */
export const bagArt: Art[] = [
  { d: 'M22 4C22 -22 62 -22 62 4', stroke: C.blueEdge, width: 6 },
  ...felt(BAG, { ...tartan, print: check() }),
  { d: 'M4 12H80', stroke: C.navy, width: 3, dash: [5, 4] },
];

/** Та сама торба, але велика й порожня всередині: у неї складають документи. Поле 300×210. */
export const SACK_BOX = { x: 0, y: 0, width: 300, height: 216 } as const;
export const sackBack: Art[] = [
  { d: 'M84 74C84 14 216 14 216 74', stroke: C.blueEdge, width: 13 },
  { d: 'M84 74C84 14 216 14 216 74', stroke: C.blueSeam, width: 1.8, dash: [6, 5], cap: 'butt' },
  { d: 'M14 70L286 70L282 104L18 104Z', fill: '#26324A' },
];
export const sackFront: Art[] = [
  ...felt('M8 92L292 92L288 194C287 203 281 208 272 208L28 208C19 208 13 203 12 194Z', {
    fill: '#F4F7FC',
    edge: '#B9C6DB',
    thick: 6,
    print: Array.from({ length: 11 }, (_, i): Art[] => [
      { d: `M${8 + i * 29} 80V230`, stroke: i % 2 ? C.redDeep : C.blue, width: 13, opacity: 0.85 },
      { d: `M-6 ${100 + i * 26}H310`, stroke: i % 2 ? C.redDeep : C.blue, width: 13, opacity: 0.45 },
    ]).flat(),
  }),
];
/** Верх торби, коли блискавку застебнуто. */
export const sackLid: Art[] = [
  ...felt('M16 68L284 68L292 98L8 98Z', {
    fill: '#F4F7FC',
    edge: '#B9C6DB',
    thick: 0,
    print: Array.from({ length: 11 }, (_, i): Art => ({
      d: `M${8 + i * 29} 60V230`,
      stroke: i % 2 ? C.redDeep : C.blue,
      width: 13,
      opacity: 0.85,
    })),
  }),
  { d: 'M12 84H288', stroke: '#26324A', width: 9, cap: 'butt' },
  { d: 'M12 84H288', stroke: C.yellow, width: 6, dash: [3, 3], cap: 'butt' },
];

/** Чай у підсклянику. Поле 56×72. */
export const TEA_BOX = { x: -4, y: -14, width: 60, height: 78 } as const;
export const teaArt: Art[] = [
  { d: 'M34 22C52 18 52 48 34 46', stroke: '#8E9BB3', width: 5 },
  { d: 'M2 -10L34 -10L32 50L4 50Z', fill: '#EAF2FF' },
  { d: 'M3 0L33 0L32 50L4 50Z', fill: '#C65B1C' },
  ...felt('M0 18L36 18L34 54C34 58 2 58 2 54Z', { fill: '#C3CEDF', edge: '#8E9BB3', thick: 3 }),
  { d: 'M7 28L12 34L7 40M18 28L23 34L18 40M29 28L24 34L29 40', stroke: '#7E8CA6', width: 2.4 },
];

/** Валіза, на якій сидять у черзі. Поле 150×84. */
export const CASE_BOX = { x: -2, y: -16, width: 154, height: 104 } as const;
export const caseArt: Art[] = [
  { d: 'M54 4V-10H96V4', stroke: C.navy, width: 7 },
  ...felt('M10 0L140 0C146 0 150 4 150 10L150 68C150 74 146 78 140 78L10 78C4 78 0 74 0 68L0 10C0 4 4 0 10 0Z', {
    fill: '#E8793A',
    edge: '#B4531A',
    seam: '#FFD9BF',
    thick: 5,
    width: 2,
    dash: [7, 6],
  }),
  { d: 'M30 0V78M120 0V78', stroke: '#B4531A', width: 8, cap: 'butt' },
  { d: circle(75, 16, 5), fill: C.yellow },
];

/** Стоп-знак на стовпчику. */
const OCT = 'M12 -10L52 -10L74 12L74 52L52 74L12 74L-10 52L-10 12Z';
export const signArt: Art[] = [
  { d: 'M32 60L32 190', stroke: C.navy, width: 8 },
  ...felt(OCT, { fill: C.white, edge: C.whiteEdge }),
  { d: 'M15 -4L49 -4L68 15L68 49L49 68L15 68L-4 49L-4 15Z', fill: C.red },
  { d: 'M10 32L54 32', stroke: C.white, width: 12, cap: 'butt' },
];

/** Паперовий квиток із відривним корінцем. Поле 96×60. */
const ticketArt: Art[] = [
  ...felt(
    'M8 0L54 0C54 8 70 8 70 0L88 0C93 0 96 3 96 8L96 52C96 57 93 60 88 60L70 60C70 52 54 52 54 60L8 60C3 60 0 57 0 52L0 8C0 3 3 0 8 0Z',
    {
      fill: C.white,
      edge: C.whiteEdge,
      thick: 4,
      print: [
        { d: 'M62 -2L98 -2L98 62L62 62Z', fill: C.yellow },
        { d: 'M14 20H44', stroke: C.whiteEdge, width: 3, dash: [4, 5], cap: 'butt' },
        { d: 'M10 20A5 5 0 1 0 20 20A5 5 0 1 0 10 20Z', fill: C.blue },
        { d: 'M38 20A5 5 0 1 0 48 20A5 5 0 1 0 38 20Z', fill: C.red },
        { d: 'M12 36H46M12 46H34', stroke: C.whiteEdge, width: 4 },
      ],
    },
  ),
  { d: 'M62 11V50', stroke: C.yellowEdge, width: 2, dash: [4, 4], cap: 'butt' },
];

/** Речі в дзьобі: координати голови лелеки. */
export const inBeak = {
  bag: at(212, 96, bagArt, { scale: 0.9 }),
  tea: at(268, 84, teaArt),
  ticket: at(238, 86, ticketArt, { rotate: 7 }),
} as const;
