import { styleOf, type StyleId } from '@/data/embroidery';
import { MOTIFS } from '@/data/motifs';
import { type LogoColors, YI } from './logo';
import { sew } from './rushnyk';
import { sewButton } from './scene';
import { type Art, at, felt } from './shape';
import { cross } from './stitch';
import { circle, storkEye, storkParts } from './stork';
import { THREAD as C } from './thread';

/** Поле іконки. Кути зрізає iOS, тому малюнок іде до самого краю. */
export const ICON = { x: 0, y: 0, width: 1024, height: 1024 } as const;

export type IconKind = 'letter' | 'klek' | 'cloth' | 'sunflower' | 'bag' | 'road' | 'bus' | 'tea';

const n = (v: number) => Math.round(v * 10) / 10;
const ground = (fill: string): Art => ({ d: 'M0 0H1024V1024H0Z', fill });

/** Білий шов уздовж краю: іконка теж те, що натискають. */
const HEM = 'M300 58H724C880 58 966 144 966 300V724C966 880 880 966 724 966H300C144 966 58 880 58 724V300C58 144 144 58 300 58Z';
const hem = (stroke: string, opacity = 1): Art => ({ d: HEM, stroke, width: 11, dash: [36, 27], cap: 'butt', opacity });

/** Та сама «Ї», що й у назві, але ґудзики більші: їх має бути видно і в шістдесят точок. */
function letter({ button, buttonEdge, thread, ...c }: LogoColors, k: number, thick = 36): Art {
  const dot = (x: number) => at(x, -934, sewButton(132, { face: button, edge: buttonEdge, hole: buttonEdge, thread, thick: thick * 0.7 }));
  // Від верху ґудзиків до бокового краю літери.
  const [top, bottom] = [-1066, thick];
  return at(
    n(512 - 330.5 * k),
    n(512 - ((top + bottom) / 2) * k),
    [...felt(YI, { fill: c.face, edge: c.edge, seam: c.seam, inset: 32, width: 11, dash: [42, 31], thick }), dot(186), dot(475)],
    { scale: k },
  );
}

const BLUE = '#2567DE';
const LETTER: LogoColors = {
  face: C.white,
  edge: '#1746A0',
  seam: '#8FB2F2',
  button: C.yellow,
  buttonEdge: C.yellowEdge,
  thread: '#1D55B8',
};
const SIZE = 0.68;

/** Темний вигляд: тло малює сама iOS, тому тут лише літера. */
export const letterDark = (): Art[] => [letter({ ...LETTER, face: '#E7EDF8', edge: '#6F7FA0' }, SIZE)];
/** Тонований вигляд: сірі відтінки на чорному, колір додає iOS. */
export const letterTinted = (): Art[] => [
  ground('#000000'),
  hem('#5C5C5C'),
  letter({ face: '#D6D6D6', edge: '#6A6A6A', seam: '#8E8E8E', button: C.white, buttonEdge: '#8A8A8A', thread: '#5C5C5C' }, SIZE),
];
/** Найменша: вкладка браузера, шістнадцять точок. Без шва, літера на все поле. */
export const letterTiny = (): Art[] => [
  { d: 'M230 0H794C940 0 1024 84 1024 230V794C1024 940 940 1024 794 1024H230C84 1024 0 940 0 794V230C0 84 84 0 230 0Z', fill: BLUE },
  letter({ ...LETTER, seam: C.white, thread: C.yellowEdge }, 0.84),
];

const icons: Record<Exclude<IconKind, 'cloth'>, () => Art[]> = {
  letter: () => [ground(BLUE), hem('#7FA9F5'), letter(LETTER, SIZE)],
  klek: () => {
    // Голова й шия на весь зріст, а на шиї хустка: тепло в дорогу.
    const white = { fill: C.white, edge: C.whiteEdge, seam: C.whiteSeam, inset: 6 };
    const shawl = { fill: C.yellow, edge: C.yellowEdge, seam: '#9A6A05', inset: 4.4, width: 2, dash: [7, 5.4], thick: 4 };
    return [
      ground('#23824A'),
      at(
        -462,
        70,
        [
          ...felt('M148 84H206V240H148Z', { ...white, thick: 0 }),
          { d: 'M206 84H211V240H206Z', fill: C.whiteEdge },
          storkParts.beakLower,
          storkParts.beakUpper,
          storkParts.skull,
          storkEye('ok'),
          ...felt('M150 146L176 150L163 206L136 196Z', shawl),
          ...felt(
            'M139 124C139 118 143 115 149 116C168 121 190 121 206 116C212 115 217 118 217 124V140C217 147 213 151 206 152C188 156 168 156 149 152C142 151 139 147 139 140Z',
            shawl,
          ),
        ],
        { scale: 4.8 },
      ),
    ];
  },
  sunflower: () => {
    const petal = 'M0 -190C74 -262 74 -372 0 -470C-74 -372 -74 -262 0 -190Z';
    const ring = (count: number, turn: number, scale: number, fill: string, edge: string): Art[] =>
      Array.from({ length: count }, (_, i) =>
        at(512, 512, felt(petal, { fill, edge, seam: '#B97C06', inset: 17, width: 7, dash: [22, 17], thick: 12, seamOpacity: 0.7 }), {
          rotate: n(turn + (360 / count) * i),
          scale,
        }),
      );
    return [
      ground('#1E7A45'),
      ...ring(12, 15, 1.06, '#F0AE1C', '#B97C06'),
      ...ring(12, 0, 0.94, C.yellow, C.yellowEdge),
      at(512, 512, sewButton(212, { face: '#7A4420', edge: '#4E2910', hole: '#331A09', thread: '#FFD98A', thick: 20 })),
    ];
  },
  bag: () => {
    const lines: Art[] = Array.from({ length: 6 }, (_, i): Art[] => [
      { d: `M${100 + i * 165} -10V1034`, stroke: i % 2 ? C.redDeep : C.blue, width: 74, cap: 'butt', opacity: 0.88 },
      { d: `M-10 ${60 + i * 165}H1034`, stroke: i % 2 ? C.redDeep : C.blue, width: 74, cap: 'butt', opacity: 0.5 },
    ]).flat();
    return [
      ground('#F4F7FC'),
      ...lines,
      { d: 'M-10 330H1034', stroke: '#26324A', width: 120, cap: 'butt' },
      { d: 'M-10 330H1034', stroke: C.yellow, width: 64, dash: [30, 26], cap: 'butt' },
      { d: 'M-10 330H1034', stroke: '#26324A', width: 12, cap: 'butt' },
      at(640, 330, [
        ...felt('M-92 -84H92C104 -84 112 -76 112 -64V64C112 76 104 84 92 84H-92C-104 84 -112 76 -112 64V-64C-112 -76 -104 -84 -92 -84Z', {
          fill: C.yellow,
          edge: C.yellowEdge,
          seam: '#9A6A05',
          inset: 20,
          width: 9,
          dash: [26, 20],
          thick: 18,
        }),
        ...felt('M-52 60H52L74 372C76 398 58 416 34 416H-34C-58 416 -76 398 -74 372Z', {
          fill: C.navy,
          edge: C.navyEdge,
          seam: '#8FA0BF',
          inset: 20,
          width: 9,
          dash: [26, 20],
          thick: 18,
        }),
        ...sewButton(34, { face: C.white, edge: C.whiteEdge, thread: C.blue, thick: 8 }),
      ]),
    ];
  },
  road: () => {
    const dash = (y: number, h: number, w0: number, w1: number): Art => ({
      d: `M${512 - w0} ${y}H${512 + w0}L${512 + w1} ${y + h}H${512 - w1}Z`,
      fill: C.white,
    });
    return [
      ground('#4A1E4E'),
      at(512, 452, sewButton(236, { face: '#FF9A3D', edge: '#C9581B', hole: '#8E3A12', thread: '#FFE2B8', thick: 0 })),
      ...felt('M-40 560C150 440 300 470 470 540C640 610 830 470 1064 520V1080H-40Z', {
        fill: '#8C3B66',
        edge: '#6B2850',
        seam: '#E39AC3',
        inset: 26,
        width: 10,
        dash: [34, 26],
        thick: 0,
      }),
      ...felt('M-40 690C180 610 340 640 520 650C700 660 860 620 1064 690V1080H-40Z', {
        fill: '#D9552F',
        edge: '#A83B1B',
        seam: '#FFC2A3',
        inset: 26,
        width: 10,
        dash: [34, 26],
        thick: 0,
      }),
      { d: 'M452 640H572L950 1040H74Z', fill: '#2B2036' },
      dash(668, 40, 9, 12),
      dash(742, 64, 15, 22),
      dash(850, 120, 27, 42),
    ];
  },
  bus: () => {
    const star = (x: number, y: number, size: number): Art => {
      const { back, front } = cross(x, y, size);
      return { d: back + front, stroke: '#FFE7A3', width: size * 0.26 };
    };
    return [
      ground('#131D38'),
      ...[
        [92, 120, 44],
        [206, 250, 28],
        [850, 96, 34],
        [930, 262, 46],
        [70, 470, 26],
        [905, 520, 28],
      ].map(([x, y, s]) => star(x, y, s)),
      { d: 'M0 880H1024V1024H0Z', fill: '#2A3552' },
      { d: 'M270 720L-30 1024H470Z', fill: '#FFE9AE', opacity: 0.26 },
      { d: 'M754 720L554 1024H1054Z', fill: '#FFE9AE', opacity: 0.26 },
      ...felt('M250 836H362V930C362 944 352 954 338 954H274C260 954 250 944 250 930Z', { fill: C.navy, edge: C.navyEdge, thick: 0 }),
      ...felt('M662 836H774V930C774 944 764 954 750 954H686C672 954 662 944 662 930Z', { fill: C.navy, edge: C.navyEdge, thick: 0 }),
      ...felt('M112 380H176V560C176 578 164 590 148 590H140C124 590 112 578 112 560Z', { fill: C.red, edge: C.redEdge, thick: 14 }),
      ...felt('M848 380H912V560C912 578 900 590 884 590H876C860 590 848 578 848 560Z', { fill: C.red, edge: C.redEdge, thick: 14 }),
      ...felt('M286 148H738C806 148 848 190 848 258V800C848 838 824 862 786 862H238C200 862 176 838 176 800V258C176 190 218 148 286 148Z', {
        fill: C.yellow,
        edge: C.yellowEdge,
        seam: '#9A6A05',
        inset: 24,
        width: 10,
        dash: [32, 24],
        thick: 30,
      }),
      ...felt('M262 300H762C784 300 798 314 798 336V560C798 582 784 596 762 596H262C240 596 226 582 226 560V336C226 314 240 300 262 300Z', {
        fill: '#24365F',
        edge: '#C98F0D',
        thick: 0,
      }),
      { d: 'M300 560L430 336M392 560L522 336', stroke: '#5E7CB8', width: 26, cap: 'butt' },
      { d: 'M512 300V596', stroke: C.yellow, width: 22, cap: 'butt' },
      { d: 'M330 224H694', stroke: '#24365F', width: 62 },
      { d: 'M344 224H684', stroke: C.yellow, width: 16, dash: [16, 30] },
      at(290, 712, sewButton(78, { face: C.white, edge: '#C98F0D', hole: '#8E9BB3', thread: C.yellow, thick: 14 })),
      at(734, 712, sewButton(78, { face: C.white, edge: '#C98F0D', hole: '#8E9BB3', thread: C.yellow, thick: 14 })),
      { d: 'M420 700H604M420 744H604', stroke: '#9A6A05', width: 18 },
    ];
  },
  tea: () => {
    const cut = (x: number): Art[] => [
      { d: `M${x} 640L${x + 58} 716L${x} 792L${x - 58} 716Z`, fill: '#9A4210' },
      { d: circle(x, 716, 17), fill: '#E9F0FA' },
    ];
    return [
      ground('#B9302A'),
      { d: 'M-20 836H1044V1044H-20Z', fill: C.white },
      { d: 'M0 884H1024', stroke: C.red, width: 16, dash: [44, 33], cap: 'butt' },
      { d: 'M612 430L722 156', stroke: '#8E9BB3', width: 30 },
      at(
        742,
        106,
        felt('M0 -62C24 -62 34 -34 26 2C20 30 10 58 -4 64C-18 58 -26 30 -26 2C-28 -34 -22 -62 0 -62Z', {
          fill: '#E3EAF5',
          edge: '#8E9BB3',
          thick: 10,
        }),
        { rotate: 21 },
      ),
      { d: 'M296 196H684L664 860H316Z', fill: '#EAF2FF' },
      { d: 'M299 306H681L664 860H316Z', fill: '#C65B1C' },
      { d: 'M299 306H681L680 350H300Z', fill: '#E88A3C' },
      at(
        306,
        216,
        [
          { d: circle(0, 10, 116), fill: '#D59A12' },
          { d: circle(0, 0, 116), fill: C.yellow },
          { d: circle(0, 0, 90), fill: '#FFF1B8' },
          { d: 'M0 -80V80M-69 -40L69 40M-69 40L69 -40', stroke: C.yellow, width: 13 },
        ],
        { rotate: -8 },
      ),
      { d: 'M676 566C894 520 894 830 664 806', stroke: '#8E9BB3', width: 56 },
      { d: 'M676 556C884 512 884 820 664 796', stroke: '#D5DEEC', width: 42 },
      ...felt('M284 556H696L678 860C676 886 660 900 634 900H346C320 900 304 886 302 860Z', { fill: '#C3CEDF', edge: '#8E9BB3', thick: 24 }),
      ...[368, 490, 612].flatMap(cut),
      { d: 'M296 596H684M308 850H672', stroke: C.white, width: 13, dash: [34, 26], cap: 'butt' },
    ];
  },
};

/** Вишивка свого краю на всю іконку: один великий мотив, решта йде за край. */
function clothIcon(id: StyleId): Art[] {
  const style = styleOf(id);
  const rows = MOTIFS[style.tall[0]];
  const cell = Math.round(Math.min(760 / rows.length, 800 / rows[0].length));
  const [w, h] = [rows[0].length * cell, rows.length * cell];
  const x = (1024 - w) / 2;
  const y = (1024 - h) / 2;
  const side = w + cell;
  // Білим по білому на іконці не розгледіти: полотно беремо темніше.
  const cloth = style.stitching === 'ground' ? style.main[0] : style.stitching === 'relief' ? '#B08F58' : style.cloth;
  return [ground(cloth), ...[-1, 0, 1].flatMap((i) => sew(rows, style, 0, cell, x + i * side, y))];
}

/** Іконка застосунку одним малюнком: екран, іконка в Xcode і картинки магазину малює той самий код. */
export const iconArt = (kind: IconKind, style: StyleId = 'naddnipro'): Art[] => (kind === 'cloth' ? clothIcon(style) : icons[kind]());
