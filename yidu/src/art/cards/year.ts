import { country } from '@/data/countries';
import type { Style } from '@/data/embroidery';
import { sayTea } from '@/domain/say';
import { sayTitle, type YearView } from '@/domain/year';
import { capitalize, days as sayDays, daysWord, duration, MONTHS, plural } from '@/lib/uk';
import { light } from '@/theme/tokens';
import { FONT } from '@/theme/type';
import { busArt, gateArm, gatePost } from '../icons';
import { PATCH, patchArt } from '../patch';
import { inBeak, teaArt } from '../props';
import { type Art, at, felt } from '../shape';
import { cross } from '../stitch';
import { circle } from '../stork';
import { type ClothCard, cardOf } from './index';
import {
  band,
  type Card,
  clothGround,
  FELT,
  fringe,
  full,
  type Ground,
  land,
  type Layer,
  night,
  number,
  PAD,
  ROOM,
  sheet,
  sign,
  SIZE,
  skyGround,
  stork,
  text,
  W,
} from './stage';

export type YearPageId = 'cover' | 'days' | 'places' | 'cloth' | 'months' | 'border' | 'title' | 'total';
export type YearPage = {
  id: YearPageId;
  card: Card;
  /** Колір навколо картки, коли екран вищий за неї. */ sky: string;
  ground: string;
  dark: boolean;
};

const H = SIZE.story.height;
const TAGLINE = ['Скільки днів ще можна', 'бути в Європі'];
const FOOT = 1640;

const floor = (color: string): Layer => ({ art: [sheet(color, SIZE.story)], box: full(W, H), move: 'still' });
const page = (id: YearPageId, layers: Layer[], spoken: string, sky: string, ground = sky, dark = true): YearPage => ({
  id,
  card: { ...SIZE.story, layers, spoken },
  sky,
  ground,
  dark,
});

/** «Рік у дорозі»: сторінка за сторінкою. Кожна має одну думку, одне велике число і свій колір. */
export function yearPages(v: YearView, style: Style, rows: ClothCard['rows']): YearPage[] {
  return [
    cover(v),
    daysPage(v, style),
    placesPage(v),
    clothPage(v, style, rows),
    ...(v.trips > 1 ? [monthsPage(v)] : []),
    borderPage(v),
    titlePage(v),
    totalPage(v, style),
  ];
}

function cover(v: YearView): YearPage {
  const c = skyGround('go');
  const scene = light.scene.go;
  const head = text('Рік у дорозі', { y: 390, size: 160, color: c.ink, font: 'display', one: true });
  const n = number(String(v.year), PAD, head.bottom + 90, { width: ROOM, height: 330 }, c);
  const line = text('Подивимось, скільки нашилось', { y: n.bottom + 110, size: 60, color: c.ink, one: true });
  return page(
    'cover',
    [
      floor(c.bg),
      land(scene, 1540, H, 1, 60),
      head.layer,
      n.layer,
      line.layer,
      stork(300, 1552, 1.25, { mood: 'happy', legs: [15, -15], held: [inBeak.bag] }, 'rise'),
    ],
    `Рік у дорозі, ${v.year}`,
    c.bg,
    scene.road,
  );
}

function daysPage(v: YearView, style: Style): YearPage {
  const c = FELT.yellow;
  const head = text('Не вдома було', { y: 390, size: 76, color: c.ink });
  const n = number(String(v.days), PAD, head.bottom + 70, { width: ROOM, height: 440 }, c);
  const word = text(daysWord(v.days), { y: n.bottom + 116, size: 76, color: c.ink });
  const joke = text(`${v.days} ${plural(v.days, 'ранок', 'ранки', 'ранків')}, коли чай був не з твоєї чашки`, {
    y: word.bottom + 92,
    size: 52,
    color: c.sub,
    max: 560,
    font: 'text',
  });
  // Стіл зі скатертиною у своїй вишивці, на ньому склянка в підсклянику.
  const top = 1500;
  const strip = band(style, top + 70, 13);
  const k = 7.4;
  return page(
    'days',
    [
      floor(c.bg),
      {
        art: [
          { d: `M0 ${top}H${W}V${H}H0Z`, fill: style.cloth },
          { d: `M0 ${top}H${W}`, stroke: '#D9A21C', width: 12 },
          ...strip.layer.art,
        ],
        box: full(W, H),
        move: 'still',
      },
      {
        art: [at(610, top - 57 * k + 26, teaArt, { scale: k })],
        box: { x: 570, y: top - 72 * k, width: 480, height: 76 * k },
        move: 'drop',
      },
      steam(730, top - 72 * k),
      head.layer,
      n.layer,
      word.layer,
      joke.layer,
    ],
    `Не вдома було ${sayDays(v.days)}`,
    c.bg,
    style.cloth,
    false,
  );
}

const steam = (x: number, y: number): Layer => ({
  art: [0, 1, 2].map((i): Art => ({
    d: `M${x + i * 62} ${y - 20}C${x - 34 + i * 62} ${y - 70} ${x + 34 + i * 62} ${y - 110} ${x + i * 62} ${y - 160}`,
    stroke: '#FFFFFF',
    width: 13,
    opacity: 0.75,
  })),
  box: { x: x - 40, y: y - 170, width: 210, height: 160 },
  move: 'rise',
});

function placesPage(v: YearView): YearPage {
  const c = FELT.green;
  const n = v.places.length;
  const [first] = v.places;
  const head = text(n === 1 ? 'Одна країна, зате яка' : 'Нашивок за рік', { y: 390, size: 76, color: c.ink, one: true });
  const sum = number(String(n), PAD, head.bottom + 70, { width: ROOM, height: 360 }, c);
  const line = text(
    n === 1 ? `${country(first.code).name}, ${sayDays(first.days)}` : `Найдовше: ${country(first.code).name}, ${sayDays(first.days)}`,
    { y: sum.bottom + 110, size: 60, color: c.ink, one: true },
  );
  const shown = v.places.slice(0, 12);
  const across = shown.length === 4 ? 2 : Math.min(shown.length, shown.length <= 6 ? 3 : 4);
  const lines = Math.ceil(shown.length / across);
  const top = line.bottom + 90;
  const k = Math.min((ROOM - 30 * (across - 1)) / across / PATCH.width, (FOOT + 90 - top) / lines / (PATCH.height + 14), 3.6);
  const step = { x: PATCH.width * k + 30, y: PATCH.height * k + 26 };
  const patches = shown.map(({ code }, i): Layer => {
    const row = Math.floor(i / across);
    const inRow = Math.min(across, shown.length - row * across);
    const x = (W - inRow * step.x + 30) / 2 + (i % across) * step.x;
    const y = top + row * step.y;
    return {
      art: [at(x, y, patchArt(code), { scale: k, rotate: [-5, 3, -2, 6, -4, 2][i % 6] })],
      box: { x: x - 24, y: y - 24, width: PATCH.width * k + 48, height: PATCH.height * k + 48 },
      move: 'drop',
    };
  });
  return page(
    'places',
    [floor(c.bg), head.layer, sum.layer, line.layer, ...patches],
    `${n} ${plural(n, 'країна', 'країни', 'країн')}: ${v.places.map((p) => country(p.code).name).join(', ')}`,
    c.bg,
  );
}

function clothPage(v: YearView, style: Style, rows: ClothCard['rows']): YearPage {
  const line = `${v.trips} ${plural(v.trips, 'поїздка', 'поїздки', 'поїздок')}, одна смуга за кожну`;
  const card = cardOf(
    { kind: 'cloth', rows, title: `Рушник ${v.year} року`, line: v.trips === 1 ? 'Перша смуга вже є' : line },
    { look: 'sky', shape: 'story', style },
  );
  return { id: 'cloth', card, sky: skyGround('go').bg, ground: skyGround('go').bg, dark: true };
}

/** Один хрестик це один день. */
function monthsPage(v: YearView): YearPage {
  const c = FELT.red;
  const best = v.months.indexOf(Math.max(...v.months));
  const head = text('Найдорожніший місяць', { y: 390, size: 76, color: c.ink });
  const month = text(`${capitalize(MONTHS[best])}`, { y: head.bottom + 170, size: 190, color: c.ink, font: 'display', one: true });
  const line = text(`${sayDays(v.months[best])} не вдома за місяць`, { y: month.bottom + 110, size: 60, color: c.ink, one: true });
  const base = 1560;
  const step = ROOM / 12;
  const cell = 31;
  const bars = v.months.map((count, m): Layer => {
    const x = PAD + m * step + (step - cell * 2) / 2;
    let [back, front] = ['', ''];
    for (let i = 0; i < count; i++) {
      const s = cross(x + (i % 2) * cell, base - cell * (Math.floor(i / 2) + 1), cell);
      back += s.back;
      front += s.front;
    }
    const top = m === best;
    const height = Math.ceil(count / 2) * cell;
    return {
      art: count
        ? [
            { d: back, stroke: top ? '#D79A12' : '#F0A79E', width: cell * 0.34 },
            { d: front, stroke: top ? '#FFD75E' : '#FFFFFF', width: cell * 0.34 },
          ]
        : [{ d: `M${x + 8} ${base - 10}H${x + cell * 2 - 8}`, stroke: '#FFFFFF', width: 6, opacity: 0.4, dash: [10, 10] }],
      box: { x: x - 6, y: base - Math.max(height, 20) - 6, width: cell * 2 + 12, height: Math.max(height, 20) + 12 },
      move: 'rise',
    };
  });
  const letters: Layer = {
    art: v.months.map((_, m): Art => ({
      text: MONTHS[m][0].toLocaleUpperCase('uk'),
      x: PAD + (m + 0.5) * step,
      y: base + 62,
      size: 44,
      font: FONT.strong,
      fill: '#FFFFFF',
      anchor: 'middle',
    })),
    box: { x: PAD, y: base + 10, width: ROOM, height: 70 },
    move: 'still',
  };
  const note = text('Один хрестик це один день', { y: line.bottom + 78, size: 48, color: c.sub, font: 'text' });
  return page(
    'months',
    [floor(c.bg), head.layer, month.layer, line.layer, note.layer, ...bars, letters],
    `Найдорожніший місяць: ${MONTHS[best]}, ${sayDays(v.months[best])}`,
    c.bg,
  );
}

function borderPage(v: YearView): YearPage {
  const c = skyGround('warn');
  const scene = light.scene.warn;
  const { times, minutes } = v.waited;
  const head = text('Через кордон', { y: 390, size: 76, color: c.ink });
  const n = number(String(v.crossings), PAD, head.bottom + 70, { width: ROOM, height: 400 }, c);
  const line = text(plural(v.crossings, 'раз за рік', 'рази за рік', 'разів за рік'), { y: n.bottom + 112, size: 76, color: c.ink });
  const tea = sayTea(minutes);
  const wait = times
    ? text(`${duration(minutes)} у чергах. ${tea.line}`, { y: line.bottom + 92, size: 54, color: c.sub, font: 'text', max: ROOM })
    : text('І щоразу хтось питав: «Довго ще?»', { y: line.bottom + 92, size: 54, color: c.sub, font: 'text', max: ROOM });
  const road = 1540;
  const [k, gate] = [6.4, 5.2];
  return page(
    'border',
    [
      floor(c.bg),
      land(scene, road, H, 0.45, 210),
      head.layer,
      n.layer,
      line.layer,
      wait.layer,
      {
        art: [at(560, road - 66 * gate, [...gatePost, ...gateArm], { scale: gate })],
        box: { x: 540, y: road - 70 * gate, width: 540, height: 72 * gate },
        move: 'still',
      },
      {
        art: [at(150, road - 32 * k + 14, busArt, { scale: k })],
        box: { x: 140, y: road - 34 * k, width: 320, height: 36 * k },
        move: 'rise',
      },
    ],
    `Через кордон ${v.crossings} ${plural(v.crossings, 'раз', 'рази', 'разів')}${times ? `, у чергах ${duration(minutes)}` : ''}`,
    c.bg,
    scene.road,
    false,
  );
}

/** Кругла нашивка з лелекою: вручають за рік. */
function badge(x: number, y: number, r: number): Art[] {
  const count = 44;
  const size = r * 0.075;
  const ring = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return cross(x + Math.cos(a) * r * 0.86 - size / 2, y + Math.sin(a) * r * 0.86 - size / 2, size);
  });
  return [
    ...felt(circle(x, y, r), { fill: '#FFCB3D', edge: '#C98F0C', thick: r * 0.06 }),
    { d: ring.map((s) => s.back + s.front).join(''), stroke: '#1D55B8', width: size * 0.3 },
    { d: circle(x, y, r * 0.75), fill: '#2567DE' },
    { d: circle(x, y, r * 0.7), stroke: '#B9D1FF', width: 5, dash: [20, 14], cap: 'butt' },
  ];
}

function titlePage(v: YearView): YearPage {
  const c = FELT.navy;
  const said = sayTitle(v);
  const head = text('Твій титул року', { x: W / 2, y: 360, size: 64, color: c.sub, anchor: 'middle' });
  const [x, y, r] = [W / 2, 830, 370];
  const name = text(said.name, { x: W / 2, y: y + r + 200, size: 128, color: '#FFFFFF', font: 'display', anchor: 'middle', max: ROOM });
  const line = text(said.line, { x: W / 2, y: name.bottom + 96, size: 54, color: c.sub, anchor: 'middle', font: 'text', max: 820 });
  const bird = stork(x - 190, y + 250, 1.32, { mood: 'happy', wing: -14 }, 'pop');
  const layers: Layer[] = [
    floor(c.bg),
    head.layer,
    { art: badge(x, y, r), box: { x: x - r - 10, y: y - r - 10, width: r * 2 + 20, height: r * 2 + 50 }, move: 'pop' },
    bird,
    name.layer,
    line.layer,
  ];
  return page('title', night(layers, H, 120), `Титул року: ${said.name}. ${said.line}`, c.bg);
}

/** Підсумкова картка, якою діляться: усе головне разом, на своїй вишивці. */
function totalPage(v: YearView, style: Style): YearPage {
  const c: Ground = clothGround(style);
  const above = band(style, 60, 12);
  const cell = 12;
  const bottom = band(style, H - 150 - 21 * cell, cell);
  const edge = fringe(style, H - 150, cell);
  const head = text('Мій рік у дорозі', { y: above.height + 210, size: 104, color: c.ink, font: 'display', one: true });
  const year = text(`${v.year}: ${sayTitle(v).name}`, { y: head.bottom + 84, size: 58, color: c.sub, one: true });
  const facts: [number, string][] = [
    [v.days, `${daysWord(v.days)} не вдома`],
    [v.trips, plural(v.trips, 'поїздка', 'поїздки', 'поїздок')],
    [v.places.length, plural(v.places.length, 'країна', 'країни', 'країн')],
    [v.crossings, `${plural(v.crossings, 'раз', 'рази', 'разів')} через кордон`],
  ];
  const top = year.bottom + 90;
  const column = ROOM / 2;
  const cells = facts.flatMap(([value, label], i): Layer[] => {
    const x = PAD + (i % 2) * column;
    const y = top + Math.floor(i / 2) * 300;
    const n = number(String(value), x, y, { width: column - 60, height: 150 }, c);
    return [n.layer, text(label, { x, y: n.bottom + 62, size: 46, color: c.ink, max: column - 20, one: true }).layer];
  });
  const foot = H - 150 - 21 * cell - 30;
  return page(
    'total',
    [
      floor(c.bg),
      above.layer,
      bottom.layer,
      edge.layer,
      head.layer,
      year.layer,
      ...cells,
      sign(c, foot - 170, 140, TAGLINE),
      stork(790, foot + 26, 0.8, { mood: 'happy' }),
    ],
    `Мій рік у дорозі ${v.year}: ${facts.map(([value, label]) => `${value} ${label}`).join(', ')}`,
    c.bg,
    c.bg,
    false,
  );
}
