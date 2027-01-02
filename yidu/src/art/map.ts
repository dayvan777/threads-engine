import type { CountryCode } from '@/data/countries';
import { LANDS, OTHER } from '@/data/europe';
import { COLOR, LOOK } from './patch';
import { type Art, at, felt } from './shape';

/**
 * Європа з клаптів. Спершу все, де ще не був, пласким полотном, потім поверх нього країни,
 * де вже був: вони товщі й прошиті. Україна завжди жовта з синім краєм: це дім.
 */
export function mapArt(been: readonly CountryCode[], dark: boolean): Art[] {
  const land = dark ? '#26324A' : '#F4F7FC';
  const line = dark ? '#3A4865' : '#B9C6DB';
  const codes = Object.keys(LANDS) as (CountryCode | 'UA')[];
  const rest = codes.filter((c) => c !== 'UA' && !been.includes(c));
  return [
    ...[...rest.map((c) => LANDS[c]), OTHER].map((d): Art => at(0, 5, [{ d, fill: dark ? '#0A1120' : '#A9BBD6' }])),
    ...[...rest.map((c) => LANDS[c]), OTHER].map((d): Art => ({ d, fill: land, stroke: line, width: 1.6, dash: [5, 4] })),
    ...been.flatMap((code) => {
      const c = COLOR[LOOK[code].base === 'white' ? LOOK[code].land : LOOK[code].base];
      return felt(LANDS[code], { fill: c.face, edge: c.edge, seam: c.seam, inset: 5, width: 2, dash: [8, 6], thick: 7 });
    }),
    ...felt(LANDS.UA, {
      fill: COLOR.yellow.face,
      edge: COLOR.blue.face,
      seam: COLOR.yellow.seam,
      inset: 6,
      width: 2.2,
      dash: [9, 7],
      thick: 9,
    }),
  ];
}
