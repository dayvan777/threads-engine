/**
 * Де що стоїть на віджеті й на таймері черги. Рахує тут, а малюють двоє: віджет iOS (days.tsx, queue.tsx)
 * і вітрина в застосунку (features/widgets/draw.ts). Код той самий, тож вітрина не може пообіцяти іншого.
 *
 * Віджет виконується окремо від застосунку й бачить лише текст своєї функції, тому тут немає жодного імпорту,
 * крім типів: scripts/build-widget-code.cjs вшиває цей файл у віджет рядком (place.json).
 *
 * Розміри для малого віджета 170×170, далі все множиться на `k`. Свого розміру віджет не знає, тому кожен шар
 * стоїть відносно найближчого краю, а не лівого верхнього кута.
 */
import type { Face, QueueProps, WidgetProps } from '../domain/widget';
import type { Verdict } from '../theme/tokens';
import type { Cloth, Mood, Skin, Skins } from './skins';

export type Look = 'road' | 'cloth' | 'night';
export type Family = 'systemSmall' | 'systemMedium' | 'accessoryCircular' | 'accessoryRectangular' | 'accessoryInline';

/** 0 лівий або верхній край, 0.5 середина, 1 правий або нижній. */
type Edge = 0 | 0.5 | 1;
type Spot = { ax: Edge; ay: Edge; x: number; y: number; fill: string; opacity?: number };
/** Рядок тексту або шар малюнка: одна літера шрифту YiduFelt. `y` це верх рядка. */
export type Sign = Spot & {
  kind: 'sign';
  text: string;
  font: string;
  size: number;
  /** Яким краєм рядок стоїть на своїй точці. */ align: Edge;
};
/** Клаптик. Без ширини чи висоти тягнеться до протилежного краю, `right` і `bottom` це поля з того боку. */
export type Patch = Spot & {
  kind: 'patch';
  w?: number;
  h?: number;
  right?: number;
  bottom?: number;
  radius?: number;
  /** Лише шов уздовж краю. */ seam?: boolean;
};
/** Час, який іде сам. */
export type Clock = Spot & {
  kind: 'clock';
  from: number;
  font: string;
  size: number;
  w: number;
  align: 0 | 1;
  /** Видно лише останню цифру: так парує чай. */ last?: boolean;
};
/** Смуга, яка заповнюється сама. */
export type Bar = Spot & { kind: 'bar'; from: number; to: number; right: number; h: number };
export type Layer = Sign | Patch | Clock | Bar;

export type Cell = { layers: Layer[]; radius?: number; /** Бік клаптика: видно товщину. */ edge?: string };
export type Scene = {
  sky: string;
  /** Рядки клаптиків. Звичайний віджет це один клаптик на все поле. */
  rows: Cell[][];
  pad?: number;
  gap?: number;
  /** Власний розмір, де система його не задає. */
  w?: number;
  h?: number;
  /** Що прочитає VoiceOver. Порожнє там, де це вже сказано поруч. */
  said: string;
  url: string;
};

/** Незмінне разом із людиною: чи є «Плюс», її вишивка, розмір екрана. */
export type Kit = {
  plus: boolean;
  cloth: Cloth;
  /** Малий віджет цього iPhone відносно 170 точок. */ k: number;
  /** Круглий на заблокованому екрані, у точках. */ lock: number;
};
export type DaysProps = WidgetProps & Kit;

export type DaysEnv = {
  family: Family;
  dark: boolean;
  /** Кольори дає сама система: заблокований екран, тонований початковий, StandBy. Лишаються число й слова. */
  plain: boolean;
  look: Look;
  /** «Чиї дні» з налаштування віджета: ім'я або вся родина. */
  who?: string;
};
export type QueueEnv = { dark: boolean; stale: boolean };
export type QueueScenes = Record<'banner' | 'watch' | 'lead' | 'trail' | 'leading' | 'trailing' | 'bottom', Scene>;

type Picture = [ratio: number, layers: ([ch: string, role: string] | [ch: string, role: string, opacity: number])[]];
export type Tables = {
  glyphs: { pictures: Record<string, Picture>; patterns: Record<string, [ch: string, rows: number, advance: number]>; ring: string };
  skins: Record<'light' | 'dark' | 'night', Skins>;
  island: Record<Verdict, Skin>;
  paper: Record<'light' | 'dark' | 'night', string>;
  cloth: Record<Mood, { thread: string; threadBack: string }>;
  clothInk: string;
  /** Ширини знаків, у частках розміру. */
  widths: { bold: Record<string, number>; text: Record<string, number> };
  family: string;
};

export function painter(t: Tables) {
  const BOLD = 'DINish-Bold';
  const TEXT = 'DINish-Medium';
  const FELT = 'YiduFelt';
  const ROAD = 30;
  const THREAD = 0.42;
  const RANK = { stop: 0, warn: 1, go: 2, neutral: 3 };

  const widthOf = (text: string, font: string, size: number) => {
    const table = font === BOLD ? t.widths.bold : t.widths.text;
    return [...text].reduce((sum, ch) => sum + (table[ch] ?? 0.55), 0) * size;
  };
  const wrap = (text: string, font: string, size: number, max: number) =>
    text.split(' ').reduce<string[]>((rows, word) => {
      const last = rows[rows.length - 1];
      if (last !== undefined && widthOf(`${last} ${word}`, font, size) <= max) return [...rows.slice(0, -1), `${last} ${word}`];
      return [...rows, word];
    }, []);

  type Place = { ax?: Edge; ay?: Edge; opacity?: number };
  /** Усе, чим малюємо, у кольорах однієї шкірки. Без шкірки лишається один колір системи. */
  const brush = (skin: Skin | null) => {
    const color = (role: string) => (skin ? (skin[role as `#${string}`] ?? role) : 'primary');
    const spot = ({ ax = 0, ay = 0, opacity }: Place, x: number, y: number, role: string): Spot => ({
      ax,
      ay,
      x,
      y,
      fill: color(role),
      ...(opacity === undefined || opacity === 1 ? {} : { opacity }),
    });

    const text = (
      words: string,
      x: number,
      y: number,
      size: number,
      role: string,
      { bold = true, max = 0, align = 0 as Edge, ...at }: Place & { bold?: boolean; max?: number; align?: Edge } = {},
    ): Layer[] => {
      if (!words) return [];
      const font = bold ? BOLD : TEXT;
      let line = words;
      // Дрібніше за 11 не читається: далі рядок коротшає, а не меншає.
      while (max && line.length > 2 && widthOf(line, font, Math.min(size, 11)) > max)
        line = `${line.replace('…', '').slice(0, -1).trimEnd()}…`;
      const fits = max ? Math.min(size, max / widthOf(line, font, 1)) : size;
      // Стиснутий рядок лишається посередині свого місця.
      return [
        {
          kind: 'sign',
          ...spot({ ...at, opacity: at.opacity ?? (!skin && role === 'sub' ? 0.7 : 1) }, x, y + (size - fits) * 0.63, role),
          text: line,
          font,
          size: fits,
          align,
        },
      ];
    };
    /** Малюнок цілком: `size` це його висота. */
    const picture = (name: string, x: number, y: number, size: number, { opacity = 1, ...at }: Place = {}): Layer[] =>
      t.glyphs.pictures[name][1].map(([ch, role, own = 1]) => ({
        kind: 'sign',
        ...spot({ ...at, opacity: own * opacity }, x, y, role),
        text: ch,
        font: FELT,
        size,
        align: 0,
      }));
    const glyph = (chars: string, x: number, y: number, size: number, role: string, at: Place & { align?: Edge } = {}): Layer => ({
      kind: 'sign',
      ...spot(at, x, y, role),
      text: chars,
      font: FELT,
      size,
      align: at.align ?? 0,
    });
    const patch = (
      x: number,
      y: number,
      role: string,
      { w, h, right, bottom, radius, seam, ...at }: Place & Partial<Pick<Patch, 'w' | 'h' | 'right' | 'bottom' | 'radius' | 'seam'>> = {},
    ): Layer => ({ kind: 'patch', ...spot(at, x, y, role), w, h, right, bottom, radius, seam });

    /** Число хрестиком: тінь на тканині, тканина, нижня і верхня нитка. */
    const stitched = (
      chars: string,
      x: number,
      y: number,
      cell: number,
      { align = 0 as Edge, ...at }: Place & { align?: Edge } = {},
    ): Layer[] => {
      const size = cell * 17;
      // Після останньої цифри лишаються дві порожні клітинки: зсуваємо, щоб число стояло рівно.
      const left = x + align * 2 * cell;
      const thread = (style: string, role: string, opacity: number, dy = 0): Layer => ({
        kind: 'sign',
        ...spot({ ...at, opacity }, left, y + dy, role),
        text: chars,
        font: `YiduStitch-${style}`,
        size,
        align,
      });
      return skin
        ? [
            thread('Cloth', 'under', 1, cell * THREAD),
            thread('Cloth', 'threadBack', 0.7),
            thread('Back', 'threadBack', 1),
            thread('Front', 'thread', 1),
          ]
        : [thread('Cloth', 'thread', 0.45), thread('Back', 'thread', 0.8), thread('Front', 'thread', 1)];
    };
    return { text, picture, glyph, patch, stitched, color };
  };
  type Brush = ReturnType<typeof brush>;

  /** Вузька одиниця: нею пишемо числа, які не тікають. */
  const still = (number: string) => number.replace(/1/g, 'l');
  const cellsOf = (chars: string) => [...chars].reduce((sum, ch) => sum + (ch === 'l' ? 15 : ch === ':' ? 6 : 19), -2);
  /** Розмір клітинки не залежить від самих цифр, лише від їх кількості: опівночі число не підстрибує. */
  const cellFor = (number: string, max: number, room: number) => Math.min(max, room / (Math.max(2, number.length) * 19 - 2));

  const klekFor = { go: 'happy', warn: 'ok', stop: 'worry', neutral: 'ok' };
  /** Середина сонця: опускається разом із днями і в нуль ховається за пагорби. Крива та сама, що й у застосунку. */
  const sunAt = (left: number) => 98 - Math.min(1, Math.max(0, left / 90)) ** 0.3 * 53;
  const klek = (b: Brush, mood: string, x: number, bottom: number, size: number, at: Place): Layer[] => [
    ...b.picture('klek', x, bottom - size, size, at),
    ...b.picture(mood, x, bottom - size, size, at),
  ];
  const road = (b: Brush, h = ROAD): Layer[] => [
    b.patch(0, -h, 'road', { ay: 1, right: 0, h }),
    b.patch(0, -h - 0.7, 'roadEdge', { ay: 1, right: 0, h: 1.4 }),
  ];
  /** Дев'яносто днів хрестиками: вишиті вже використано. */
  const strip = (b: Brush, used: number, x: number, y: number, cell: number, at: Place = {}): Layer[] => {
    const sewn = Array.from({ length: 30 }, (_, i) => Math.min(3, Math.max(0, used - i * 3)));
    return [
      b.glyph(sewn.map((n) => 'abcd'[n]).join(''), x, y, cell * 3, 'strip', { ...at, opacity: 0.55 }),
      b.glyph(sewn.join(''), x, y, cell * 3, 'stripUsed', at),
    ];
  };

  const one = (layers: Layer[]): Cell[][] => [[{ layers }]];
  const say = (f: Face) => [f.name, f.headline, f.number, f.line].filter(Boolean).join(' ');

  // ─── Одна людина ──────────────────────────────────────────────────────

  /** Число з підписами: угорі ліворуч на кожному вигляді. */
  const answer = (b: Brush, f: Face, { top = 11, cell = 2.95, room = 110 } = {}): Layer[] => {
    const number = still(f.number);
    return f.name
      ? [
          ...b.text(f.name, 14, top - 1, 14, 'ink', { max: 142 }),
          ...b.text(f.headline, 14, top + 15, 13, 'sub', { bold: false, max: 114 }),
          ...b.stitched(number, 14, top + 34, cellFor(number, cell * 0.89, room)),
        ]
      : [...b.text(f.headline, 14, top, 14, 'ink', { max: 142 }), ...b.stitched(number, 14, top + 21, cellFor(number, cell, room))];
  };

  const next = (b: Brush, f: Face, h: number): Layer[] =>
    f.next
      ? [
          b.patch(196, 17, 'chipEdge', { right: 14, h, radius: 14 }),
          b.patch(196, 14, 'chip', { right: 14, h, radius: 14 }),
          b.patch(200, 18, 'farSeam', { right: 18, h: h - 8, radius: 10, seam: true }),
          ...b.text(f.next.title, 208, 20, 16, 'ink', { max: 130 }),
          ...b.text(f.next.line, 208, 39, 13, 'sub', { bold: false, max: 130 }),
        ]
      : [...b.text(`Використано ${f.used} з 90`, 196, 11, 14, 'ink', { max: 152 }), ...strip(b, f.used, 196, 35, 4.9)];

  /** Клаптикова дорога: сонце-ґудзик, пагорби, Клек, дорога. */
  const road1 = (skin: Skin, f: Face, wide: boolean, isNight: boolean): Layer[] => {
    const b = brush(skin);
    const asleep = isNight || f.headline.startsWith('Давно');
    const mood = asleep ? 'sleep' : klekFor[f.state];
    const lone = f.state === 'neutral';
    // Коли Клек стоїть сам, краєвид зсунуто, щоб гніздо було поруч, а не в нього за головою.
    const land = b.picture('land', lone && !wide ? -62 : 0, -ROAD - 64, 66, { ay: 1 });
    const stars = isNight ? b.picture('stars', 0, 0, 100) : [];
    if (lone) {
      const words = wrap(f.headline, BOLD, 17, wide ? 200 : 120);
      return [
        ...b.picture('sun', wide ? -96 : -46, 14, 32, { ax: 1 }),
        ...stars,
        ...land,
        ...road(b),
        ...(wide ? klek(b, mood, 154, -ROAD + 6, 72, { ay: 1 }) : klek(b, mood, -72, -ROAD + 6, 72, { ax: 1, ay: 1 })),
        ...words.flatMap((row, i) => b.text(row, 14, 12 + i * 20, 17, 'ink')),
        ...b.text(f.line, 14, -ROAD + 6, 14, 'onRoad', { ay: 1 }),
      ];
    }
    return [
      ...stars,
      ...(wide ? b.picture('sun', 141, sunAt(f.left) - 16, 33) : b.picture('sun', -40.5, sunAt(f.left) - 16, 33, { ax: 1 })),
      ...land,
      ...road(b),
      ...(wide ? klek(b, mood, 131, -ROAD + 5.5, 45, { ay: 1 }) : klek(b, mood, -45, -ROAD + 5.5, 46.8, { ax: 1, ay: 1 })),
      ...(wide ? [...b.picture('bus', -62, -36, 34, { ax: 1, ay: 1 }), ...next(b, f, 48)] : []),
      ...answer(b, f),
      ...b.text(f.line, 14, -ROAD + 6, 14, 'onRoad', { ay: 1, max: wide ? 230 : 142 }),
    ];
  };

  /** Смуга вишивки вздовж нижнього краю, `h` це висота самого візерунка. */
  const band = (b: Brush, c: Cloth, h: number, bottom: number): Layer[] => {
    const top = -bottom - h;
    const sew = (id: string, role: string, dx = 0, dy = 0): Layer[] => {
      const pattern = t.glyphs.patterns[id];
      if (!pattern) return [];
      const [ch, , advance] = pattern;
      // Візерунок іде від краю до краю, як на рушнику, і починається посеред мотиву.
      return [b.glyph(ch.repeat(Math.ceil(420 / (advance * h)) + 1), -advance * h * 0.5 + dx, top + dy, h, role, { ay: 1 })];
    };
    const hem = (y: number) => b.glyph(t.glyphs.patterns.hem[0].repeat(90), 0, y, 2.6, 'main', { ay: 1 });
    const ground = c.stitching === 'ground';
    return [
      ...(ground ? [b.patch(0, top - 5, 'main', { ay: 1, right: 0, h: h + 10 })] : [hem(top - 6), hem(-bottom + 4)]),
      ...(c.stitching === 'relief' ? [...sew(`${c.motif}#`, 'shade', 0.7, 0.9), ...sew(`${c.motif}o`, 'shade', 0.5, 0.7)] : []),
      ...sew(`${c.motif}${c.stitching === 'outline' ? '|' : '#'}`, ground ? 'sky' : 'main'),
      ...sew(`${c.motif}o`, 'second'),
    ];
  };

  /** Рушник із твоєю вишивкою: число на полотні, знизу смуга візерунка. */
  const cloth1 = (skin: Skin, c: Cloth, f: Face, wide: boolean): Layer[] => {
    const b = brush(skin);
    const pattern = band(b, c, 44, 12);
    if (f.state === 'neutral')
      return [
        ...pattern,
        ...wrap(f.headline, BOLD, 17, wide ? 300 : 142).flatMap((row, i) => b.text(row, 14, 12 + i * 20, 17, 'ink')),
        ...b.text(f.line, 14, wide ? 36 : 56, 14, 'sub', { bold: false }),
      ];
    return [
      ...pattern,
      ...answer(b, f, f.name ? { top: 8, cell: 2.7, room: 130 } : { top: 10, cell: 2.9, room: 130 }),
      ...b.text(f.line, 14, 84, 14, 'ink', { max: 142 }),
      ...(wide ? next(b, f, 48) : []),
    ];
  };

  /** Без кольорів: число, слова і смужка днів. */
  const plain1 = (f: Face, wide: boolean): Layer[] => {
    const b = brush(null);
    if (!f.number)
      return [
        ...wrap(f.headline, BOLD, 17, wide ? 300 : 142).flatMap((row, i) => b.text(row, 14, 12 + i * 20, 17, 'ink')),
        ...b.text(f.line, 14, -30, 14, 'sub', { ay: 1, bold: false }),
      ];
    return [
      ...answer(b, f, { room: 142 }),
      ...b.text(f.line, 14, -52, 14, 'ink', { ay: 1, max: 142 }),
      ...strip(b, f.used, 14, -28, 4.7, { ay: 1 }),
      ...(wide && f.next
        ? [...b.text(f.next.title, 196, 10, 16, 'ink', { max: 150 }), ...b.text(f.next.line, 196, 30, 13, 'sub', { bold: false, max: 150 })]
        : []),
      ...(wide ? b.text(`Використано ${f.used} з 90`, 196, -52, 14, 'ink', { ay: 1, max: 150 }) : []),
    ];
  };

  // ─── Уся родина ───────────────────────────────────────────────────────

  /** Хто вміщається. Коли людей більше, першими стоять ті, в кого днів найменше. */
  const crowd = (people: Face[], places: number): { shown: Face[]; more: number } => {
    if (people.length <= places) return { shown: people, more: 0 };
    const urgent = people.map((f, i) => ({ f, i })).sort((a, b) => RANK[a.f.state] - RANK[b.f.state] || a.f.left - b.f.left || a.i - b.i);
    return { shown: urgent.slice(0, places - 1).map(({ f }) => f), more: people.length - places + 1 };
  };

  const quilt = (people: Face[], wide: boolean, skinOf: (mood: Mood) => Skin | null, c: Cloth | null): Cell[][] => {
    const { shown, more } = crowd(people, wide ? 6 : 4);
    const count = shown.length + (more ? 1 : 0);
    const rows = wide ? (count > 4 ? 2 : 1) : 2;
    const per = Math.ceil(count / rows);
    const high = rows === 1;
    /** Скільки місця в клаптику для числа. */
    const room = ((wide ? 364 : 170) - 18 - 7 * (per - 1)) / per - 22;
    const face = (f: Face): Cell => {
      const skin = skinOf(f.state);
      const b = brush(skin);
      const number = still(f.number);
      const seam = b.patch(4, 4, 'farSeam', { right: 4, bottom: 4, radius: 13, seam: true, opacity: skin ? 0.8 : 0.4 });
      const ground = b.patch(0, 0, 'sky', { right: 0, bottom: 0, opacity: skin ? 1 : 0.14 });
      const cell = cellFor(number, high ? 2.2 : 1.75, room);
      if (!number)
        return {
          radius: 17,
          edge: skin?.chipEdge,
          layers: [
            ground,
            seam,
            ...b.text(f.name, 0, high ? 16 : 12, high ? 15 : 13, 'ink', { ax: 0.5, align: 0.5, max: room + 6 }),
            ...b.text(f.line, 0, high ? 40 : 32, 12, 'sub', { ax: 0.5, align: 0.5, bold: false, max: room + 6 }),
          ],
        };
      return {
        radius: 17,
        edge: skin?.chipEdge,
        layers: high
          ? [
              ground,
              ...(c ? band(b, c, 28, 13) : skin ? [...b.picture('field', -40, -28 - 42, 44, { ay: 1 }), ...road(b, 28)] : []),
              ...(c ? [] : [seam]),
              ...b.text(f.name, 0, 11, 15, 'ink', { ax: 0.5, align: 0.5, max: room + 6 }),
              ...b.stitched(number, 0, 34 + (2.2 - cell) * 8.5, cell, { ax: 0.5, align: 0.5 }),
              ...(c
                ? b.text(f.brief, 0, 76, 13, 'sub', { ax: 0.5, align: 0.5, bold: false, max: room + 8 })
                : b.text(f.brief, 0, -28 + 5, 13, skin ? 'onRoad' : 'sub', { ax: 0.5, ay: 1, align: 0.5, max: room + 8 })),
            ]
          : [
              ground,
              seam,
              ...b.text(f.name, 0, 8, 13, 'ink', { ax: 0.5, align: 0.5, max: room + 6 }),
              ...b.stitched(number, 0, -11 - cell * 17, cell, { ax: 0.5, ay: 1, align: 0.5 }),
            ],
      };
    };
    const cells = shown.map(face);
    if (more) {
      const b = brush(skinOf('neutral'));
      cells.push({
        radius: 17,
        edge: skinOf('neutral')?.chipEdge,
        layers: [
          b.patch(0, 0, 'sky', { right: 0, bottom: 0, opacity: skinOf('neutral') ? 1 : 0.14 }),
          b.patch(4, 4, 'farSeam', { right: 4, bottom: 4, radius: 13, seam: true }),
          ...b.text(`і ще ${more}`, 0, -9, 15, 'ink', { ax: 0.5, ay: 0.5, align: 0.5 }),
        ],
      });
    }
    return Array.from({ length: rows }, (_, r) => cells.slice(r * per, (r + 1) * per)).filter((row) => row.length > 0);
  };

  // ─── Заблокований екран ───────────────────────────────────────────────

  const circle = (f: Face, named: boolean): Layer[] => {
    const b = brush(null);
    const lit = Math.round(Math.min(1, Math.max(0, f.left / 90)) * 30);
    const number = still(f.number);
    const cell = cellFor(number, named ? 1.05 : 1.25, 44);
    const at = { ax: 0.5 as const, ay: 0.5 as const, align: 0.5 as const };
    return [
      b.glyph(t.glyphs.ring[29], 0, -36, 72, 'ink', { ...at, opacity: 0.35 }),
      ...(lit ? [b.glyph(t.glyphs.ring[lit - 1], 0, -36, 72, 'ink', at)] : []),
      ...(number
        ? [
            {
              kind: 'sign' as const,
              ax: 0.5 as const,
              ay: 0.5 as const,
              x: cell,
              y: -cell * 8.5 - (named ? 6 : 0),
              fill: 'primary',
              text: number,
              font: 'YiduStitch-Cloth',
              size: cell * 17,
              align: 0.5 as const,
            },
          ]
        : b.text('Їду', 0, -11, 17, 'ink', at)),
      ...(number && named ? b.text(f.name, 0, 5, 11, 'ink', { ...at, max: 42 }) : []),
    ];
  };

  const plate = (f: Face): Layer[] => {
    const b = brush(null);
    if (!f.number)
      return [
        ...wrap(f.headline, BOLD, 15, 150).flatMap((row, i) => b.text(row, 0, 4 + i * 18, 15, 'ink')),
        ...b.text(f.lock, 0, 46, 14, 'sub', { bold: false }),
      ];
    const number = still(f.number);
    const cell = cellFor(number, 1.8, 74);
    const x = cellsOf(number) * cell + 8;
    return [
      ...b.stitched(number, 0, 4 + (1.8 - cell) * 8.5, cell),
      ...b.text(f.name || f.unit, x, 1, 16, 'ink', { max: 156 - x }),
      ...b.text(f.lock, x, 20, 13, 'sub', { bold: false, max: 156 - x }),
      ...strip(b, f.used, 0, 48, 5.1),
    ];
  };

  const list = (people: Face[]): Layer[] => {
    const b = brush(null);
    const { shown, more } = crowd(people, 3);
    return [
      ...shown.flatMap((f, i) => [
        ...b.text(f.name, 0, 2 + i * 23, 16, 'ink', { max: 104 }),
        ...b.text(f.number || '…', 0, 2 + i * 23, 16, 'ink', { ax: 1, align: 1 }),
      ]),
      ...(more ? b.text(`і ще ${more}`, 0, 48, 14, 'sub', { bold: false }) : []),
    ];
  };

  // ─── Дні ──────────────────────────────────────────────────────────────

  const grown = (scene: Scene, k: number): Scene => {
    const by = <V extends number | undefined>(v: V) => (v === undefined ? v : v! * k) as V;
    const grow = (l: Layer): Layer => {
      const at = { x: l.x * k, y: l.y * k };
      if (l.kind === 'sign') return { ...l, ...at, size: l.size * k };
      if (l.kind === 'patch')
        return { ...l, ...at, w: by(l.w), h: by(l.h), right: by(l.right), bottom: by(l.bottom), radius: by(l.radius) };
      if (l.kind === 'clock') return { ...l, ...at, size: l.size * k, w: l.w * k };
      return { ...l, ...at, right: l.right * k, h: l.h * k };
    };
    return {
      ...scene,
      pad: by(scene.pad),
      gap: by(scene.gap),
      w: by(scene.w),
      h: by(scene.h),
      rows: scene.rows.map((row) => row.map((cell) => ({ ...cell, radius: by(cell.radius), layers: cell.layers.map(grow) }))),
    };
  };

  const days = (props: DaysProps, env: DaysEnv): Scene => {
    const { people, active, plus, cloth, k, lock } = props;
    const together = env.who === t.family && people.length > 1;
    const f = people.find((p) => p.name !== '' && p.name === env.who) ?? people[active] ?? people[0];
    // Вигляд із «Плюса» без «Плюса»: малюємо звичайний, а дотик веде туди, де це можна змінити.
    const locked = env.look !== 'road' && !plus;
    const look = locked ? 'road' : env.look;
    const url = locked ? 'yidu:///widgets' : 'yidu:///';
    const said = together ? people.map((p) => `${p.name}: ${p.number ? `${p.number} ${p.line}` : p.headline}`).join('. ') : say(f);
    const scheme = look === 'night' ? 'night' : env.dark ? 'dark' : 'light';
    const base = { said, url };

    if (env.family === 'accessoryInline')
      return {
        ...base,
        sky: '',
        rows: [],
        said: together ? people.map((p) => `${p.name} ${p.number}`).join(', ') : f.name ? `${f.name}: ${f.short}` : f.short,
      };
    if (env.family === 'accessoryCircular') {
      const least = together ? [...people].sort((a, b) => a.left - b.left)[0] : f;
      return grown({ ...base, sky: '', rows: one(circle(least, together || f.name !== '')) }, lock / 72);
    }
    if (env.family === 'accessoryRectangular') return grown({ ...base, sky: '', rows: one(together ? list(people) : plate(f)) }, lock / 72);

    const wide = env.family === 'systemMedium';
    const linen = cloth[env.dark ? 'dark' : 'light'];
    const clothSkin = (mood: Mood): Skin =>
      ({
        ...t.skins.light[mood],
        sky: linen,
        ink: t.clothInk,
        sub: '#5A4C44',
        chip: linen,
        chipEdge: '#CDBFA6',
        farSeam: cloth.main,
        ...t.cloth[mood],
        under: '#D8CBB6',
        main: cloth.main,
        second: cloth.second,
        shade: '#B9A77F',
        strip: '#A99A86',
        stripUsed: cloth.main,
      }) as Skin;
    const skinOf = (mood: Mood): Skin => {
      if (look === 'cloth') return clothSkin(mood);
      const skin = t.skins[scheme][mood];
      return {
        ...skin,
        strip: skin.threadBack,
        stripUsed: mood === 'warn' && !env.dark && look !== 'night' ? skin.thread : skin.used,
      } as Skin;
    };
    if (together)
      return grown(
        {
          ...base,
          sky: env.plain ? '' : look === 'cloth' ? '#CDBFA6' : t.paper[scheme],
          pad: 9,
          gap: 7,
          rows: quilt(people, wide, env.plain ? () => null : skinOf, look === 'cloth' && !env.plain ? cloth : null),
        },
        k,
      );
    if (env.plain) return grown({ ...base, sky: '', rows: one(plain1(f, wide)) }, k);
    const skin = skinOf(f.state);
    return grown(
      { ...base, sky: skin.sky, rows: one(look === 'cloth' ? cloth1(skin, cloth, f, wide) : road1(skin, f, wide, look === 'night')) },
      k,
    );
  };

  // ─── Черга ────────────────────────────────────────────────────────────

  const TICK = 'YiduStitch-';
  /** Час хрестиком: цифри однієї ширини, місця вистачає і на «9:59:59», тож нічого не стрибає. */
  const ticking = (b: Brush, from: number, x: number, y: number, cell: number, at: Place = {}): Layer[] => {
    const clock = (style: string, role: string, opacity: number, dy = 0): Layer => ({
      kind: 'clock',
      ax: at.ax ?? 0,
      ay: at.ay ?? 0,
      x,
      y: y + dy,
      fill: b.color(role),
      ...(opacity === 1 ? {} : { opacity }),
      from,
      font: TICK + style,
      size: cell * 17,
      w: 107 * cell,
      align: 0,
    });
    return [
      clock('Cloth', 'under', 1, cell * THREAD),
      clock('Cloth', 'threadBack', 0.7),
      clock('Back', 'threadBack', 1),
      clock('Front', 'thread', 1),
    ];
  };
  /** Склянки чаю: одна поки черга коротка, три коли довша за три години. Повні парують. */
  const tea = (b: Brush, level: Verdict, from: number, x: number, y: number, size: number, at: Place): Layer[] =>
    [0, 1, 2].flatMap((i) => {
      const full = i <= { go: 0, warn: 1, stop: 2 }[level];
      const left = x + i * size * 0.72;
      return [
        ...b.picture(full ? 'tea' : 'cup', left, y, size, { ...at, opacity: full ? 1 : 0.24 }),
        ...(full
          ? [
              {
                kind: 'clock' as const,
                ax: at.ax ?? 0,
                ay: at.ay ?? 0,
                x: left + size * 0.06,
                y: y - size * 0.34,
                fill: b.color('ink'),
                opacity: 0.75,
                from,
                font: 'YiduSteam',
                size: size * 0.36,
                w: size * 0.48,
                align: 1 as const,
                last: true,
              },
            ]
          : []),
      ];
    });
  /** Дорога до шлагбаума: стібки пришиваються самі, поки черга рухається. */
  const way = (b: Brush, q: QueueProps, h: number, bottom: number, side: number): Layer[] => {
    const y = -bottom - 11;
    const at = { ay: 1 as const };
    const [left, right] = [side + 58, side + 74];
    return [
      b.patch(left, y, 'onRoad', { ...at, right, h: 3, opacity: 0.32 }),
      ...(q.endsAt
        ? [
            {
              kind: 'bar' as const,
              ax: 0 as const,
              ay: 1 as const,
              x: left,
              y,
              fill: b.color('used'),
              from: q.startedAt,
              to: q.endsAt,
              right,
              h: 3,
            },
          ]
        : []),
      // Проміжки кольору дороги ділять суцільну смугу на стібки.
      b.glyph(t.glyphs.patterns.gap[0].repeat(40), left, y - 0.5, 4, 'road', at),
      ...b.picture(q.mode, side + 6, -bottom - (q.mode === 'foot' ? 45 : 35), q.mode === 'foot' ? 45 : 34, at),
      ...b.picture('gate', -side - 72, -bottom - h - 4, 27, { ...at, ax: 1 }),
    ];
  };

  const queue = (q: QueueProps, env: QueueEnv): QueueScenes => {
    const level = env.stale ? q.then : q.level;
    const said = `У черзі ${q.title} ${q.since}${q.until ? `, ${q.until}` : ''}`;
    const base = { said, url: 'yidu:///queue' };
    const skin = t.skins[env.dark ? 'dark' : 'light'][level];
    const isle = t.island[level];
    const b = brush(skin);
    const i = brush(isle);
    const R = 36;
    return {
      banner: {
        ...base,
        sky: skin.sky,
        h: 156,
        rows: one([
          ...b.picture('field', 0, -R - 58, 61, { ay: 1 }),
          ...road(b, R),
          ...b.text(q.title, 16, 11, 15, 'ink', { max: 250 }),
          ...b.text(q.since, -16, 11, 14, 'sub', { ax: 1, align: 1, bold: false }),
          ...ticking(b, q.startedAt, 16, 38, 2.1),
          ...tea(b, level, q.startedAt, -97, 46, 37, { ax: 1 }),
          ...way(b, q, R, 0, 8),
          ...b.text(q.until, 66, -R + 4, 13, 'onRoad', { ay: 1, bold: false }),
        ]),
      },
      watch: {
        ...base,
        sky: skin.sky,
        h: 62,
        rows: one([...b.text(q.place, 10, 7, 14, 'ink', { max: 140 }), ...ticking(b, q.startedAt, 10, 29, 1.4)]),
      },
      lead: { ...base, sky: '', w: 30, h: 22, rows: one(i.picture(q.mode, 0, 0, 22)) },
      trail: {
        ...base,
        said: '',
        sky: '',
        w: 56,
        h: 20,
        rows: one([
          { kind: 'clock', ax: 1, ay: 0, x: -56, y: 0, fill: i.color('thread'), from: q.startedAt, font: BOLD, size: 15, w: 56, align: 1 },
        ]),
      },
      leading: {
        ...base,
        said: '',
        sky: '',
        w: 110,
        h: 40,
        rows: one([...i.text(q.place, 6, 2, 15, 'ink', { max: 100 }), ...i.text(q.since, 6, 21, 13, 'sub', { bold: false })]),
      },
      trailing: {
        ...base,
        said: '',
        sky: '',
        w: 110,
        h: 40,
        rows: one(
          q.endsAt
            ? [
                ...i.text('Орієнтовно', -6, 2, 15, 'ink', { ax: 1, align: 1, max: 100 }),
                ...i.text(q.until.replace('орієнтовно ', ''), -6, 21, 13, 'sub', { ax: 1, align: 1, bold: false }),
              ]
            : [],
        ),
      },
      // Разом із боками острів не буває вищим за 160 точок, решту система обрізає.
      bottom: {
        ...base,
        sky: '',
        h: 86,
        rows: one([
          ...ticking(i, q.startedAt, 6, 3, 2.1),
          ...tea(i, level, q.startedAt, -92, 7, 33, { ax: 1 }),
          i.patch(0, -36, 'road', { ay: 1, right: 0, h: 34, radius: 10 }),
          ...way(i, q, 34, 2, 6),
          ...(q.endsAt ? [] : i.text(q.until, 64, -33, 13, 'onRoad', { ay: 1, bold: false })),
        ]),
      },
    };
  };

  return { days, queue };
}
