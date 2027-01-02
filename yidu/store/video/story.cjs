/**
 * Ролик «Вже їду» для сторіс, TikTok і Threads: 1080 на 1920, шістнадцять секунд.
 * Кожен кадр це малюнок від часу `t`, тож його можна перевірити будь-де й зібрати скільки завгодно разів.
 * Важливе тримаємо між 250 і 1500 точками: вище й нижче застосунки кладуть свої кнопки.
 */
const { load } = require('../../scripts/load.cjs');

const { light } = load('theme/tokens.ts');
const { FONT } = load('theme/type.ts');
const { at, felt } = load('art/shape.ts');
const { circle, STORK, storkArt } = load('art/stork.ts');
const { cloudArt, hills, LAND, sewButton, TILE } = load('art/scene.ts');
const { gateArm, gatePost, HINGE } = load('art/icons.ts');
const { inBeak } = load('art/props.ts');
const { bed, coach } = load('art/stickers.ts');
const { LOGO, logoArt } = load('art/logo.ts');
const { rushnyk } = load('art/rushnyk.ts');
const { wordWidth } = load('art/words.ts');
const { THREAD: C } = load('art/thread.ts');
const { FELT, number, skyGround, stars, styleFor, text } = load('art/cards/stage.ts');

const [W, H] = [1080, 1920];
const LENGTH = 16;
const ROAD = 1500;

const clamp = (v) => Math.min(1, Math.max(0, v));
const ramp = (t, from, to) => clamp((t - from) / (to - from));
const ease = (p) => 1 - (1 - p) ** 3;
const glide = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
/** Вискочити, трохи перелетіти й сісти на місце. */
const pop = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(9 * p));
const block = (x, y, width, height, fill, more) => ({ d: `M${x} ${y}h${width}v${height}h${-width}Z`, fill, ...more });
const round = (x, y, w, h, r) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
/** Частина, яка росте з точки (x, y). */
const grow = (x, y, k, kids, more) => (k <= 0 ? at(0, 0, []) : at(x, y, [at(-x, -y, kids)], { scale: k, ...more }));
const words = (value, y, size, color, more = {}) =>
  text(value, { x: W / 2, y, size, color, anchor: 'middle', max: 940, ...more }).layer.art;

/** Повідомлення: клапоть повсті з хвостиком. */
function bubble(value, x, y, { right, face, edge, ink, size = 74 }) {
  const width = wordWidth(value, FONT.strong, size) + 92;
  const left = right ? x - width : x;
  const tail = right
    ? `M${x - 70} ${y + 108}L${x - 4} ${y + 156}L${x - 20} ${y + 84}Z`
    : `M${x + 70} ${y + 108}L${x + 4} ${y + 156}L${x + 20} ${y + 84}Z`;
  return [
    at(0, 7, [{ d: tail, fill: edge }]),
    ...felt(round(left, y, width, 124, 46), { fill: face, edge, thick: 7 }),
    { d: tail, fill: face },
    { text: value, x: left + 46, y: y + 62 + size * 0.34, size, font: FONT.strong, fill: ink },
  ];
}
const WHITE = { face: C.white, edge: '#9FB0CC', ink: C.navy };
const YELLOW = { face: C.yellow, edge: C.yellowEdge, ink: C.navy };

/** Правіше в TikTok і Reels стоять їхні кнопки: там нічого важливого. */
const SAFE = 930;
/** Репліка водія: хвостик іде вниз, до кабіни. */
const says = (value) => {
  const width = wordWidth(value, FONT.strong, 58) + 88;
  const left = Math.min(540, SAFE - width);
  const tail = 'M604 984L584 1128L704 984Z';
  return [
    at(0, 7, [{ d: tail, fill: WHITE.edge }]),
    ...felt(round(left, 880, width, 116, 44), { fill: WHITE.face, edge: WHITE.edge, thick: 7 }),
    { d: tail, fill: WHITE.face },
    { text: value, x: left + 44, y: 958, size: 58, font: FONT.strong, fill: WHITE.ink },
  ];
};

const room = stars(1180, 34);
/** 0–4 с. «Ти вже їдеш?» застає Клека в ліжку. */
function bedroom(t) {
  const mood = t < 0.75 ? 'sleep' : t < 1.2 ? 'wow' : t < 1.95 ? 'ok' : t < 2.75 ? 'happy' : 'sleep';
  const up = ease(ramp(t, 0.7, 0.95)) * (1 - ease(ramp(t, 2.6, 3)));
  const asleep = 1 - clamp(up * 4);
  const toes = Math.sin(t * 7) * 9 * (t > 1.9 ? 1 : 0.35);
  const ask = ramp(t, 0.25, 0.85);
  const typing = t > 1.15 && t < 1.95;
  const dot = (i) => circle(0, -Math.max(0, Math.sin((t - i * 0.14) * 11)) * 15, 13);
  return [
    block(0, 0, W, H, FELT.navy.bg),
    ...room,
    { d: 'M930 190C888 197 865 235 878 275C891 316 935 333 970 310C939 306 914 285 909 251C906 229 912 207 930 190Z', fill: '#FFE7A3' },
    ...felt(`M0 ${ROAD - 20}H${W}V${H + 40}H0Z`, {
      fill: '#2A3A66',
      edge: '#2A3A66',
      seam: '#5B6FA8',
      inset: 16,
      width: 4,
      dash: [18, 14],
      thick: 0,
    }),
    at(36, 850, bed({ mood, head: -4 - up * 9, toes }), { scale: 2.06 }),
    ...[0, 1, 2].map((i) => {
      const p = (((t * 0.55 + i / 3) % 1) + 1) % 1;
      const size = 50 + p * 46;
      return {
        text: 'z',
        x: 330 - p * 120 + Math.sin(p * 7) * 16,
        y: 1000 - p * 230,
        size,
        font: FONT.display,
        fill: '#8FA6D8',
        opacity: asleep * Math.sin(Math.PI * p),
      };
    }),
    { text: 'Мама', x: 104, y: 286, size: 44, font: FONT.strong, fill: '#C9D6F2', opacity: clamp(ask * 3) },
    grow(90, 440, pop(ask), bubble('Ти вже їдеш?', 84, 312, WHITE)),
    ...(typing
      ? [
          grow(990, 680, pop(ramp(t, 1.15, 1.6)), [
            ...felt(round(806, 520, 190, 124, 46), { fill: YELLOW.face, edge: YELLOW.edge, thick: 7 }),
            ...[0, 1, 2].map((i) => at(856 + i * 46, 588, [{ d: dot(i), fill: C.navy }])),
          ]),
        ]
      : []),
    grow(990, 680, pop(ramp(t, 1.95, 2.5)), bubble('Вже їду', 996, 520, { ...YELLOW, right: true, size: 92 })),
  ];
}

const LANDS = { go: hills(light.scene.go, W / 2.7 + TILE), warn: hills(light.scene.warn, W / 2.7 + TILE) };
/** Скільки точок автобус уже проїхав: рушив, пригальмував біля черги, поїхав далі. */
function driven(t) {
  const v = 700;
  const slow = 7.6;
  const stop = 8.6;
  if (t < slow) return (t - 3.6) * v;
  const before = (slow - 3.6) * v;
  const s = Math.min(t, stop) - slow;
  return before + v * s - (v * s * s) / (2 * (stop - slow));
}
function landscape(kind, t, sunk) {
  const c = light.scene[kind];
  const ground = skyGround(kind);
  const gone = driven(t);
  const strip = (layer, speed) => at(-((gone * speed) % (TILE * 2.7)), ROAD - LAND * 2.7, layer.kids, { scale: 2.7 });
  const dash = 150;
  return [
    block(0, 0, W, ROAD + 10, ground.bg),
    at(880, 1090 + sunk * 210, sewButton(96, { face: c.sun, edge: c.sunEdge }), { rotate: gone / 40 }),
    at(1180 - ((gone * 0.1 + 420) % 1500), 112, cloudArt(c), { scale: 1.9 }),
    strip(LANDS[kind].far, 0.16),
    strip(LANDS[kind].mid, 0.36),
    strip(LANDS[kind].near, 0.7),
    block(0, ROAD, W, H - ROAD, c.road),
    { d: `M0 ${ROAD}H${W}`, stroke: c.roadEdge, width: 10 },
    {
      d: `M${-((gone * 1.15) % dash) - dash} ${ROAD + 168}H${W + dash}`,
      stroke: '#FFFFFF',
      width: 12,
      dash: [84, dash - 84],
      cap: 'butt',
      opacity: 0.85,
    },
  ];
}

const QUEUE = [5, 6, 7, 8, 9, 10, 12, 15, 18, 20, 25, 28, 30, 35, 36, 40, 45, 46, 47];
const HEAD = { x: 110, room: { width: 860, height: 400 } };
/** Число, яке вишивається зліва направо. */
const stitched = (value, y0, c, p) => {
  const n = number(String(value), HEAD.x, y0, HEAD.room, c, true);
  const { x, y, width, height } = n.layer.box;
  return { clip: `M${x - 10} ${y - 20}h${(width + 20) * p}v${height + 40}h${-(width + 20) * p}Z`, kids: n.layer.art };
};

/** 4–12 с. Одна дорога: спершу синє небо й дні, потім вечір, черга й «ще п'ять». */
function road(t) {
  const go = skyGround('go');
  const warn = skyGround('warn');
  const dusk = glide(ramp(t, 7.2, 8));
  const arrive = ease(ramp(t, 3.9, 4.9));
  const leave = ramp(t, 11, 11.7) ** 2;
  const moving = t < 8.5 || leave > 0;
  const busX = -700 + arrive * 860 - dusk * 130 + leave * 1300;
  const bounce = moving ? Math.sin(t * 21) * 3.5 : 0;
  const lift = pop(ramp(t, 10.85, 11.45)) * 64;
  const post = W - 430 + (1 - glide(ramp(t, 7.9, 8.6))) * 700;
  const step = Math.min(QUEUE.length - 1, Math.floor(ramp(t, 8.75, 10.15) * QUEUE.length));
  const calm = 1 - ramp(t, 11.25, 11.45);
  const driver = t < 10.3 ? pop(ramp(t, 8.35, 8.9)) * (1 - ramp(t, 10.15, 10.28)) : pop(ramp(t, 10.3, 10.8)) * (1 - ramp(t, 10.95, 11.1));
  return [
    ...landscape('go', t, 0),
    // Вечір під'їжджає новим клаптем, пришитим до дня: самі кольори, змішані навпіл, дають сірий.
    ...(dusk
      ? [
          { clip: `M${W * (1 - dusk)} 0H${W}V${H}H${W * (1 - dusk)}Z`, kids: landscape('warn', t, ramp(t, 7.9, 10.4)) },
          ...(dusk < 1 ? [{ d: `M${W * (1 - dusk)} 0V${H}`, stroke: '#FFFFFF', width: 7, dash: [30, 20], cap: 'butt' }] : []),
        ]
      : []),
    {
      opacity: 1 - ramp(t, 7.2, 7.45),
      kids: [grow(W / 2, 330, pop(ramp(t, 4.15, 4.7)), words('А тепер справді', 340, 110, go.ink, { font: 'display', one: true }))],
    },
    ...(t > 4.6 && t < 7.5
      ? [
          {
            opacity: 1 - ramp(t, 7.2, 7.45),
            kids: [
              stitched(75, 430, go, glide(ramp(t, 4.6, 5.5))),
              { opacity: ramp(t, 5.3, 5.6), kids: words('днів ще можна бути в Європі', 950, 66, go.ink) },
            ],
          },
        ]
      : []),
    ...(t > 8.3
      ? [
          {
            opacity: calm * ramp(t, 8.5, 8.7),
            kids: [stitched(QUEUE[step], 290, warn, 1), ...words('хвилин на кордоні', 812, 66, warn.ink)],
          },
        ]
      : []),
    at(post, ROAD - 66 * 4.4, [...gatePost, at(HINGE[0], HINGE[1], [at(-HINGE[0], -HINGE[1], gateArm)], { rotate: lift })], { scale: 4.4 }),
    at(
      busX,
      ROAD - 300 * 1.38 + 20 + bounce,
      coach({ mood: t > 8.9 && t < 10.9 ? (t > 10.3 ? 'worry' : 'sleep') : 'happy', spin: driven(t) * 1.4 + leave * 1400 }),
      { scale: 1.38 },
    ),
    grow(600, 1130, driver, says(t < 10.3 ? 'Стоїмо п’ять хвилин' : 'Ще п’ять')),
  ];
}

const STYLE = styleFor('naddnipro');
const ROWS = rushnyk(
  [
    { id: 'a', code: 'PL', days: 12, label: '' },
    { id: 'b', code: 'AT', days: 7, label: '' },
    { id: 'c', code: 'SK', days: 21, label: '' },
    { id: 'd', code: 'CZ', days: 5, label: '' },
  ],
  STYLE,
  { width: W, cell: 12, label: 40, margin: 0 },
).bands;
const LABELS = ['Польща, 12 днів', 'Австрія, 7 днів', 'Словаччина, 21 день', 'Чехія, 5 днів'];
/** Свій штамп, не схожий на прикордонний: без зірок, кодів і номерів. */
const seal = (() => {
  const ink = '#1D3F8F';
  return [
    { d: round(-370, -190, 740, 380, 44), fill: '#FFF8E8' },
    { d: round(-370, -190, 740, 380, 44), stroke: ink, width: 16 },
    { d: round(-340, -160, 680, 320, 28), stroke: ink, width: 5 },
    { text: 'Кордон', x: 0, y: -18, size: 128, font: FONT.display, fill: ink, anchor: 'middle' },
    { text: 'позаду', x: 0, y: 108, size: 128, font: FONT.display, fill: ink, anchor: 'middle' },
  ];
})();

/** 12–14 с. Поїздка стає рядком рушника. */
function cloth(t) {
  const top = 540;
  const sewn = glide(ramp(t, 12.85, 13.75));
  return [
    block(0, 0, W, H, STYLE.cloth),
    ...words('Кожна поїздка', 330, 92, '#2A2320', { font: 'display' }),
    ...words('стає рядком', 440, 92, '#2A2320', { font: 'display' }),
    ...ROWS.flatMap((b, i) => {
      const line = [
        at(0, top, b.art),
        at(54, top, [{ d: b.daysPath, stroke: b.daysColor, width: 4 }]),
        { text: LABELS[i], x: 60, y: top + b.textY - 2, size: 38, font: FONT.strong, fill: '#5A4D40' },
      ];
      if (i) return line;
      const y = top + b.y - 6;
      return [
        { clip: `M0 ${y}H${W * sewn}V${y + b.height}H0Z`, kids: line },
        ...(sewn > 0 && sewn < 1
          ? [
              at(W * sewn, y + 30 + Math.abs(Math.sin(t * 22)) * 190, [
                { d: 'M0 0L92 -92', stroke: '#8E9BB3', width: 15 },
                { d: 'M78 -78L86 -86', stroke: '#FFFFFF', width: 5 },
              ]),
            ]
          : []),
      ];
    }),
  ];
}

const LOGO_COLORS = { ...skyGround('go').logo };
/** 14–16 с. Назва, одне речення і Клек із торбою. */
function finale(t) {
  const go = skyGround('go');
  const c = light.scene.go;
  const k = 720 / LOGO.width;
  const [left, top] = [(W - 720) / 2, 400];
  const letters = logoArt(LOGO_COLORS);
  const drop = (i) => pop(ramp(t, 14.45 + i * 0.16, 14.95 + i * 0.16));
  const walk = glide(ramp(t, 14.05, 15.1));
  const legs = Math.sin(t * 15) * 24 * (walk < 1 ? 1 : 0);
  const { far, mid, near } = LANDS.go;
  const strip = (layer) => at(-420, ROAD - LAND * 2.7, layer.kids, { scale: 2.7 });
  return [
    block(0, 0, W, H, go.bg),
    at(840, 1140, sewButton(96, { face: c.sun, edge: c.sunEdge }), { rotate: t * 12 }),
    strip(far),
    strip(mid),
    strip(near),
    block(0, ROAD, W, H - ROAD, c.road),
    { d: `M0 ${ROAD}H${W}`, stroke: c.roadEdge, width: 10 },
    { d: `M-40 ${ROAD + 168}H${W}`, stroke: '#FFFFFF', width: 12, dash: [84, 66], cap: 'butt', opacity: 0.85 },
    at(
      left - LOGO.x * k,
      top - LOGO.y * k,
      [...letters.slice(0, 3), ...letters.slice(3, 5).map((dot, i) => ({ ...dot, y: dot.y - (1 - drop(i)) * 1500 })), ...letters.slice(5)],
      { scale: k },
    ),
    {
      opacity: ramp(t, 14.7, 15),
      kids: [...words('Дні безвізу, черги й кордон', 960, 62, go.ink), ...words('Скоро в App Store', 1046, 46, go.sub, { font: 'text' })],
    },
    at(
      -360 + walk * 700,
      ROAD + 24 - STORK.ground * 1.12,
      storkArt({
        mood: 'happy',
        legs: [legs, -legs],
        head: legs / 9,
        wing: walk < 1 ? 0 : 42 * Math.abs(Math.sin((t - 15.1) * 9)),
        held: [inBeak.bag],
      }),
      { scale: 1.12 },
    ),
  ];
}

/** Ковдра в горошок накриває ніч і відкриває дорогу. */
function blanket(t) {
  const p = t < 3.75 ? 1 - ease(ramp(t, 3.35, 3.7)) : -ease(ramp(t, 3.85, 4.2));
  if (t < 3.35 || p <= -1) return [];
  const y = p * (H + 160);
  const edge = `M-40 ${y}C180 ${y - 90} 360 ${y - 90} 540 ${y - 20}C720 ${y + 50} 900 ${y + 40} 1120 ${y - 50}V${y + H + 160}H-40Z`;
  const dots = Array.from({ length: 84 }, (_, i) =>
    circle(40 + (i % 7) * 170 + (Math.floor(i / 7) % 2) * 85, y + 110 + Math.floor(i / 7) * 168, 40),
  ).join('');
  return felt(edge, {
    fill: C.red,
    edge: C.redEdge,
    seam: '#FFC3B8',
    inset: 34,
    width: 7,
    dash: [34, 24],
    thick: 0,
    print: [{ d: dots, fill: C.white }],
  });
}

/** Полотно заходить зубцями: праворуч від краю ще видно попередній кадр. */
function wipe(t, from, to, kids) {
  const p = glide(ramp(t, from, to));
  if (p <= 0) return [];
  const x = p * (W + 80);
  const teeth = Array.from({ length: 25 }, (_, i) => `L${x - (i % 2 ? 0 : 60)} ${i * 80}`).join('');
  return [{ clip: `M0 0${teeth}V${H}H0Z`, kids }];
}

/** Штамп падає зі швидкістю, ставиться й трохи пружинить. */
function thud(t) {
  const p = ramp(t, 11.45, 11.62);
  if (!p) return [];
  const k = p < 1 ? 2.6 - 1.6 * p ** 2 : 1 + Math.exp(-(t - 11.62) * 14) * 0.05 * Math.cos((t - 11.62) * 50);
  return [at(W / 2, 660, seal, { scale: k, rotate: -8, opacity: clamp(p * 2.5) })];
}

function frame(t) {
  if (t < 3.75) return [...bedroom(t), ...blanket(t)];
  if (t < 12.35) return [...road(t), ...thud(t), ...blanket(t)];
  if (t < 12.85) return [...road(12.35), ...thud(12.35), ...wipe(t, 12.35, 12.8, cloth(t))];
  if (t < 14) return cloth(t);
  return [...cloth(14), ...wipe(t, 14, 14.4, finale(t))];
}

/** Звуки самого застосунку й мить, коли кожен починається. */
const SOUNDS = [
  ['tick', 0.28, 1],
  ['tick', 1.97, 1],
  ['stitch', 4.6, 0.8],
  ['tick', 8.38, 0.9],
  ...QUEUE.slice(1).map((_, i) => ['tick', 8.75 + ((i + 1) * 1.4) / QUEUE.length, 0.28]),
  ['tick', 10.32, 0.9],
  ['clack', 10.88, 1],
  ['stamp', 11.56, 1.2],
  ['stitch', 12.85, 0.9],
  ['tick', 14.55, 0.9],
  ['tick', 14.71, 0.9],
  ['success', 14.85, 0.9],
];

module.exports = { frame, LENGTH, SIZE: { x: 0, y: 0, width: W, height: H }, SOUNDS };
