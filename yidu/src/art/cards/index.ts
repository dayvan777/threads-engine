import { country, type CountryCode } from '@/data/countries';
import { type Style } from '@/data/embroidery';
import { light, type Verdict } from '@/theme/tokens';
import { FONT } from '@/theme/type';
import { busArt, carArt } from '../icons';
import { mapArt } from '../map';
import { PATCH, patchArt } from '../patch';
import { inBeak } from '../props';
import { hem, rushnyk, type RushnykTrip } from '../rushnyk';
import { sewButton, sunRise } from '../scene';
import { type Art, at, felt } from '../shape';
import { THREAD as C } from '../thread';
import {
  band,
  type Card,
  type CardLook,
  type CardShape,
  clothGround,
  fringe,
  full,
  type Ground,
  land,
  type Layer,
  night as starry,
  number,
  PAD,
  ROOM,
  sheet,
  sign,
  SIZE,
  skyGround,
  stork,
  text,
  threadGround,
  W,
  weather,
} from './stage';

export * from './stage';

const TAGLINE = ['Скільки днів ще можна', 'бути в Європі'];
const MAP = { x: 40, y: 60, width: 920, height: 790 };

export type DaysCard = { kind: 'days'; state: Verdict; headline: string; number: number; line: string };
export type TripCard = {
  kind: 'trip';
  code: CountryCode;
  /** Уже доїхали: картка для своїх, а не запрошення. */ arrived: boolean;
  dates: string;
  days: string;
};
export type QueueCard = {
  kind: 'queue';
  from: string;
  to: string;
  mode: 'bus' | 'car' | 'foot';
  minutes: number;
  /** «о 14:20» або «станом на 14:20» */ when: string;
  /** Уже проїхали. */ done: boolean;
  state: Verdict;
};
export type ClothCard = { kind: 'cloth'; rows: readonly (RushnykTrip & { dates: string })[]; title: string; line: string };
export type MapCard = { kind: 'map'; places: readonly CountryCode[]; line: string };
/** Шпалери: без слів і чисел, бо число на них завтра вже збреше. */
export type WallCard = { kind: 'wall' };
export type CardData = DaysCard | TripCard | QueueCard | ClothCard | MapCard | WallCard;

type Setting = { look: CardLook; shape: CardShape; style: Style };
type Place = { layers: Layer[]; ground: Ground; top: number; road: number; width: number; height: number };

/** Тло картки: небо з пагорбами, полотно з вишивкою або ніч. `sun`: наскільки високо сонце. */
function setting({ look, shape, style }: Setting, state: Verdict, sun: number): Place {
  const size = SIZE[shape === 'square' ? 'square' : 'story'];
  const { width, height } = size;
  const story = shape !== 'square';
  const top = story ? 300 : 96;
  if (look === 'cloth') {
    const ground = clothGround(style);
    const cell = story ? 14 : 9;
    const above = band(style, story ? 60 : 24, cell);
    const below = fringe(style, height - 200, cell);
    const road = height - (story ? 470 : 236);
    return {
      width,
      height,
      ground,
      road,
      top: story ? above.height + 200 : above.height + 96,
      layers: [
        { art: [sheet(ground.bg, size)], box: full(width, height), move: 'still' },
        above.layer,
        ...(story ? [band(style, height - 200 - 21 * cell, cell).layer] : []),
        ...(story ? [below.layer] : []),
      ],
    };
  }
  const { ground, scene } = weather(look, state);
  const road = story ? 1500 : 890;
  return {
    width,
    height,
    ground,
    road,
    top,
    layers: [
      { art: [sheet(ground.bg, size)], box: full(width, height), move: 'still' },
      land(scene, road, height, sun, 60),
      {
        art: [{ d: `M-20 ${story ? 1800 : 1056}H${W}`, stroke: '#FFFFFF', width: 9, dash: [70, 46], opacity: 0.35, cap: 'butt' }],
        box: full(width, height),
        move: 'still',
      },
    ],
  };
}

/** Підпис: на дорозі, а на полотні під текстом. */
const signature = (p: Place, { look, shape }: Setting): Layer => {
  const story = shape !== 'square';
  // На дорозі назва завжди жовта, хоч яке небо.
  if (look !== 'cloth')
    return sign({ ...p.ground, logo: skyGround('go').logo }, p.road + (story ? 74 : 34), story ? 150 : 106, TAGLINE, '#FFFFFF');
  return sign(p.ground, story ? 1180 : 900, story ? 150 : 110, TAGLINE);
};

function daysCard(d: DaysCard, s: Setting): Card {
  const spoken = `${d.headline} ${d.number} ${d.line}`;
  if (s.shape === 'sticker') return sticker(d, spoken);
  const p = setting(s, d.state, sunRise(d.number));
  const story = s.shape === 'story';
  const head = text(d.headline, { y: p.top + (story ? 40 : 30), size: story ? 68 : 52, color: p.ground.ink, one: true });
  const n = number(
    String(d.number),
    PAD,
    head.bottom + (story ? 60 : 36),
    { width: ROOM, height: s.look === 'cloth' ? (story ? 380 : 300) : story ? 470 : 270 },
    p.ground,
  );
  const line = text(d.line, { y: n.bottom + (story ? 100 : 74), size: story ? 68 : 52, color: p.ground.ink, one: true });
  return {
    width: p.width,
    height: p.height,
    spoken,
    layers: [
      ...p.layers,
      head.layer,
      n.layer,
      line.layer,
      ...(s.look === 'cloth'
        ? [stork(story ? 780 : 790, story ? 1436 : 1040, story ? 0.86 : 0.72, { mood: d.state === 'go' ? 'happy' : 'worry' })]
        : [stork(story ? 380 : 560, p.road + 12, story ? 1.05 : 0.86, { mood: d.state === 'go' ? 'happy' : 'worry', held: [inBeak.bag] })]),
      signature(p, s),
    ],
  };
}

/** Наліпка з прозорим тлом: клапоть із числом, на ньому сидить лелека. */
function sticker(d: DaysCard, spoken: string): Card {
  const c = skyGround(d.state);
  const [width, height] = [1080, 960];
  const [left, top, w, h] = [60, 330, 960, 560];
  const r = 90;
  const patch = `M${left + r} ${top}L${left + w - r} ${top}Q${left + w} ${top} ${left + w} ${top + r}L${left + w} ${top + h - r}Q${left + w} ${top + h} ${left + w - r} ${top + h}L${left + r} ${top + h}Q${left} ${top + h} ${left} ${top + h - r}L${left} ${top + r}Q${left} ${top} ${left + r} ${top}Z`;
  const white: Art = { d: patch, stroke: '#FFFFFF', width: 36 };
  const head = text(d.headline, { x: 130, y: top + 96, size: 50, color: c.ink, max: 800, one: true });
  const n = number(String(d.number), 130, head.bottom + 34, { width: 560, height: 260 }, c);
  const line = text(d.line, { x: 130, y: n.bottom + 72, size: 46, color: c.ink, max: 800, one: true });
  const k = 0.92;
  const bird = stork(640, top + 12, k, { mood: d.state === 'go' ? 'happy' : 'worry' });
  return {
    width,
    height,
    spoken,
    layers: [
      {
        art: [
          at(0, 20, [{ ...white, stroke: '#D5DDEA' }]),
          white,
          ...felt(patch, {
            fill: c.bg,
            edge: light.field[d.state].chipEdge,
            seam: c.ink,
            inset: 20,
            width: 5,
            dash: [26, 18],
            thick: 18,
            seamOpacity: 0.75,
          }),
        ],
        box: full(width, height),
        move: 'still',
      },
      bird,
      head.layer,
      n.layer,
      line.layer,
      {
        art: [at(left + w - 330, top + h - 170, sign(c, 0, 116, []).art)],
        box: { x: left + w - 260, y: top + h - 180, width: 230, height: 130 },
        move: 'still',
      },
    ],
  };
}

/** Квиток у дорогу або «я вже тут» для своїх. */
function tripCard(d: TripCard, s: Setting): Card {
  const place = country(d.code);
  const title = d.arrived ? `Я вже ${place.in}!` : `Їду ${place.to}!`;
  const p = setting(s, 'go', 1);
  const story = s.shape !== 'square';
  const head = text(title, { y: p.top + (story ? 60 : 56), size: story ? 104 : 78, color: p.ground.ink, font: 'display' });
  const sub = text(d.arrived ? 'Доїзд нормальний, усе гаразд' : `${d.dates}, ${d.days}`, {
    y: head.bottom + (story ? 100 : 74),
    size: story ? 56 : 44,
    color: p.ground.sub,
    one: true,
  });
  const k = story ? 3.5 : 2.1;
  const [x, y] = story
    ? [W - PAD - PATCH.width * k + 20, sub.bottom + 90]
    : [s.look === 'cloth' ? PAD + 300 : W - PAD - PATCH.width * k, sub.bottom + 40];
  return {
    width: p.width,
    height: p.height,
    spoken: `${title} ${d.arrived ? 'Усе гаразд' : `${d.dates}, ${d.days}`}`,
    layers: [
      ...p.layers,
      head.layer,
      sub.layer,
      {
        art: [at(x, y, patchArt(d.code), { scale: k, rotate: 4 })],
        box: { x: x - 40, y: y - 10, width: PATCH.width * k + 60, height: PATCH.height * k + 60 },
        move: 'drop',
      },
      s.look === 'cloth'
        ? stork(story ? 120 : 700, story ? 1130 : 1040, story ? 0.98 : 0.72, {
            mood: d.arrived ? 'happy' : 'ok',
            held: d.arrived ? [] : [inBeak.bag],
          })
        : stork(story ? 120 : 200, p.road + 12, story ? 1.2 : 0.95, {
            mood: d.arrived ? 'happy' : 'ok',
            legs: d.arrived ? [0, 0] : [14, -14],
            held: d.arrived ? [] : [inBeak.bag],
          }),
      signature(p, s),
    ],
  };
}

const WHO = { bus: 'автобус', car: 'авто', foot: 'пішки' } as const;

/** Черга для чату автобуса: скільки стоїмо і де. */
function queueCard(d: QueueCard, s: Setting): Card {
  const p = setting(s, d.state, d.state === 'go' ? 1 : d.state === 'warn' ? 0.5 : 0.15);
  const story = s.shape !== 'square';
  const clock = `${Math.floor(d.minutes / 60)}:${String(d.minutes % 60).padStart(2, '0')}`;
  const head = text(`${d.from} – ${d.to}, ${WHO[d.mode]}`, {
    y: p.top + (story ? 40 : 30),
    size: story ? 72 : 56,
    color: p.ground.ink,
    one: true,
  });
  const n = number(clock, PAD, head.bottom + (story ? 60 : 36), { width: ROOM, height: story ? 400 : 250 }, p.ground);
  const line = text(`${d.done ? 'стільки забрала черга' : 'стоїмо в черзі'}, ${d.when}`, {
    y: n.bottom + (story ? 96 : 70),
    size: story ? 60 : 48,
    color: p.ground.ink,
    one: true,
  });
  const ride = d.mode === 'car' ? carArt : busArt;
  return {
    width: p.width,
    height: p.height,
    spoken: `${d.from} – ${d.to}, ${WHO[d.mode]}: ${d.done ? 'черга забрала' : 'стоїмо в черзі'} ${clock}, ${d.when}`,
    layers: [
      ...p.layers,
      head.layer,
      n.layer,
      line.layer,
      ...(s.look === 'cloth'
        ? []
        : [
            {
              art: [at(640, p.road - 176, ride, { scale: 5.4 })],
              box: { x: 630, y: p.road - 190, width: 270, height: 210 },
              move: 'rise' as const,
            },
          ]),
      signature(p, s),
    ],
  };
}

const rod = (width: number): Art[] => [
  { d: `M30 0H${width - 30}`, stroke: '#6E4A28', width: 26 },
  { d: `M30 -5H${width - 30}`, stroke: '#A9764A', width: 24 },
  { d: `M40 -11H${width - 40}`, stroke: '#C9986B', width: 5 },
  at(30, -2, sewButton(32, { face: C.yellow, edge: C.yellowEdge })),
  at(width - 30, -2, sewButton(32, { face: C.yellow, edge: C.yellowEdge })),
];

/** Скільки смуг і якими хрестиками лягає на цю висоту. Спершу всі поїздки, тоді найбільший хрестик. */
function fitCloth<T extends RushnykTrip>(all: readonly T[], style: Style, width: number, free: number, least: number) {
  const lay = (rows: readonly T[], cell: number) => {
    const small = cell < 9;
    return {
      rows,
      cell,
      hang: rushnyk(rows, style, { width, cell, label: small ? 36 : 40, margin: small ? 22 : 26 }),
      edge: hem(style, width, cell),
    };
  };
  const tall = (v: ReturnType<typeof lay>) => v.hang.height + v.edge.height;
  for (let n = all.length; n > 1; n--) {
    const tight = lay(all.slice(0, n), least);
    if (tall(tight) > free) continue;
    for (let cell = 12; cell > least; cell -= 0.5) {
      const v = lay(all.slice(0, n), cell);
      if (tall(v) <= free) return v;
    }
    return tight;
  }
  for (let cell = 12; cell > least; cell -= 0.5) {
    const v = lay(all.slice(0, 1), cell);
    if (tall(v) <= free) return v;
  }
  return lay(all.slice(0, 1), least);
}

/** Рушник поїздок цілим: смуг стільки, скільки вміститься, решту названо числом. */
function clothCard(d: ClothCard, s: Setting): Card {
  const { style } = s;
  const story = s.shape !== 'square';
  const size = SIZE[story ? 'story' : 'square'];
  const ground = s.look === 'cloth' ? threadGround(style) : weather(s.look, 'go').ground;
  const top = story ? 262 : 88;
  const head = text(d.title, { y: top + (story ? 60 : 30), size: story ? 84 : 62, color: ground.ink, font: 'display', one: true });
  const sub = text(d.line, { y: head.bottom + (story ? 78 : 58), size: story ? 48 : 38, color: ground.sub, one: true });
  const y = sub.bottom + (story ? 84 : 58);
  const foot = story ? 200 : 128;
  const free = size.height - (story ? 190 : 20) - foot - y - (d.rows.length > 1 ? 50 : 0);
  const width = story ? 860 : 780;
  const { rows, cell, hang, edge } = fitCloth(d.rows, style, width, free, story ? 5.5 : 5);
  const x = (W - width) / 2;
  const more = d.rows.length - rows.length;
  const labels = hang.bands.flatMap((b, i): Art[] => {
    const dates = rows[i].dates;
    return [
      { text: b.label, x: 28, y: b.textY, size: 29, font: FONT.strong, fill: '#2A2320' },
      { text: dates, x: width - 28, y: b.textY, size: 25, font: FONT.text, fill: '#5A4D40', anchor: 'end' },
      { d: b.daysPath, stroke: b.daysColor, width: cell * 0.42 },
    ];
  });
  const cloth: Art[] = [
    at(10, 14, [{ d: `M0 0H${width}V${hang.height + edge.height * 0.7}H0Z`, fill: '#0A1124', opacity: 0.22 }]),
    { d: `M0 0H${width}V${hang.height}H0Z`, fill: style.cloth },
    { d: `M0 0H${width}V22H0Z`, fill: '#503A1E', opacity: 0.16 },
    ...hang.bands.flatMap((b) => b.art),
    ...labels,
    at(0, hang.height, edge.art),
  ];
  const tail =
    more > 0
      ? text(`і ще ${more} на рушнику`, {
          x: W / 2,
          y: y + hang.height + edge.height + 34,
          size: 34,
          color: ground.sub,
          anchor: 'middle',
          one: true,
        }).layer
      : null;
  return {
    ...size,
    spoken: `${d.title}. ${d.line}`,
    layers: [
      { art: [sheet(ground.bg, size)], box: full(W, size.height), move: 'still' },
      head.layer,
      sub.layer,
      { art: [at(x, y, cloth)], box: { x: x - 10, y: y - 10, width: width + 30, height: hang.height + edge.height + 20 }, move: 'drop' },
      { art: [at(x - 40, y, rod(width + 80))], box: { x: x - 50, y: y - 40, width: width + 100, height: 80 }, move: 'still' },
      ...(tail ? [tail] : []),
      sign(ground, size.height - (story ? 190 : 20) - foot + (story ? 60 : 30), story ? 120 : 84, TAGLINE),
    ],
  };
}

/** Мапа з нашивок. */
function mapCard(d: MapCard, s: Setting): Card {
  const story = s.shape !== 'square';
  const size = SIZE[story ? 'story' : 'square'];
  const night = s.look === 'night' || s.look === 'dusk';
  const ground = s.look === 'cloth' ? clothGround(s.style) : weather(s.look, 'go').ground;
  const top = story ? 262 : 70;
  const head = text('Моя Європа', { y: top + (story ? 70 : 44), size: story ? 112 : 76, color: ground.ink, font: 'display', one: true });
  const sub = text(d.line, { y: head.bottom + (story ? 80 : 58), size: story ? 52 : 40, color: ground.sub, one: true });
  const width = story ? 1040 : 720;
  const k = width / MAP.width;
  const y = sub.bottom + (story ? 44 : 30);
  const mapBottom = y + MAP.height * k;
  const foot = size.height - (story ? 370 : 132);
  const gap = 22;
  const patches = story ? d.places.slice(0, 14) : [];
  const across = patches.length > 7 ? 7 : 6;
  const rows = Math.ceil(patches.length / across);
  const kp = Math.min(
    (ROOM - gap * (across - 1)) / across / PATCH.width,
    ((foot - mapBottom - 50) / Math.max(1, rows) - 14) / PATCH.height,
  );
  const line = Math.min(across, patches.length) * (PATCH.width * kp + gap) - gap;
  return {
    ...size,
    spoken: `Моя Європа. ${d.line}`,
    layers: [
      { art: [sheet(ground.bg, size)], box: full(W, size.height), move: 'still' },
      head.layer,
      sub.layer,
      {
        art: [at((W - width) / 2, y, [at(-MAP.x, -MAP.y, mapArt(d.places, night))], { scale: k, clip: undefined })],
        box: { x: (W - width) / 2, y, width, height: MAP.height * k },
        move: 'rise',
      },
      ...patches.map((code, i): Layer => {
        const [cx, cy] = [
          (W - line) / 2 + (i % across) * (PATCH.width * kp + gap),
          mapBottom + 10 + Math.floor(i / across) * (PATCH.height * kp + 14),
        ];
        return {
          art: [at(cx, cy, patchArt(code), { scale: kp })],
          box: { x: cx, y: cy, width: PATCH.width * kp, height: PATCH.height * kp },
          move: 'drop',
        };
      }),
      sign(ground, foot, story ? 130 : 96, TAGLINE),
    ],
  };
}

/** Шпалери телефона. Згори тихо: там годинник і віджети. */
function wallCard({ look, style }: Setting): Card {
  const size = SIZE.wall;
  const { width, height } = size;
  if (look === 'cloth') {
    const ground = clothGround(style);
    const cell = 13;
    const layers: Layer[] = [{ art: [sheet(ground.bg, size)], box: full(width, height), move: 'still' }];
    const edge = fringe(style, height - 250, cell);
    let y = height - 250;
    for (const days of [9, 2, 6, 3]) {
      const strip = band(style, 0, cell, days);
      y -= strip.height + 34;
      layers.push(band(style, y, cell, days).layer);
    }
    return { ...size, spoken: `Шпалери. ${style.label}`, layers: [...layers, edge.layer] };
  }
  const { ground, scene } = weather(look, 'go');
  const road = 2010;
  return {
    ...size,
    spoken: 'Шпалери з лелекою в дорозі',
    layers: [
      { art: [sheet(ground.bg, size)], box: full(width, height), move: 'still' },
      land(scene, road, height, 1, 60),
      {
        art: [{ d: `M-20 ${road + 180}H${W}`, stroke: '#FFFFFF', width: 9, dash: [70, 46], opacity: 0.35, cap: 'butt' }],
        box: full(width, height),
        move: 'still',
      },
      stork(330, road + 12, 1.3, { mood: 'happy', legs: [15, -15], held: [inBeak.bag] }),
    ],
  };
}

/** Картка, якою можна поділитись. Та сама картинка на телефоні, у браузері та в скриптах. */
export function cardOf(data: CardData, s: Setting): Card {
  const card = draw(data, s);
  if ((s.look !== 'night' && s.look !== 'dusk') || s.shape === 'sticker') return card;
  const low =
    data.kind === 'cloth' || data.kind === 'map' ? card.height : data.kind === 'wall' ? 1500 : (s.shape === 'story' ? 1500 : 890) * 0.66;
  return { ...card, layers: starry(card.layers, low, s.shape === 'square' ? 50 : 90) };
}

function draw(data: CardData, s: Setting): Card {
  switch (data.kind) {
    case 'days':
      return daysCard(data, s);
    case 'trip':
      return tripCard(data, s);
    case 'queue':
      return queueCard(data, s);
    case 'cloth':
      return clothCard(data, s);
    case 'map':
      return mapCard(data, s);
    case 'wall':
      return wallCard(s);
  }
}
