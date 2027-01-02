import type { CountryCode } from '@/data/countries';
import { SHAPES } from '@/data/shapes';
import { type Art, at, felt } from './shape';
import { circle } from './stork';
import { THREAD as C } from './thread';

/** Поле нашивки. */
export const PATCH = { x: 0, y: 0, width: 120, height: 126 } as const;

type Color = { face: string; edge: string; seam: string };
export const COLOR = {
  red: { face: C.red, edge: C.redEdge, seam: '#FFC2B8' },
  blue: { face: C.blue, edge: C.blueEdge, seam: C.blueSeam },
  sky: { face: '#8FC1FF', edge: '#5E93DA', seam: '#FFFFFF' },
  yellow: { face: C.yellow, edge: C.yellowEdge, seam: '#8A6206' },
  green: { face: C.green, edge: C.greenEdge, seam: '#BFF0D1' },
  white: { face: C.white, edge: C.whiteEdge, seam: '#9FB0CC' },
  navy: { face: C.navy, edge: C.navyEdge, seam: C.navySeam },
  orange: { face: '#FF8A3D', edge: '#CC611A', seam: '#FFE0C7' },
  wine: { face: '#A3243F', edge: '#711328', seam: '#F0A9B8' },
} satisfies Record<string, Color>;

/** Форми нашивок: коло, щит, стільник, арка, квадрат. */
const FORM = {
  round: circle(60, 60, 56),
  shield: 'M60 4C78 12 96 14 114 14L114 60C114 92 88 108 60 117C32 108 6 92 6 60L6 14C24 14 42 12 60 4Z',
  comb: 'M60 3C63 3 66 4 69 6L106 27C110 29 112 33 112 37L112 83C112 87 110 91 106 93L69 114C63 117 57 117 51 114L14 93C10 91 8 87 8 83L8 37C8 33 10 29 14 27L51 6C54 4 57 3 60 3Z',
  arch: 'M60 4C92 4 112 26 112 56L112 102C112 110 106 116 98 116L22 116C14 116 8 110 8 102L8 56C8 26 28 4 60 4Z',
  square: 'M28 6L92 6C104 6 114 16 114 28L114 92C114 104 104 114 92 114L28 114C16 114 6 104 6 92L6 28C6 16 16 6 28 6Z',
} as const;

type Look = { form: keyof typeof FORM; base: keyof typeof COLOR; land: keyof typeof COLOR };

/** Кольори кожної країни ближчі до її прапора, але складені так, щоб разом це був один килим. */
export const LOOK: Record<CountryCode, Look> = {
  PL: { form: 'shield', base: 'red', land: 'white' },
  RO: { form: 'arch', base: 'blue', land: 'yellow' },
  HU: { form: 'comb', base: 'green', land: 'white' },
  SK: { form: 'round', base: 'white', land: 'blue' },
  DE: { form: 'square', base: 'navy', land: 'yellow' },
  CZ: { form: 'round', base: 'blue', land: 'white' },
  AT: { form: 'comb', base: 'white', land: 'red' },
  IT: { form: 'arch', base: 'green', land: 'white' },
  ES: { form: 'round', base: 'yellow', land: 'red' },
  FR: { form: 'shield', base: 'blue', land: 'white' },
  BG: { form: 'square', base: 'white', land: 'green' },
  GR: { form: 'round', base: 'sky', land: 'white' },
  HR: { form: 'shield', base: 'white', land: 'red' },
  NL: { form: 'comb', base: 'orange', land: 'white' },
  BE: { form: 'arch', base: 'yellow', land: 'navy' },
  PT: { form: 'square', base: 'red', land: 'yellow' },
  CH: { form: 'shield', base: 'red', land: 'white' },
  LT: { form: 'round', base: 'green', land: 'yellow' },
  LV: { form: 'arch', base: 'wine', land: 'white' },
  EE: { form: 'comb', base: 'blue', land: 'white' },
  SI: { form: 'shield', base: 'sky', land: 'navy' },
  DK: { form: 'round', base: 'red', land: 'white' },
  SE: { form: 'square', base: 'blue', land: 'yellow' },
  NO: { form: 'arch', base: 'red', land: 'navy' },
  FI: { form: 'comb', base: 'white', land: 'blue' },
  IS: { form: 'round', base: 'navy', land: 'sky' },
  LU: { form: 'shield', base: 'sky', land: 'red' },
  MT: { form: 'square', base: 'white', land: 'red' },
  LI: { form: 'arch', base: 'navy', land: 'red' },
  MD: { form: 'round', base: 'wine', land: 'yellow' },
  CY: { form: 'comb', base: 'white', land: 'orange' },
  IE: { form: 'shield', base: 'green', land: 'orange' },
  GB: { form: 'square', base: 'navy', land: 'red' },
  TR: { form: 'round', base: 'red', land: 'white' },
  RS: { form: 'arch', base: 'white', land: 'wine' },
  ME: { form: 'shield', base: 'yellow', land: 'red' },
  AL: { form: 'comb', base: 'red', land: 'navy' },
  MK: { form: 'square', base: 'red', land: 'yellow' },
  BA: { form: 'round', base: 'blue', land: 'yellow' },
  GE: { form: 'arch', base: 'white', land: 'red' },
};

/** Обметаний край: щільні короткі стібки впоперек, як на справжній нашивці. */
const hem = (d: string, { face, edge, seam }: Color): Art[] => [
  { d, stroke: edge, width: 9 },
  { d, stroke: seam, width: 8, dash: [2, 1.5], cap: 'butt', opacity: face === C.white ? 0.9 : 0.55 },
];

/** Нашивка країни. Її дають за поїздку. */
export function patchArt(code: CountryCode): Art[] {
  const look = LOOK[code];
  const base = COLOR[look.base];
  const land = COLOR[look.land];
  const d = FORM[look.form];
  return [
    at(0, 6, [{ d, fill: base.edge }]),
    { d, fill: base.face },
    { clip: d, kids: hem(d, base) },
    at(27, 27, felt(SHAPES[code], { fill: land.face, edge: base.edge, seam: land.seam, inset: 4.5, width: 1.8, dash: [6, 5], thick: 4 }), {
      scale: 0.66,
    }),
  ];
}

/** Місце під нашивку, якої ще немає: крейдяний контур на тканині. */
export function emptyPatch(code: CountryCode, chalk: string): Art[] {
  return [
    { d: FORM[LOOK[code].form], stroke: chalk, width: 2.4, dash: [7, 6] },
    at(27, 27, [{ d: SHAPES[code], fill: chalk, opacity: 0.32 }], { scale: 0.66 }),
  ];
}

/** Лише силует, вирізаний із повсті: значок країни у списках і на квитках. */
export const LAND_BOX = { x: -2, y: -2, width: 104, height: 110 } as const;
export function landArt(code: CountryCode | 'UA', color?: keyof typeof COLOR): Art[] {
  const c = COLOR[color ?? (code === 'UA' ? 'yellow' : LOOK[code].land === 'white' ? LOOK[code].base : LOOK[code].land)];
  return felt(SHAPES[code], { fill: c.face, edge: c.edge, seam: c.seam, inset: 5, width: 2, dash: [7, 6], thick: 6 });
}
