import { FONT } from '@/theme/type';
import { band, styleFor, W } from './cards/stage';
import { gateArm, gatePost } from './icons';
import { caseArt, sackFront } from './props';
import { sewButton } from './scene';
import { type Art, at, felt } from './shape';
import { circle, type Mood, type Pose, storkArt, storkEye, storkParts } from './stork';
import { THREAD as C } from './thread';
import { fitSize, wordWidth } from './words';

/**
 * Наліпки для Telegram, WhatsApp і Viber. Тут лише малюнок і слова: білий обідок зі швом
 * обводить навколо них scripts/build-stickers.cjs, він же вписує все в 512 на 512.
 * Слова складаємо так, щоб їх було видно і в 128 точок.
 */
export type Sticker = { id: string; /** Те саме словами: для опису набору й VoiceOver. */ text: string; art: Art[] };

/** Ширина поля. Висота в кожної своя. */
const FIELD = 440;
const MID = FIELD / 2;

type Ink = readonly [face: string, edge: string];
const NAVY: Ink = ['#1C2536', '#8595B5'];
const BLUE: Ink = ['#2567DE', '#123A86'];
const RED: Ink = ['#D93A25', '#8E1D0F'];
const GREEN: Ink = ['#23824A', '#0F4F2A'];
const PLUM: Ink = ['#6A2A6E', '#3A123D'];
const COFFEE: Ink = ['#8A4B16', '#4A2507'];

const rect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

/** Великі літери шрифту в частках розміру, і хвостик у «р», «у», «щ». */
const CAP = 0.73;
const TAIL = 0.24;
const tailed = (text: string) => /[рущцф,]/.test(text);

type Say = { max?: number; width?: number; x?: number; gap?: number; /** Прямо на малюнку, без білого клаптя. */ bare?: boolean };
/** Рядки на всю ширину поля: короткий рядок більший. Під кожним білий клапоть, тож край наліпки рівний, а не хвилястий. */
function say(
  rows: readonly string[],
  top: number,
  [face, edge]: Ink,
  { max = 104, width = FIELD, x = MID, gap = 16, bare }: Say = {},
): Art[] {
  let y = top;
  const placed = rows.map((text) => {
    const size = fitSize(text, FONT.display, max, width);
    const row = { text, size, wide: wordWidth(text, FONT.display, size), y: y + size * CAP };
    y = row.y + size * (tailed(text) ? TAIL : 0.06) + gap - (tailed(text) ? size * 0.12 : 0);
    return row;
  });
  return [
    ...(bare ? [] : placed).map((r) => ({
      d: rect(x - r.wide / 2 - 2, r.y - r.size * CAP - 2, r.wide + 4, r.size * (CAP + (tailed(r.text) ? TAIL : 0.08)) + 4, 10),
      fill: C.white,
    })),
    ...placed.flatMap(({ text, size, y: base }) => {
      const row = { text, x, size, font: FONT.display, anchor: 'middle' as const };
      return [
        { ...row, y: base + size * 0.055, fill: edge },
        { ...row, y: base, fill: face },
      ];
    }),
  ];
}

/** Знизу малюнок обрізано по краю клаптя, а вгорі він вільно виходить за край. */
const popOut = (patch: string, below: number, kids: readonly Art[]): Art => ({ clip: `${patch}M-200 -200H700V${below}H-200Z`, kids });
const klek = (x: number, y: number, k: number, pose: Pose, flip = false): Art => at(x, y, storkArt(pose), { scale: k, flip });

/** Поштова марка: край у дрібних півколах. */
function postage(x: number, y: number, across: number, down: number, r: number): string {
  const side = (count: number, dx: number, dy: number) =>
    `l${dx * r} ${dy * r}${Array.from({ length: count }, () => `a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}l${dx * r} ${dy * r}`).join('')}`;
  return `M${x} ${y}${side(across, 1, 0)}${side(down, 0, 1)}${side(across, -1, 0)}${side(down, 0, -1)}Z`;
}

export const envelope: Art[] = [
  ...felt(rect(0, 0, 112, 76, 8), { fill: C.white, edge: '#9FB4D6', thick: 5 }),
  { d: 'M5 7L56 46L107 7', stroke: '#9FB4D6', width: 4 },
  at(56, 44, sewButton(14, { face: C.red, edge: C.redEdge, thread: C.white, thick: 3 })),
];

const passport: Art[] = [
  ...felt(rect(0, 0, 100, 136, 10), { fill: '#24489C', edge: '#142B63', seam: '#A9C0F5', inset: 6, thick: 5 }),
  { d: circle(50, 56, 23), stroke: C.yellow, width: 5 },
  { d: 'M27 56H73M50 33C39 46 39 66 50 79C61 66 61 46 50 33', stroke: C.yellow, width: 3.4 },
  { d: 'M28 106H72', stroke: C.yellow, width: 6 },
];

const phone: Art[] = [
  ...felt(rect(0, 0, 62, 112, 12), { fill: C.navy, edge: C.navyEdge, thick: 5 }),
  { d: rect(6, 10, 50, 88, 6), fill: '#BFE3FF' },
  { d: 'M14 78V84M25 66V84M36 54V84M47 40V84', stroke: C.blue, width: 7 },
];

/** Червоний чайник у білий горошок, на синьому вогні. */
const kettle: Art[] = [
  ...[34, 76, 118, 160, 202].map((x, i) =>
    at(x, 242, [{ d: 'M0 -34C13 -18 17 -8 13 3C9 13 -9 13 -13 3C-17 -8 -13 -18 0 -34Z', fill: i % 2 ? '#7FB0FF' : C.blue }]),
  ),
  { d: 'M58 52C54 -44 182 -44 178 52', stroke: C.navy, width: 17 },
  ...felt('M194 112C222 112 226 84 236 60L264 72C260 112 244 160 204 164Z', { fill: C.red, edge: C.redEdge, thick: 7 }),
  ...felt('M36 84C38 48 78 34 118 34C158 34 198 48 200 84L216 172C219 192 206 202 186 202H50C30 202 17 192 20 172Z', {
    fill: C.red,
    edge: C.redEdge,
    seam: '#FFC3B8',
    inset: 7,
    width: 2.4,
    dash: [9, 7],
    thick: 7,
    print: [
      [66, 78],
      [118, 98],
      [170, 78],
      [44, 128],
      [92, 144],
      [144, 144],
      [194, 130],
      [66, 184],
      [118, 188],
      [170, 184],
    ].map(([x, y]) => ({ d: circle(x, y, 11), fill: C.white })),
  }),
  ...felt('M74 40C82 20 154 20 162 40Z', { fill: C.redDeep, edge: C.redEdge, thick: 4 }),
  at(118, 17, sewButton(13, { face: C.yellow, edge: C.yellowEdge, thread: C.navy, thick: 3 })),
];

const cucumber = (x: number, y: number, turn: number, fill = '#4E9A3B', edge = '#2F6B22'): Art =>
  at(
    x,
    y,
    [
      ...felt('M0 -34C15 -34 18 -18 18 0C18 20 14 36 0 36C-14 36 -18 20 -18 0C-18 -18 -15 -34 0 -34Z', { fill, edge, thick: 3 }),
      { d: 'M-6 -16V-15M6 -4V-3M-5 10V11M5 22V23', stroke: '#CFEBB2', width: 4 },
    ],
    { rotate: turn },
  );
/** Трилітрова банка. Її везуть, навіть коли просиш не везти. */
const jar: Art[] = [
  ...felt('M24 26H126C126 44 150 48 150 76V198C150 214 140 222 124 222H26C10 222 0 214 0 198V76C0 48 24 44 24 26Z', {
    fill: '#DDF3E6',
    edge: '#8DBBA3',
    thick: 7,
    print: [
      { d: 'M-10 74H160V240H-10Z', fill: '#C4E7B8' },
      cucumber(32, 112, 8),
      cucumber(76, 106, -10, '#5FAE48'),
      cucumber(120, 114, 6),
      at(26, 176, sewButton(25, { face: C.red, edge: C.redEdge, thread: '#FFD0C6', thick: 4 })),
      cucumber(76, 176, 84, '#5FAE48'),
      at(126, 178, sewButton(25, { face: C.red, edge: C.redEdge, thread: '#FFD0C6', thick: 4 })),
    ],
  }),
  { d: 'M14 84V176', stroke: C.white, width: 8, opacity: 0.8 },
  ...felt(rect(14, 4, 122, 26, 8), { fill: '#D9A63A', edge: '#93690F', thick: 5 }),
];

/** Паляниця: кругла, з піднятою скоринкою. */
const loaf: Art[] = [
  ...felt('M0 92C-4 34 52 0 112 0C172 0 228 34 224 92C223 112 208 120 190 120H34C16 120 1 112 0 92Z', {
    fill: '#D9853B',
    edge: '#93531B',
    thick: 7,
  }),
  { d: 'M22 78C34 40 72 20 118 20C160 20 194 36 206 70C176 46 72 42 22 78Z', fill: '#FFE3B3' },
  { d: 'M44 62C68 34 156 28 190 54', stroke: '#F4B765', width: 7 },
];

/** Пара з носика: три нитки. */
const steam = (x: number, y: number): Art[] =>
  [0, 24, 48].map((dx, i) => at(x + dx, y - i * 6, [{ d: 'M0 0C-14 -16 14 -28 0 -46C-10 -60 6 -70 2 -82', stroke: '#9DBBEA', width: 11 }]));

/** Та сама валіза, але сливова: на ній видно червоні ноги. */
const PLUMS: Record<string, string> = { '#E8793A': '#7A3A80', '#B4531A': '#4C1D52', '#FFD9BF': '#E9C2EC' };
const recolor = (art: readonly Art[]): Art[] =>
  art.map((a) =>
    'kids' in a
      ? { ...a, kids: recolor(a.kids) }
      : 'text' in a
        ? a
        : { ...a, fill: a.fill && (PLUMS[a.fill] ?? a.fill), stroke: a.stroke && (PLUMS[a.stroke] ?? a.stroke) },
  );

const sun = (r: number, rays: number): Art[] => [
  ...Array.from({ length: rays }, (_, i): Art =>
    at(0, 0, [{ d: `M0 ${-r - 22}V${-r - (i % 2 ? 46 : 62)}`, stroke: i % 2 ? '#FFB84A' : '#F28A2E', width: 13 }], {
      rotate: (360 / rays) * i,
    }),
  ),
  ...sewButton(r, { face: '#FF9A3D', edge: '#D0661B', hole: '#9C4512', thread: '#FFE2B8', thick: 8 }),
];

const tick = (x: number, y: number, k = 1): Art => at(x, y, [{ d: 'M-13 0L-3 11L15 -13', stroke: C.white, width: 9 }], { scale: k });

/** Заряду лишилась одна смужка, кабель уже напоготові. */
const flat: Art[] = [
  { d: 'M52 214C52 268 4 246 -26 262', stroke: C.navyEdge, width: 9 },
  at(-62, 244, [
    { d: 'M-16 8H-2M-16 24H-2', stroke: '#8E9BB3', width: 6, cap: 'butt' },
    ...felt(rect(0, 0, 36, 32, 9), { fill: C.white, edge: C.whiteEdge, thick: 4 }),
  ]),
  ...felt(rect(0, 0, 106, 210, 22), { fill: C.navy, edge: C.navyEdge, thick: 7 }),
  { d: rect(10, 20, 86, 166, 10), fill: '#33435F' },
  { d: 'M42 11H64', stroke: '#33435F', width: 6 },
  { d: rect(20, 82, 60, 40, 9), stroke: C.white, width: 7 },
  { d: 'M89 96V108', stroke: C.white, width: 9 },
  { d: rect(28, 90, 11, 24, 3), fill: C.red },
];

/** Паперовий стаканчик із заправки: кришка, картонна манжета, ґудзик. */
const cup: Art[] = [
  ...felt('M8 46H122L108 212C107 221 101 226 92 226H38C29 226 23 221 22 212Z', {
    fill: C.white,
    edge: '#B9C6DB',
    thick: 7,
    print: [
      { d: 'M-4 92H136L128 172H4Z', fill: '#C98B4E' },
      { d: 'M4 101H130M8 163H124', stroke: '#F3CF9F', width: 3, dash: [9, 7], cap: 'butt' },
    ],
  }),
  at(65, 132, sewButton(20, { face: C.red, edge: C.redEdge, thread: C.white, thick: 4 })),
  ...felt(rect(-2, 26, 134, 24, 10), { fill: C.navy, edge: C.navyEdge, thick: 4 }),
  ...felt('M16 26L24 6C25 3 28 1 32 1H98C102 1 105 3 106 6L114 26Z', { fill: C.navy, edge: C.navyEdge, thick: 0 }),
];

/** Сидить на валізі, ноги вперед. */
const seated: Pose = { legs: [-72, -62] };

const write = (): Art[] => {
  const mark = postage(52, 30, 11, 8, 10.2);
  return [
    ...felt(mark, { fill: '#2567DE', edge: '#1948A3', thick: 7 }),
    { d: rect(78, 56, 295, 204, 6), stroke: '#9DC0FF', width: 3, dash: [9, 7], cap: 'butt' },
    popOut(mark, 200, [klek(70, -8, 0.95, { mood: 'talk', open: 0, held: [at(238, 92, envelope, { rotate: -5 })] })]),
    ...say(['Напиши,', 'як доїдеш'], 306, BLUE),
  ];
};

const five = (): Art[] => {
  const face = circle(268, 156, 152);
  const hand = (turn: number, length: number, width: number): Art =>
    at(268, 156, [{ d: `M0 0V${-length}`, stroke: C.yellow, width }], { rotate: turn });
  return [
    ...felt(face, { fill: '#24365F', edge: '#111C38', seam: '#8FA6D8', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
    ...Array.from({ length: 12 }, (_, i): Art =>
      at(268, 156, [{ d: `M0 -126V${i % 3 ? -114 : -104}`, stroke: C.white, width: i % 3 ? 6 : 10 }], { rotate: i * 30 }),
    ),
    hand(30, 96, 11),
    hand(3, 62, 15),
    { d: circle(268, 156, 13), fill: C.yellow },
    klek(-34, 20, 0.87, { mood: 'sleep', head: 14, legs: [0, -150] }),
    ...say(['П’ять', 'хвилин'], 330, NAVY),
  ];
};

const border = (): Art[] => [
  ...felt(rect(0, 60, FIELD, 292, 34), {
    fill: '#BFDCFF',
    edge: '#111C38',
    thick: 7,
    print: [{ d: `M${MID + 26} 40H${FIELD + 20}V380H${MID - 44}Z`, fill: '#24365F' }],
  }),
  at(52, 112, sewButton(29, { face: C.yellow, edge: C.yellowEdge, thread: C.blue, thick: 5 })),
  { d: 'M392 84C370 88 358 108 365 128C372 149 395 158 413 146C397 144 384 133 381 115C380 104 383 93 392 84Z', fill: '#FFE7A3' },
  ...[
    [312, 98],
    [336, 150],
    [288, 138],
  ].map(([x, y]): Art => ({ d: `M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}`, stroke: '#FFE7A3', width: 4 })),
  at(52, 240, recolor(caseArt), { scale: 1.35 }),
  at(28, 62, storkArt({ ...seated, mood: 'worry' }), { scale: 0.83 }),
  at(218, 178, [...gatePost, ...gateArm], { scale: 2.4 }),
  ...say(['Ми на кордоні'], 0, NAVY),
  ...say(['І досі на кордоні'], 370, RED),
];

const boil = (): Art[] => [
  ...felt(circle(MID + 34, 158, 152), { fill: C.yellow, edge: C.yellowEdge, seam: '#9A6A05', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
  ...steam(14, 138),
  klek(468, -10, 0.92, { mood: 'happy', head: 6 }, true),
  at(268, 84, kettle, { flip: true, scale: 0.98 }),
  ...say(['Чайник', 'уже гріється'], 346, RED),
];

const bag = (): Art[] => [
  ...felt(circle(MID, 158, 152), { fill: C.yellow, edge: C.yellowEdge, seam: '#9A6A05', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
  { d: 'M84 194H398L394 240H84Z', fill: '#26324A' },
  at(286, 118, loaf, { rotate: 16, scale: 0.62 }),
  at(62, 82, jar, { scale: 0.78, rotate: -7 }),
  klek(104, -14, 0.94, { mood: 'happy' }),
  at(28, 90, sackFront, { scale: 1.28 }),
  { d: 'M118 226C118 316 322 316 322 226', stroke: C.blueEdge, width: 18 },
  { d: 'M118 226C118 316 322 316 322 226', stroke: C.blueSeam, width: 2.6, dash: [9, 7], cap: 'butt' },
  ...say(['Торбу', 'беремо'], 380, BLUE),
];

const checked = (): Art[] => {
  const card = rect(0, 92, FIELD, 240, 34);
  const marks = [
    [52, 146],
    [108, 146],
    [52, 196],
    [108, 196],
    [52, 246],
    [108, 246],
    [80, 296],
  ] as const;
  return [
    ...felt(card, { fill: '#23824A', edge: '#125430', seam: '#9BDBB4', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
    ...marks.map(([x, y]) => tick(x, y, 1.3)),
    popOut(card, 290, [klek(126, 74, 0.8, { mood: 'wow', held: [at(236, 88, passport, { rotate: -6, scale: 1.24 })] })]),
    ...say(['Паспорт?'], 0, GREEN),
    ...say(['Перевірено', 'всьоме'], 350, GREEN, { max: 84 }),
  ];
};

const sit = (): Art[] => [
  ...felt('M50 322V160C50 66 126 0 220 0C314 0 390 66 390 160V322Z', {
    fill: '#8FBBFA',
    edge: '#4C7FD0',
    seam: '#FFFFFF',
    inset: 10,
    width: 3,
    dash: [11, 8],
    thick: 7,
  }),
  at(76, 216, recolor(caseArt), { scale: 1.56 }),
  at(54, 6, storkArt({ ...seated, mood: 'ok' }), { scale: 0.96 }),
  ...say(['Посидьмо', 'хвилинку'], 352, NAVY),
];

const food = (): Art[] => [
  ...felt(circle(MID - 10, 156, 152), { fill: '#6A2A6E', edge: '#3A123D', seam: '#D9A3DC', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
  klek(-36, -4, 0.94, { mood: 'talk', head: 8, open: 15 }),
  at(238, 64, jar, { scale: 1.2 }),
  ...say(['Що ти', 'там їси?'], 346, PLUM),
];

/** Автобус 426 на 313, Клек виглядає з люка. Колеса обертаються на `spin` градусів. */
export const coach = ({ mood = 'happy', spin = 0 }: { mood?: Mood; spin?: number } = {}): Art[] => {
  const head = [
    ...felt('M154 84H206V260H154Z', { fill: C.white, edge: C.whiteEdge, seam: C.whiteSeam, inset: 6, thick: 0 }),
    storkParts.beakLower,
    storkParts.beakUpper,
    storkParts.skull,
    storkEye(mood),
    ...felt('M152 148L52 120L74 146L50 170L152 176Z', { fill: C.yellow, edge: C.yellowEdge, thick: 4 }),
    ...felt(
      'M146 132C146 126 150 123 156 124C172 128 190 128 206 124C212 123 216 126 216 132V152C216 159 212 163 205 164C188 168 174 168 157 164C150 163 146 159 146 152Z',
      { fill: C.yellow, edge: C.yellowEdge, seam: '#9A6A05', inset: 4.6, width: 2, dash: [7, 5], thick: 4 },
    ),
  ];
  const wheel = (x: number): Art =>
    at(x, 280, [
      { d: circle(0, 0, 33), fill: C.navy },
      at(0, 0, sewButton(16, { face: C.white, edge: '#8E9BB3', thread: C.blue, thick: 3 }), { rotate: spin }),
    ]);
  return [
    at(158, -40, head, { scale: 0.96 }),
    ...felt('M44 126H350C388 126 410 146 418 186L426 226V262C426 272 420 278 410 278H34C22 278 16 272 16 262V154C16 136 28 126 44 126Z', {
      fill: '#2567DE',
      edge: '#1948A3',
      thick: 6,
    }),
    { d: 'M16 228H426V250H16Z', fill: C.white },
    { d: 'M22 239H424', stroke: '#2567DE', width: 3, dash: [11, 8], cap: 'butt' },
    ...[34, 122, 210].map((x): Art => ({ d: rect(x, 148, 74, 60, 10), fill: '#D9EBFF' })),
    { d: 'M304 148H346C372 148 388 164 393 192L396 208H304Z', fill: '#D9EBFF' },
    { d: 'M50 196L78 156M138 196L166 156M226 196L254 156M320 196L348 156', stroke: C.white, width: 9 },
    { d: circle(414, 216, 9), fill: C.yellow },
    wheel(96),
    wheel(342),
  ];
};

const bus = (): Art[] => [
  ...felt(rect(0, 26, FIELD, 262, 36), {
    fill: '#FFDF8A',
    edge: '#33435F',
    thick: 7,
    print: [
      ...felt('M-10 176C80 130 170 150 250 172C320 190 380 176 450 150V330H-10Z', {
        fill: '#5BBB77',
        edge: '#27854A',
        seam: '#D3F2DC',
        inset: 9,
        width: 3,
        dash: [11, 8],
        thick: 0,
      }),
      { d: 'M-10 262H450V330H-10Z', fill: '#33435F' },
    ],
  }),
  ...coach(),
  ...say(['Зате'], 48, BLUE, { x: 118, width: 176, bare: true }),
  ...say(['в правильний', 'бік'], 334, BLUE, { max: 84 }),
];

const dawn = (): Art[] => [
  ...felt(rect(6, 0, 428, 312, 40), {
    fill: '#FFD9A0',
    edge: '#3A123D',
    thick: 7,
    print: [
      at(322, 186, sun(78, 16)),
      ...felt('M-10 226C80 186 170 200 250 224C320 244 380 236 450 214V340H-10Z', { fill: '#C9527A', edge: '#8F3055', thick: 0 }),
      ...felt('M-10 272C90 234 200 250 300 272C360 284 410 278 450 266V340H-10Z', {
        fill: '#6A2A6E',
        edge: '#3A123D',
        seam: '#D9A3DC',
        inset: 9,
        width: 3,
        dash: [11, 8],
        thick: 0,
      }),
    ],
  }),
  klek(10, -30, 0.9, { mood: 'happy' }),
  ...say(['Світає'], 336, PLUM, { max: 130 }),
];

const signal = (): Art[] => {
  const bubble = 'M40 0H400Q440 0 440 40V244Q440 284 400 284H150L84 330V284H40Q0 284 0 244V40Q0 0 40 0Z';
  return [
    ...felt(bubble, { fill: '#23824A', edge: '#125430', seam: '#9BDBB4', inset: 10, width: 3, dash: [11, 8], thick: 7 }),
    ...[46, 80, 114].map((r): Art =>
      at(296, 122, [{ d: `M${-r * 0.42} ${-r * 0.907}A${r} ${r} 0 0 1 ${r * 0.907} ${-r * 0.42}`, stroke: C.yellow, width: 15 }]),
    ),
    popOut(bubble, 200, [klek(8, 8, 0.88, { mood: 'wow', held: [at(246, 86, phone, { rotate: 7, scale: 1.12 })] })]),
    ...say(['Тут уже', 'ловить'], 346, GREEN),
  ];
};

const home = (): Art[] => {
  const cloth = rect(20, 0, 400, 340, 12);
  const strip = band(styleFor('polissia'), 0, 5, 6, 400);
  return [
    ...felt(cloth, {
      fill: '#FFF8E8',
      edge: '#CDBF9F',
      thick: 7,
      print: [at(20 - (W - 400) / 2, 340 - strip.height - 14, strip.layer.art), { d: 'M20 10H420', stroke: '#C9242F', width: 6 }],
    }),
    klek(20, -36, 0.88, { mood: 'happy', wing: 40 }),
    at(196, 136, loaf, { scale: 0.98 }),
    ...say(['З поверненням!'], 364, RED),
  ];
};

/** Ліжко 488 на 330, із якого пишуть «вже їду». `toes` ворушить ногами. */
export const bed = ({ mood = 'sleep', head = -4, toes = 0 }: { mood?: Mood; head?: number; toes?: number } = {}): Art[] => [
  ...felt(rect(0, 74, 38, 242, 16), { fill: '#B5763B', edge: '#7A4A1D', thick: 7 }),
  ...felt(rect(26, 250, 400, 52, 16), { fill: C.white, edge: C.whiteEdge, thick: 7 }),
  at(
    34,
    116,
    felt(rect(0, 0, 104, 148, 34), { fill: '#BFDCFF', edge: '#7FA8DF', seam: '#FFFFFF', inset: 9, width: 3, dash: [11, 8], thick: 6 }),
    { rotate: -5 },
  ),
  {
    clip: 'M-200 -200H700V290H-200Z',
    kids: [klek(34, 22, 0.9, { mood, head, held: [at(246, 92, phone, { rotate: 9, scale: 1.12 })] })],
  },
  // Ноги не вміщаються під ковдру: лелека ж.
  { d: `M372 244H488L${488 + toes} 218M372 284H470L${470 - toes} 258`, stroke: C.redEdge, width: 11 },
  { d: `M372 240H488L${488 + toes} 214M372 280H470L${470 - toes} 254`, stroke: C.red, width: 11 },
  ...felt('M64 216C104 192 176 188 232 202C290 216 352 214 384 232C396 262 396 288 388 308H60C50 280 52 244 64 216Z', {
    fill: C.red,
    edge: C.redEdge,
    seam: '#FFC3B8',
    inset: 9,
    width: 3,
    dash: [11, 8],
    thick: 7,
    print: Array.from({ length: 15 }, (_, i): Art => ({
      d: circle(86 + (i % 8) * 40 + (i > 7 ? 20 : 0), i > 7 ? 284 : 242, 10),
      fill: C.white,
    })),
  }),
  ...felt(rect(394, 206, 30, 124, 14), { fill: '#B5763B', edge: '#7A4A1D', thick: 7 }),
];

const going = (): Art[] => [...bed(), ...say(['Вже їду'], 352, BLUE, { max: 130 })];

const arrived = (): Art[] => {
  const scrap = (x: number, y: number, turn: number, fill: string): Art => at(x, y, [{ d: 'M-13 -8H13V8H-13Z', fill }], { rotate: turn });
  return [
    ...felt(circle(MID, 158, 152), { fill: '#23824A', edge: '#125430', seam: '#9BDBB4', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
    scrap(96, 92, 24, C.yellow),
    scrap(140, 40, -32, C.red),
    scrap(352, 44, 12, C.yellow),
    scrap(330, 150, -20, '#8FBBFA'),
    scrap(372, 104, 40, C.red),
    scrap(92, 168, -16, '#8FBBFA'),
    scrap(300, 74, 30, C.white),
    scrap(44, 64, 18, C.red),
    scrap(404, 168, -28, C.yellow),
    scrap(238, 20, 8, C.yellow),
    at(232, 218, recolor(caseArt), { scale: 1.3 }),
    klek(58, -12, 0.94, { mood: 'happy', wing: 46, head: -10 }),
    ...say(['Доїхали!'], 350, GREEN, { max: 120 }),
  ];
};

const socket = (): Art[] => [
  ...felt(circle(MID - 10, 156, 152), { fill: '#FFC9BE', edge: '#D98C7C', seam: '#FFFFFF', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
  klek(-30, 0, 0.94, { mood: 'worry', head: 6 }),
  at(300, 64, flat, { rotate: 7 }),
  ...say(['Розетка', 'є?'], 350, RED),
];

const coffee = (): Art[] => [
  ...felt(circle(MID - 10, 156, 152), { fill: '#FFB84A', edge: '#C97F14', seam: '#FFFFFF', inset: 9, width: 3, dash: [11, 8], thick: 7 }),
  ...steam(296, 66),
  klek(-36, -4, 0.94, { mood: 'happy', head: 4 }),
  at(262, 92, cup, { scale: 1.02 }),
  ...say(['По каві', 'й далі'], 350, COFFEE),
];

export const STICKERS: readonly Sticker[] = [
  { id: 'going', text: 'Вже їду', art: going() },
  { id: 'write', text: 'Напиши, як доїдеш', art: write() },
  { id: 'five', text: "П'ять хвилин", art: five() },
  { id: 'border', text: 'Ми на кордоні. І досі на кордоні', art: border() },
  { id: 'kettle', text: 'Чайник уже гріється', art: boil() },
  { id: 'bag', text: 'Торбу беремо', art: bag() },
  { id: 'passport', text: 'Паспорт? Перевірено всьоме', art: checked() },
  { id: 'sit', text: 'Посидьмо хвилинку', art: sit() },
  { id: 'coffee', text: 'По каві й далі', art: coffee() },
  { id: 'socket', text: 'Розетка є?', art: socket() },
  { id: 'food', text: 'Що ти там їси?', art: food() },
  { id: 'bus', text: 'Зате в правильний бік', art: bus() },
  { id: 'dawn', text: 'Світає', art: dawn() },
  { id: 'signal', text: 'Тут уже ловить', art: signal() },
  { id: 'arrived', text: 'Доїхали!', art: arrived() },
  { id: 'home', text: 'З поверненням!', art: home() },
];
