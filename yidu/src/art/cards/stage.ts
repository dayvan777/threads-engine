import { type Style, styleOf } from '@/data/embroidery';
import { dark, light, type SceneColors, type Verdict } from '@/theme/tokens';
import { FONT } from '@/theme/type';
import { type LogoColors, LOGO, logoArt } from '../logo';
import { hem, rushnyk } from '../rushnyk';
import { cloudArt, hills, LAND, sewButton } from '../scene';
import { type Art, at } from '../shape';
import { cross, ROWS, stitchFit, stitchText } from '../stitch';
import { type Pose, STORK, storkArt } from '../stork';
import { THREAD as C } from '../thread';
import { block, fitSize, wordWidth } from '../words';

export type Box = { x: number; y: number; width: number; height: number };
/** Як шар з'являється на екрані підсумків. На картинці всі шари просто лежать один на одному. */
export type Move = 'still' | 'rise' | 'drop' | 'pop' | 'sew';
export type Layer = {
  art: Art[];
  box: Box;
  move: Move;
  /** Лелека в цьому шарі. На екрані замість малюнка стає живий. */
  bird?: { k: number; pose: Pose; flip: boolean };
};

export type CardShape = 'story' | 'square' | 'sticker' | 'wall';
/** Небо кольору відповіді, полотно зі своєю вишивкою, ніч, а в «Плюсі» ще зима й вечір. */
export type CardLook = 'sky' | 'cloth' | 'night' | 'snow' | 'dusk';

export type Card = {
  width: number;
  height: number;
  layers: Layer[];
  /** Те саме словами: для VoiceOver і для тексту, який іде разом із картинкою. */
  spoken: string;
};
export const flatCard = (card: Card): Art[] => card.layers.flatMap((l) => l.art);

export const SIZE: Record<Exclude<CardShape, 'sticker'>, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  /** Екран iPhone: 1290 на 2796. */
  wall: { width: 1080, height: 2341 },
};
export const W = 1080;
/** Поля. Згори й знизу сторіс Instagram кладе свої кнопки, туди важливе не пишемо. */
export const PAD = 80;
export const ROOM = W - PAD * 2;

type Thread = { thread: string; threadBack: string; under: string };
export type Ground = Thread & { bg: string; ink: string; sub: string; logo: LogoColors };

const DARK_SEAM = '#9A6A05';
const YELLOW_LOGO: LogoColors = {
  face: C.yellow,
  edge: C.yellowEdge,
  seam: DARK_SEAM,
  button: C.white,
  buttonEdge: C.whiteEdge,
  thread: C.blue,
};
const BLUE_LOGO: LogoColors = {
  face: '#2567DE',
  edge: '#1948A3',
  seam: '#B9D1FF',
  button: C.yellow,
  buttonEdge: C.yellowEdge,
  thread: C.white,
};

/** Чорнило по полотну. */
export const INK = '#2A2320';
export const INK_SUB = '#5A4D40';

export const skyGround = (state: Verdict, night = false): Ground => {
  const theme = night ? dark : light;
  const { bg, ink, sub } = theme.field[state];
  const { thread, threadBack, under } = theme.scene[state];
  return {
    bg: night ? '#101B38' : bg,
    ink,
    sub,
    thread,
    threadBack,
    under,
    logo: state === 'warn' && !night ? { ...BLUE_LOGO, face: '#3A1B3F', edge: '#210D25', seam: '#A77FA9' } : YELLOW_LOGO,
  };
};

/** Зима: снігові пагорби й блідий ранок. */
const SNOW: SceneColors = {
  ...light.scene.go,
  thread: '#1D55B8',
  threadBack: '#7DA3EA',
  under: '#B4C9E4',
  sun: '#FFE08A',
  sunEdge: '#E3B544',
  far: '#BFD3EE',
  farEdge: '#9DB7DA',
  farSeam: '#F4F9FF',
  mid: '#E4EEFA',
  midEdge: '#BCD0E8',
  midSeam: '#8FAED4',
  near: '#FFFFFF',
  nearEdge: '#CBDAEC',
  nearSeam: '#9CB6D6',
  tree: '#1F6A4A',
  treeEdge: '#134A32',
  cloudEdge: '#C3D3E8',
  road: '#33435F',
  roadEdge: '#212E45',
};

/** Краєвид і небо для вигляду картки. Небо «sky» має колір відповіді. */
export function weather(look: Exclude<CardLook, 'cloth'>, state: Verdict): { ground: Ground; scene: SceneColors } {
  if (look === 'snow')
    return {
      ground: {
        bg: '#D3E2F4',
        ink: '#161F30',
        sub: '#42536F',
        thread: SNOW.thread,
        threadBack: SNOW.threadBack,
        under: SNOW.under,
        logo: BLUE_LOGO,
      },
      scene: SNOW,
    };
  if (look === 'dusk')
    return {
      ground: { ...FELT.plum },
      scene: {
        ...light.scene.warn,
        sun: '#FF8A4C',
        cloud: '#B4557A',
        cloudEdge: '#7F3355',
        far: '#8C3B66',
        farEdge: '#6B2850',
        farSeam: '#D48BB2',
      },
    };
  const night = look === 'night';
  return { ground: skyGround(state, night), scene: (night ? dark : light).scene[state] };
}

const mix = (hex: string, other: string, k: number) => {
  const part = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(part(hex, i) * (1 - k) + part(other, i) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

/** Полотно рушника. Білим по білому число не прочитати, тож там нитка золотава. */
export const clothGround = (style: Style): Ground => {
  const thread = style.stitching === 'relief' ? '#8C6A3A' : style.main[0];
  const face = thread;
  return {
    bg: style.cloth,
    ink: INK,
    sub: INK_SUB,
    thread,
    threadBack: mix(thread, style.cloth, 0.42),
    under: mix(style.cloth, '#5A4020', 0.2),
    logo: {
      face,
      edge: mix(face, '#000000', 0.32),
      seam: mix(face, '#FFFFFF', 0.6),
      button: C.yellow,
      buttonEdge: C.yellowEdge,
      thread: C.navy,
    },
  };
};

/** Тло кольору нитки: на ньому світлий рушник видно найкраще. */
export const threadGround = (style: Style): Ground => {
  const bg = mix(style.stitching === 'relief' ? '#8C6A3A' : style.main[0], '#1A1210', 0.22);
  return { ...FELT.navy, bg, ink: '#FFFFFF', sub: mix(bg, '#FFFFFF', 0.82), under: mix(bg, '#000000', 0.35) };
};

/** Кольорові тканини для сторінок підсумків: у кожної своя. */
export const FELT = {
  blue: skyGround('go'),
  yellow: { bg: '#FFCB3D', ink: '#161F30', sub: '#4B3A0A', thread: '#1D55B8', threadBack: '#7DA3EA', under: '#E3A71B', logo: BLUE_LOGO },
  green: { bg: '#23824A', ink: '#FFFFFF', sub: '#E3F7EA', thread: '#FFFFFF', threadBack: '#B7E6C8', under: '#165C32', logo: YELLOW_LOGO },
  red: { bg: '#C9342B', ink: '#FFFFFF', sub: '#FFF1ED', thread: '#FFFFFF', threadBack: '#FFC9BE', under: '#97201A', logo: YELLOW_LOGO },
  plum: { bg: '#4A1E4E', ink: '#FFFFFF', sub: '#F3D9EA', thread: '#FFC46B', threadBack: '#D98A3D', under: '#2C0F30', logo: YELLOW_LOGO },
  navy: { bg: '#16213C', ink: '#FFFFFF', sub: '#C9D6F2', thread: '#FFCB3D', threadBack: '#D7A53A', under: '#0A1124', logo: YELLOW_LOGO },
} satisfies Record<string, Ground>;

export const full = (width: number, height: number): Box => ({ x: 0, y: 0, width, height });
export const sheet = (color: string, { width, height }: { width: number; height: number }): Art => ({
  d: `M0 0H${width}V${height}H0Z`,
  fill: color,
});

/** Число хрестиком на свою ширину. */
export function number(
  text: string,
  x: number,
  y: number,
  room: { width: number; height: number },
  c: Thread,
  center = false,
): { layer: Layer; bottom: number; width: number } {
  const { cell } = stitchFit(text, room.width, room.height);
  const s = stitchText(text, cell);
  const lift = cell * 0.42;
  const left = center ? x + (room.width - s.width) / 2 : x;
  const art = [
    at(left, y, [
      { d: s.under, fill: c.under, opacity: 1 },
      at(0, -lift, [
        { d: s.under, fill: mix(c.threadBack, c.under, 0.18) },
        { d: s.back, stroke: c.threadBack, width: cell * 0.42 },
        { d: s.front, stroke: c.thread, width: cell * 0.42 },
      ]),
    ]),
  ];
  return {
    layer: { art, box: { x: left - 4, y: y - lift - 4, width: s.width + 8, height: ROWS * cell + lift + 8 }, move: 'sew' },
    bottom: y + ROWS * cell,
    width: s.width,
  };
}

type Text = {
  x?: number;
  y: number;
  size: number;
  color: string;
  font?: keyof typeof FONT;
  max?: number;
  anchor?: 'start' | 'middle' | 'end';
  leading?: number;
  move?: Move;
  /** Стискати в один рядок, а не переносити. */ one?: boolean;
};

/** Абзац шаром. `bottom`: базова лінія останнього рядка. */
export function text(
  value: string,
  { x = PAD, y, size, color, font = 'strong', max = ROOM, anchor, leading = font === 'display' ? 1.12 : 1.25, move = 'rise', one }: Text,
): { layer: Layer; bottom: number; size: number } {
  const own = one ? fitSize(value, FONT[font], size, max) : size;
  const b = block(value, { x, y, size: own, font: FONT[font], fill: color, anchor, max, leading });
  const left = anchor === 'middle' ? x - max / 2 : anchor === 'end' ? x - max : x;
  // Рамка тісна по ширині: на неї зважають зорі.
  const width = Math.max(...b.art.map((w) => wordWidth(w.text, FONT[font], own)));
  const shift = anchor === 'middle' ? (max - width) / 2 : anchor === 'end' ? max - width : 0;
  return {
    layer: { art: b.art, box: { x: left + shift - 12, y: y - own * 1.1, width: width + 24, height: b.bottom - y + own * 1.5 }, move },
    bottom: b.bottom,
    size: own,
  };
}

/** Підпис унизу: назва застосунку й одне речення про нього. */
export function sign(c: Ground, y: number, height: number, tagline: readonly string[], ink = c.ink): Layer {
  const k = height / LOGO.height;
  const width = LOGO.width * k;
  const size = Math.round(height * 0.27);
  return {
    art: [
      at(PAD, y, [at(-LOGO.x, -LOGO.y, logoArt(c.logo))], { scale: k }),
      ...tagline.map((row, i): Art => ({
        text: row,
        x: PAD + width + height * 0.28,
        y: y + height * 0.42 + i * size * 1.25,
        size,
        font: FONT.strong,
        fill: ink,
      })),
    ],
    box: { x: PAD - 6, y: y - 6, width: W - PAD * 2 + 12, height: height + 12 },
    move: 'still',
  };
}

/** Лелека ногами на `ground`. */
export function stork(x: number, ground: number, k: number, pose: Pose = {}, move: Move = 'pop', flip = false): Layer {
  return {
    art: [at(x, ground - STORK.ground * k, storkArt(pose), { scale: k, flip })],
    box: {
      x: flip ? x - (STORK.width + STORK.x) * k : x + STORK.x * k,
      y: ground - (STORK.ground - STORK.y) * k,
      width: STORK.width * k,
      height: STORK.height * k,
    },
    move,
    bird: { k, pose, flip },
  };
}

const LAND_K = 2.7;
/** Краєвид на всю ширину картки: низ пагорбів стоїть на `road`. */
export function land(c: SceneColors, road: number, height: number, sun: number, shift = 0): Layer {
  const { far, mid, near } = hills(c, W / LAND_K + shift);
  const top = road - LAND * LAND_K;
  return {
    art: [
      at(W - 210, top + 150 + (1 - sun) * 210, sewButton(78, { face: c.sun, edge: c.sunEdge })),
      at(W - 420, top + 96, cloudArt(c), { scale: 1.75 }),
      at(-shift * LAND_K, top, [...far.kids, ...mid.kids, ...near.kids], {
        scale: LAND_K,
        clip: `M${shift} -60H${shift + W / LAND_K}V${LAND}H${shift}Z`,
      }),
      { d: `M0 ${road}H${W}V${height}H0Z`, fill: c.road },
      { d: `M0 ${road}H${W}`, stroke: c.roadEdge, width: 8 },
    ],
    box: full(W, height),
    move: 'still',
  };
}

/** Смуга вишивки на всю ширину: беремо верхню смугу рушника цього стилю. */
export function band(style: Style, y: number, cell: number, days = 6, width = W): { layer: Layer; height: number } {
  const [strip] = rushnyk([{ id: `${days}`, code: 'PL', days, label: '' }], style, { width: width + cell * 4, cell, margin: 0 }).bands;
  const height = strip.textY - strip.y - 17 - cell * 0.5;
  return {
    layer: {
      art: [at((W - width) / 2 - cell * 2, y, strip.art, { clip: `M${cell * 2} -10H${width + cell * 2}V${height + 10}H${cell * 2}Z` })],
      box: { x: 0, y, width: W, height },
      move: 'still',
    },
    height,
  };
}

/** Зубці й торочка внизу. */
export const fringe = (style: Style, y: number, cell: number): { layer: Layer; height: number } => {
  const h = hem(style, W, cell);
  return { layer: { art: [at(0, y, h.art)], box: { x: 0, y, width: W, height: h.height }, move: 'still' }, height: h.height };
};

/** Зорі хрестиками: завжди на тих самих місцях і ніколи поверх написів. */
export function stars(height: number, count: number, avoid: readonly Layer[] = [], color = '#FFE7A3'): Art[] {
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const boxes = avoid.filter((l) => l.move !== 'still' || l.box.height < 200).map((l) => l.box);
  return Array.from({ length: count }, () => ({ size: 9 + next() * 13, x: next() * W, y: next() * height, light: 0.3 + next() * 0.6 }))
    .filter(
      ({ x, y, size }) => !boxes.some((b) => x + size > b.x - 8 && x < b.x + b.width + 8 && y + size > b.y - 8 && y < b.y + b.height + 8),
    )
    .map(({ size, x, y, light }) => {
      const { back, front } = cross(x, y, size);
      return { d: back + front, stroke: color, width: size * 0.26, opacity: light };
    });
}
/** Нічне небо кладемо останнім, коли вже відомо, де написи, але під усе інше. */
export const night = (layers: Layer[], height: number, count: number): Layer[] => {
  const [ground, ...rest] = layers;
  return [{ ...ground, art: [...ground.art, ...stars(height, count, rest)] }, ...rest];
};

export const styleFor = (id: string): Style => styleOf(id as Style['id']);
