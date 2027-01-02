/**
 * Готує контури країн із відкритих даних Natural Earth (суспільне надбання), пакет world-atlas:
 *   src/data/shapes.ts        силуети для нашивок, кожен у полі 100×100
 *   src/data/europe.ts        ті самі країни на одній мапі для картинки «Моя Європа»
 *   src/data/places.json      межі для пошуку країни за координатами фотографії
 *
 * У вихідних даних Крим віднесено до Росії. Це неправда, тому півострів повертаємо Україні.
 *
 * Запуск: npm i --no-save world-atlas topojson-client d3-geo && node scripts/build-shapes.mjs
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.GEO_MODULES ? path.join(process.env.GEO_MODULES, 'x.js') : import.meta.url);
const { feature, merge } = require('topojson-client');
const { geoAzimuthalEqualArea, geoCentroid, geoConicConformal, geoArea } = require('d3-geo');
const read = (name) => JSON.parse(fs.readFileSync(require.resolve(`world-atlas/${name}.json`)));

const ISO = {
  AT: '040',
  BE: '056',
  BG: '100',
  HR: '191',
  CZ: '203',
  DK: '208',
  EE: '233',
  FI: '246',
  FR: '250',
  DE: '276',
  GR: '300',
  HU: '348',
  IS: '352',
  IT: '380',
  LV: '428',
  LI: '438',
  LT: '440',
  LU: '442',
  MT: '470',
  NL: '528',
  NO: '578',
  PL: '616',
  PT: '620',
  RO: '642',
  SK: '703',
  SI: '705',
  ES: '724',
  SE: '752',
  CH: '756',
  MD: '498',
  CY: '196',
  GB: '826',
  IE: '372',
  TR: '792',
  RS: '688',
  ME: '499',
  AL: '008',
  MK: '807',
  BA: '070',
  GE: '268',
  UA: '804',
};
const SMALL = new Set(['LI', 'LU', 'MT', 'CY']);
/** Острови цих країн це половина їхнього вигляду, тож дрібні лишаємо. */
const ISLANDS = new Set(['GR', 'HR', 'DK', 'MT', 'GB', 'EE']);

const inHome = ([x, y], code) => (code === 'IS' ? x < -12 : x > -11.5 && x < 47.5) && y > 34 && y < 71.6;

/** Крим: окремий многокутник Росії з центром біля Джанкою. Зливаємо його з Україною спільною межею. */
function ukraine(world) {
  const list = world.objects.countries.geometries;
  const ua = list.find((g) => g.id === ISO.UA);
  const ru = list.find((g) => g.id === '643');
  const whole = feature(world, ru).geometry.coordinates;
  const i = whole.findIndex((rings) => {
    const [x, y] = geoCentroid({ type: 'Polygon', coordinates: rings });
    return x > 33 && x < 36 && y > 44.4 && y < 46;
  });
  if (i < 0) throw new Error('Не знайшли Крим у даних');
  return merge(world, [ua, { type: 'Polygon', arcs: ru.arcs[i] }]);
}

/** Кіпр малюємо цілим островом, як його визнає Україна. */
const cyprus = (world) =>
  merge(
    world,
    world.objects.countries.geometries.filter((g) => /Cyprus|Dhekelia|Akrotiri/.test(g.properties.name)),
  );

function polygonsOf(world, code) {
  const g =
    code === 'UA'
      ? ukraine(world)
      : code === 'CY'
        ? cyprus(world)
        : feature(
            world,
            world.objects.countries.geometries.find((x) => x.id === ISO[code]),
          ).geometry;
  const all = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const home = all.filter((rings) => inHome(geoCentroid({ type: 'Polygon', coordinates: rings }), code));
  const area = (rings) => Math.abs(((a) => Math.min(a, 4 * Math.PI - a))(geoArea({ type: 'Polygon', coordinates: rings })));
  const most = Math.max(...home.map(area));
  const least = ISLANDS.has(code) ? 0.004 : 0.02;
  return { all: home, main: home.filter((rings) => area(rings) >= most * least) };
}

/** Спрощення Дугласа — Пекера: лишає точки, без яких контур помітно змінився б. */
function simplify(points, tolerance) {
  if (points.length < 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const far = (p, a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = dx || dy ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop();
    let best = 0;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const d = far(points[i], points[from], points[to]);
      if (d > best) [best, at] = [d, i];
    }
    if (best > tolerance) {
      keep[at] = 1;
      stack.push([from, at], [at, to]);
    }
  }
  return points.filter((_, i) => keep[i]);
}
/** Кільце замкнене: ділимо його навпіл, інакше початок і кінець збігаються і спрощувати нема чого. */
const ring = (points, tolerance) => {
  const half = points.length >> 1;
  return [...simplify(points.slice(0, half + 1), tolerance), ...simplify(points.slice(half), tolerance).slice(1)];
};

const line = (points, digits) =>
  `M${points
    .slice(0, -1)
    .map((p) => p.map((v) => +v.toFixed(digits)).join(' '))
    .join('L')}Z`;

const w50 = read('countries-50m');
const w10 = read('countries-10m');

const shapes = {};
for (const code of Object.keys(ISO)) {
  const { main } = polygonsOf(SMALL.has(code) ? w10 : w50, code);
  const geo = { type: 'MultiPolygon', coordinates: main };
  const [cx, cy] = geoCentroid(geo);
  const project = geoAzimuthalEqualArea().rotate([-cx, -cy]).scale(10000).translate([0, 0]).precision(0);
  const rings = main.map((r) => r[0].map(project));
  const xs = rings.flat().map((p) => p[0]);
  const ys = rings.flat().map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = 100 / Math.max(x1 - x0, y1 - y0);
  const dx = (100 - (x1 - x0) * k) / 2;
  const dy = (100 - (y1 - y0) * k) / 2;
  const d = rings
    .map((r) =>
      ring(
        r.map(([x, y]) => [(x - x0) * k + dx, (y - y0) * k + dy]),
        0.85,
      ),
    )
    .filter((r) => r.length > 4)
    .map((r) => line(r, 1))
    .join('');
  shapes[code] = d;
}

// Мапа: одна проєкція на всіх, щоб сусіди стикались краями.
const flat = geoConicConformal().parallels([40, 62]).rotate([-14, 0]).scale(1000).translate([0, 0]).precision(0);
const rough = Object.keys(ISO).map((code) => [code, polygonsOf(w50, code).all.map((r) => r[0].map(flat))]);
const pts = rough.flatMap(([, rs]) => rs.flat());
const [mx0, mx1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
const [my0, my1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
const mk = 1000 / (mx1 - mx0);
const map = Object.fromEntries(
  rough.map(([code, rs]) => [
    code,
    rs
      .map((r) =>
        ring(
          r.map(([x, y]) => [(x - mx0) * mk, (y - my0) * mk]),
          SMALL.has(code) ? 0.3 : 0.9,
        ),
      )
      .filter((r) => r.length > (SMALL.has(code) ? 3 : 5))
      .map((r) => line(r, 1))
      .join(''),
  ]),
);

const kosovo = w50.objects.countries.geometries.find((x) => x.properties.name === 'Kosovo');
const other = feature(w50, kosovo)
  .geometry.coordinates.map((r) =>
    line(
      ring(
        (Array.isArray(r[0][0]) ? r[0] : r).map(flat).map(([x, y]) => [(x - mx0) * mk, (y - my0) * mk]),
        0.9,
      ),
      1,
    ),
  )
  .join('');

// Пошук країни за фотографією: градуси з трьома знаками це близько ста метрів.
const places = Object.fromEntries(
  Object.keys(ISO).map((code) => [
    code,
    polygonsOf(SMALL.has(code) ? w10 : w50, code).all.map((r) => ring(r[0], 0.004).flatMap((p) => p.map((v) => Math.round(v * 1000)))),
  ]),
);

const head = '// Створено scripts/build-shapes.mjs із даних Natural Earth. Руками не правити.\n';
fs.writeFileSync(
  path.join(root, 'src/data/shapes.ts'),
  `${head}import type { CountryCode } from './countries';\n\n/** Силуети країн, кожен у полі 100×100. */\nexport const SHAPES: Record<CountryCode | 'UA', string> = ${JSON.stringify(
    shapes,
    null,
    2,
  )
    .replace(/"([A-Z]{2})":/g, '$1:')
    .replace(/"/g, "'")};\n`,
);
fs.writeFileSync(
  path.join(root, 'src/data/europe.ts'),
  `${head}import type { CountryCode } from './countries';\n\n/** Суходіл, якого немає в списку країн, щоб на мапі не було діри. */\nexport const OTHER = '${other}';\n\n/** Ті самі країни на одній мапі. */\nexport const LANDS: Record<CountryCode | 'UA', string> = ${JSON.stringify(
    map,
    null,
    2,
  )
    .replace(/"([A-Z]{2})":/g, '$1:')
    .replace(/"/g, "'")};\n`,
);
fs.writeFileSync(path.join(root, 'src/data/places.json'), JSON.stringify(places));
for (const f of ['shapes.ts', 'europe.ts', 'places.json'])
  console.log(f, `${(fs.statSync(path.join(root, 'src/data', f)).size / 1024).toFixed(0)} КБ`);
