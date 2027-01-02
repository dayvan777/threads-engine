/**
 * Малюнки віджета. Віджет iOS не вміє малювати контури, зате вміє писати текст будь-яким шрифтом і кольором,
 * тому scripts/build-stitch-font.py перетворює кожен малюнок на літери: одна літера це один шар одного кольору.
 *
 * Самі малюнки беремо з `src/art`, тож пагорби, автобус і Клек у віджеті ті самі, що й у застосунку.
 * Замість кольорів тут ролі: справжні підставляє skins.ts. У застосунок цей файл не потрапляє.
 */
import { BUS, busArt, carArt, GATE, gateArm, gatePost } from '@/art/icons';
import { TEA_BOX, teaArt } from '@/art/props';
import { crossPath } from '@/art/rushnyk';
import { cloudArt, hills, sewButton } from '@/art/scene';
import { type Art, at, isGroup, isWords } from '@/art/shape';
import { CELLS, cross } from '@/art/stitch';
import { type Mood, storkArt, storkEye, storkParts } from '@/art/stork';
import { STYLES } from '@/data/embroidery';
import { type Motif, MOTIFS } from '@/data/motifs';
import { light, type SceneColors } from '@/theme/tokens';

export type Drawing = {
  /** Поле малюнка. Його висота стає кеглем: написане розміром 40 має рівно 40 точок заввишки. */
  box: { x: number; y: number; width: number; height: number };
  art: readonly Art[];
};

/** Замість кольору сама назва ролі: `far`, `sunEdge`, `nearSeam`. */
const ROLE = Object.fromEntries(Object.keys(light.scene.go).map((key) => [key, key])) as SceneColors;

const land = hills(ROLE, 1280);
/** Самі пагорби й шви, без тополь, гнізд, зупинок і соняшників. */
const bare = (kids: readonly Art[]) => kids.filter((a) => !isGroup(a) || a.x === undefined);

/** Клек дивиться ліворуч, на число. Ока тут нема: воно міняється разом із настроєм. */
const KLEK = { x: 0, y: 0, width: 286, height: 312 } as const;
const facing = (art: readonly Art[]): Art => at(KLEK.width, 0, [at(-18, -32, art)], { flip: true });
const { legBack, legFront, body, beakLower, beakUpper, skull, wing } = storkParts;
const MOODS: Mood[] = ['ok', 'happy', 'worry', 'sleep'];

/** Усі фарби малюнка одним кольором тексту. */
const silhouette = (art: readonly Art[]): Art[] =>
  art.map((a) =>
    isGroup(a) ? { ...a, kids: silhouette(a.kids) } : isWords(a) ? a : { ...a, fill: a.fill && 'ink', stroke: a.stroke && 'ink' },
  );

const SUN = 27;
const STARS = [
  [140, 56, 4],
  [160, 66, 3],
  [146, 82, 3],
  [119, 92, 3],
  [184, 16, 3],
  [176, 60, 4],
  [190, 88, 3],
  [232, 76, 4],
  [270, 88, 3],
  [306, 72, 3],
  [338, 84, 4],
  [356, 70, 3],
  [386, 24, 4],
  [380, 60, 3],
] as const;

/** Кольорові малюнки: кожен розкладається на шари. */
export const PICTURES: Record<string, Drawing> = {
  /** Краєвид над дорогою: зупинка, тополі, гніздо, соняшники. Важливе ліворуч, бо малий віджет показує лише початок. */
  land: { box: { x: 330, y: 20, width: 880, height: 140 }, art: [...land.far.kids, ...land.mid.kids, ...land.near.kids] },
  /** Самі пагорби: перед ними біжить час черги. */
  field: {
    box: { x: 180, y: 42, width: 860, height: 122 },
    art: [...bare(land.far.kids), ...bare(land.mid.kids), ...bare(land.near.kids)],
  },
  sun: { box: { x: -SUN, y: -SUN, width: SUN * 2, height: SUN * 2 + 4 }, art: sewButton(SUN, { face: 'sun', edge: 'sunEdge' }) },
  cloud: { box: { x: -2, y: -4, width: 130, height: 66 }, art: cloudArt(ROLE) },
  klek: { box: KLEK, art: [facing([legBack, legFront, body, beakLower, beakUpper, skull, wing])] },
  ...Object.fromEntries(MOODS.map((mood) => [mood, { box: KLEK, art: [facing([storkEye(mood)])] }])),
  bus: { box: BUS, art: busArt },
  car: { box: BUS, art: carArt },
  /** Пішки: Клек сам іде до шлагбаума. */
  foot: { box: { x: 10, y: 30, width: 296, height: 316 }, art: storkArt({ mood: 'happy', legs: [-15, 16] }) },
  gate: { box: { x: 6, y: 36, width: 86, height: GATE.height - 38 }, art: [...gatePost, ...gateArm] },
  tea: { box: TEA_BOX, art: teaArt },
  /** Склянка, яку ще не випито: самий обрис. */
  cup: { box: TEA_BOX, art: silhouette(teaArt) },
  /** Зорі: хрестики там, де нема ні числа, ні тексту. */
  stars: {
    box: { x: 0, y: 0, width: 400, height: 100 },
    art: [{ d: STARS.map(([x, y, size]) => crossPath(['#'], '#', size, x, y)).join(''), stroke: 'star', width: 1.1 }],
  },
};

/** Проміжок між знаками, у клітинках. */
export const GAP = 2;
/** Під найширшу цифру: час у черзі не стрибає щосекунди. */
const WIDE = 17;

/**
 * Знаки вишитого числа. Звичайні цифри всі однієї ширини, як у годиннику. Літера `l` це та сама одиниця,
 * але вузька: нею пишемо числа, які не тікають, щоб «11» не розсипалось.
 */
const SIGNS = [
  ...Object.entries(CELLS).map(([ch, cells]) => ({ ch, cells, width: /\d/.test(ch) ? WIDE : cells[0].length })),
  { ch: 'l', cells: CELLS['1'], width: CELLS['1'][0].length },
];

/** Стежки одного знака: суцільна тканина, нижня нитка, верхня нитка. Кожна йде у свій шрифт. */
const threads = ({ ch, cells, width }: (typeof SIGNS)[number]) => {
  const shift = (width - cells[0].length) / 2;
  const out = { ch, width: width + GAP, under: '', back: '', front: '' };
  cells.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '#') return;
      const s = cross(x + shift, y, 1);
      out.under += s.under;
      out.back += s.back;
      out.front += s.front;
    }),
  );
  return out;
};

/** Лише обрис мотиву, як у сокальській вишивці. */
const outline = (rows: readonly string[]) =>
  rows.map((row, y) =>
    [...row]
      .map((c, x) => (c === '#' && [rows[y - 1]?.[x], rows[y + 1]?.[x], row[x - 1], row[x + 1]].every((n) => n === '#') ? '.' : c))
      .join(''),
  );

const used = [...new Set(STYLES.map((s) => s.tall[0]))].sort();
/** Смуга вишивки: `#` головна нитка, `o` друга, `|` самі контури. Рядком «ружа ружа ружа» пишеться край рушника. */
const PATTERNS = [
  ...used.flatMap((m: Motif) => [
    { id: `${m}#`, rows: MOTIFS[m], mark: '#' },
    { id: `${m}o`, rows: MOTIFS[m], mark: 'o' },
    { id: `${m}|`, rows: outline(MOTIFS[m]), mark: '#' },
  ]),
  { id: 'hem', rows: ['#'], mark: '#' },
];

/** Пара над склянкою: десять кадрів, по одному на кожну останню цифру секунд. Хвиля підіймається і замикається в коло. */
const STEAM = Array.from({ length: 10 }, (_, i) => {
  const strand = (x: number, low: number, high: number, shift: number) => {
    const wave = (y: number) => `${(x + 2.6 * Math.sin(((i + shift) / 10) * 2 * Math.PI + y / 4.4)).toFixed(1)} ${y}`;
    const step = (low - high) / 6;
    return `M${wave(low)}C${wave(low - step)} ${wave(low - 2 * step)} ${wave(low - 3 * step)}C${wave(low - 4 * step)} ${wave(low - 5 * step)} ${wave(high)}`;
  };
  return strand(9, 28, 9, 0) + strand(20, 28, 2, 1.4) + strand(31, 28, 11, 2.8);
});

/** Усе, з чого скрипт збирає шрифти. */
export const SHEET = {
  pictures: PICTURES,
  signs: SIGNS.map(threads),
  rows: CELLS['0'].length,
  thread: 0.42,
  patterns: PATTERNS,
  /** Кільце на заблокованому екрані: тридцять стібків, кожен за три дні. */
  ring: 30,
  /** Дев'яносто днів трьома рядами: три хрестики в кожній літері. */
  column: 3,
  steam: { paths: STEAM, width: 40, height: 30, stroke: 3 },
};
