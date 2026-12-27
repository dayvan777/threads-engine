import { sewButton } from './scene';
import { type Art, at, felt } from './shape';

/** Контури літер Dela Gothic One, 1000 одиниць на кегль, лінія шрифту на нулі. Крапки над «Ї» пришито окремо. */
export const YI = 'M621 -527Q502 -533 445 -534V-192Q503 -193 621 -199V0H40V-199Q155 -193 215 -192V-534Q155 -533 40 -527V-726H621Z';
const DE = 'M664 -142H694V127H505V18H189V129H0V-142H33Q67 -147 84 -167Q102 -187 112 -233Q119 -269 119 -405V-546L664 -545Z';
const HOLE = 'M281 -142H473V-377H303V-347Q302 -289 300 -256Q298 -222 289 -175Q287 -164 281 -142Z';
const U = 'M698 -546 675 -488Q580 -235 476 0Q422 120 320 192Q218 265 64 262Q45 179 32 132Q20 86 0 39Q55 52 103 52Q181 52 227 19Q191 -88 142 -211Q93 -334 0 -546H237Q249 -496 270 -430Q291 -364 312 -303Q318 -284 332 -246Q345 -207 353 -181L379 -260Q454 -477 468 -546Z';

export type LogoColors = { face: string; edge: string; seam: string; button: string; buttonEdge: string; thread?: string };

const DOTS = [[236, -868], [425, -868]] as const;
const letter = (d: string, { face, edge, seam }: LogoColors, thick: number) => felt(d, { fill: face, edge, seam, inset: 30, width: 9, dash: [40, 30], thick });

/** Одна літера «Ї» з двома ґудзиками замість крапок: іконка застосунку. */
export const letterYi = (c: LogoColors, thick = 34): Art[] => [
  ...letter(YI, c, thick),
  ...DOTS.flatMap(([x, y]) => at(x, y, sewButton(86, { face: c.button, edge: c.buttonEdge, thread: c.thread, thick: thick * 0.7 }))),
];

export const YI_BOX = { x: 40, y: -954, width: 581, height: 988 } as const;

/** Слово «Їду». */
export const LOGO = { x: 30, y: -964, width: 2062, height: 1270 } as const;
export const logoArt = (c: LogoColors): Art[] => [
  ...letterYi(c),
  // Отвір у «д» прорізаємо разом із боком, тому правило заповнення тут не потрібне: обидва контури в одному шляху.
  at(664, 0, letter(`${DE}${HOLE}`, c, 34)),
  at(1392, 0, letter(U, c, 34)),
];
