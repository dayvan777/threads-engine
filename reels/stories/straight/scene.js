// Borders drawn with a ruler. Own calculation (reels/calc/straight.py) on Natural Earth 1:10m (world-atlas countries-10m):
// a stretch of land border counts as straight when every vertex stays within 1 km of the chord, over at least 50 km,
// measured on a local flat map (x = lon·cos lat), so lines of latitude count as straight.
// - Land borders: 233,014 km. Straight: 44,088 km = 18.9% (almost 1 km in 5). 18.1-21.5% for a 0.5-2 km tolerance.
// - Africa: 23,639 km of the straight km = 53.6% (51-56% across all settings tried).
// - Egypt 80% straight, Libya 70%, Mauritania 70%; USA 56%, Canada 61%, Brazil 11%, China 6%, Russia 5%, India 2%,
//   France, Germany, Spain, Italy 0%.
// - Longest straight stretch: US-Canada along 49°N, 2,013 km (122.75°W to 95.16°W). Then 141°W, 1,039 km.
// - Egypt-Sudan follows 22°N (1899 Anglo-Egyptian agreement), Egypt-Libya 25°E, Sudan-Chad 24°E.
// Colonial powers at the time the Saharan lines were fixed: France (Mauritania, Mali, Algeria, Niger, Chad),
// Italy (Libya), Britain (Egypt, Sudan).
const G = await fetch('/stories/straight/geo.json').then(r => r.json());
const cl = x => Math.max(0, Math.min(1, x)), pr = (t, a, b) => cl((t - a) / (b - a)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out = k => 1 - Math.pow(1 - k, 3), lerp = (a, b, k) => a + (b - a) * k;
const E = 44.13, fmt = v => Math.round(v).toLocaleString('en-US');

// ---- timeline anchors (voice) ----
const SCAN = [3.45, 8.25], SWEEP = [9.2, 10.7], P49 = [32.7, 35.6], P141 = [37.4, 38.3];
const DIM = [13.0, 29.6];

// ---- hook: four Saharan lines drawn with a ruler and pencil ----
const SEGS = [
  { a: [15.986, 23.445], b: [23.982, 19.497], t: [0.2, 0.68] },
  { a: [23.982, 19.497], b: [23.985, 15.721], t: [0.72, 1.0] },
  { a: [24.975, 29.238], b: [24.982, 21.996], t: [1.3, 1.72] },
  { a: [24.982, 21.996], b: [31.261, 22.001], t: [1.76, 2.1] },
  { a: [31.434, 21.996], b: [36.884, 21.996], t: [2.12, 2.38] },
];
const RULERS = [[SEGS[0].a, SEGS[0].b, 0.05, 0.92], [SEGS[1].a, SEGS[1].b, 0.58, 1.22], [SEGS[2].a, SEGS[2].b, 1.1, 1.95], [SEGS[3].a, SEGS[4].b, 1.6, 2.65]];
const dens = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
// 49th parallel and 141°W, drawn west to east / north to south
const L49 = G.us49.coordinates[0], L141 = G.us141.coordinates[0];
const partial = (pts, k) => { if (k <= 0) return [pts[0], pts[0]]; const n = pts.length - 1, f = k * n, i = Math.min(n - 1, Math.floor(f));
  const q = pts.slice(0, i + 1); q.push([lerp(pts[i][0], pts[i + 1][0], f - i), lerp(pts[i][1], pts[i + 1][1], f - i)]); return q; };

// ---- scan: borders revealed by longitude, measured as they go ----
const L0 = 45;  // the scanner starts just east of Africa and goes all the way round
const rel = lon => ((lon - L0) % 360 + 360) % 360;
const cutLines = (ml, f) => { const res = []; for (const ln of ml) { let cur = [];
  for (const p of ln) { if (f(p)) cur.push(p); else { if (cur.length > 1) res.push(cur); cur = []; } }
  if (cur.length > 1) res.push(cur); } return res; };
const hav = (a, b) => { const r = Math.PI / 180, dl = (b[1] - a[1]) * r, dn = (b[0] - a[0]) * r;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dn / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
const BSEG = []; for (const ln of G.borders_all.coordinates) for (let i = 1; i < ln.length; i++) BSEG.push([Math.max(rel(ln[i - 1][0]), rel(ln[i][0])), hav(ln[i - 1], ln[i])]);
BSEG.sort((a, b) => a[0] - b[0]); { let s = 0; for (const x of BSEG) { s += x[1]; x[1] = s; } }
const BTOT = BSEG[BSEG.length - 1][1];
const measured = cut => { let lo = 0, hi = BSEG.length; while (lo < hi) { const m = (lo + hi) >> 1; if (BSEG[m][0] <= cut) lo = m + 1; else hi = m; } return lo ? BSEG[lo - 1][1] / BTOT * 233014 : 0; };
const scanCut = t => 360 * pr(t, SCAN[0], SCAN[1]);
// straight lines sweep in west to east
const sweepLon = t => lerp(-150, 185, io(pr(t, SWEEP[0], SWEEP[1])));

let L = null;
const init = ({ el, svg }) => {
  const g = el('g', {}, svg);
  const mk = (a, p = g) => el('path', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...a }, p);
  L = {
    ink: mk({ stroke: '#2a2620', 'stroke-width': 2.6 }),
    scan: mk({ stroke: '#b23b2b', 'stroke-width': 4, 'stroke-dasharray': '14 9' }),
    grid: mk({ stroke: '#1d3b57', 'stroke-width': 4.5, 'stroke-dasharray': '12 9' }),
    restU: mk({ stroke: '#f2ede1', 'stroke-width': 11 }), rest: mk({ stroke: '#b23b2b', 'stroke-width': 6 }),
    afU: mk({ stroke: '#f2ede1', 'stroke-width': 11 }), af: mk({ stroke: '#b23b2b', 'stroke-width': 6 }),
    hookU: mk({ stroke: '#f2ede1', 'stroke-width': 14 }), hook: mk({ stroke: '#b23b2b', 'stroke-width': 9 }),
    longU: mk({ stroke: '#f2ede1', 'stroke-width': 15 }), long: mk({ stroke: '#b23b2b', 'stroke-width': 9.5 }),
    rulers: RULERS.map(() => el('g', {}, g)),
    pencil: el('g', {}, g),
  };
  for (const r of L.rulers) {
    r.innerHTML = `<rect x="-1400" y="16" width="2800" height="56" fill="rgba(42,38,32,.16)" transform="translate(6,8)"/>
      <rect x="-1400" y="12" width="2800" height="56" fill="#efe3c2" stroke="#2a2620" stroke-width="2.6"/>
      <path stroke="#2a2620" stroke-width="2"/>`;
  }
  L.pencil.innerHTML = `<g transform="translate(10,12)" opacity=".2"><path d="M0,0L44,-14H240V14H44Z" fill="#2a2620"/></g>
    <path d="M0,0L14,-4V4Z" fill="#2a2620"/><path d="M14,-4L44,-14V14L14,4Z" fill="#e6c48e" stroke="#2a2620" stroke-width="2"/>
    <rect x="44" y="-14" width="150" height="28" fill="#dca933" stroke="#2a2620" stroke-width="2.5"/>
    <path d="M44,-4.5H194M44,4.5H194" stroke="#a5761b" stroke-width="2"/>
    <rect x="194" y="-14" width="22" height="28" fill="#9a948a" stroke="#2a2620" stroke-width="2.5"/>
    <rect x="216" y="-14" width="26" height="28" rx="5" fill="#c8602c" stroke="#2a2620" stroke-width="2.5"/>`;
};
// clip ruler rectangles to the chord length via a dash of the outline: simpler to rebuild the rect each frame
const rulerAt = (n, p0, p1, v, slide) => {
  if (!p0 || !p1 || v <= 0) { n.style.opacity = 0; return; }
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const half = len / 2 + 70; n.style.opacity = v;
  const rs = n.querySelectorAll('rect'); for (const r of rs) { r.setAttribute('x', -half); r.setAttribute('width', 2 * half); }
  let ticks = ''; for (let x = -Math.floor(half / 14) * 14 + 14; x < half - 6; x += 14) ticks += `M${x},12v${x % 70 === 0 ? 24 : 12}`;
  n.querySelector('path').setAttribute('d', ticks);
  n.setAttribute('transform', `translate(${(p0[0] + p1[0]) / 2},${(p0[1] + p1[1]) / 2}) rotate(${ang}) translate(0,${slide})`);
};

export default {
  duration: E,
  fps: 60,
  focusY: 900,
  rivers: false,
  camera: [
    [0, 26, 22.4, 1700],
    [2.55, 26.2, 22.3, 1820, 'lin'],
    [3.45, 30, 27, 470, 'io'],
    [8.25, 390, 27, 470, 'lin'],
    [9.3, 352, 26, 300, 'io'],
    [12.6, 352.5, 26, 306, 'lin'],
    [13.6, 378, 6, 760, 'io'],
    [15.8, 378.5, 6, 775, 'lin'],
    [16.6, 389.5, 25.8, 2000, 'io'],
    [19.25, 389.7, 25.8, 2060, 'lin'],
    [20.1, 365, 21.5, 1020, 'io'],
    [22.1, 365.5, 21.5, 1040, 'lin'],
    [23.0, 374, 19.5, 1100, 'io'],
    [29.7, 375, 20, 1150, 'lin'],
    [31.5, 251.5, 48, 1500, 'fly'],
    [36.8, 251.7, 48, 1540, 'lin'],
    [37.6, 237, 58, 760, 'io'],
    [38.9, 237.5, 58, 770, 'lin'],
    [39.9, 345, 30, 330, 'io'],
    [E, 352, 30, 336, 'lin'],
  ],
  shakes: [[8.25, 5], [10.85, 6], [35.6, 7]],
  highlights: [
    { geo: { country: '818' }, style: 'gold', show: [16.2, 19.4] },
    { geo: { country: '434' }, style: 'gold', show: [19.6, 22.3] }, { geo: { country: '478' }, style: 'gold', show: [19.6, 22.3] },
    ...['478', '466', '012', '562', '148'].map(c => ({ geo: { country: c }, style: 'blue', show: [22.9, 27.1] })),
    { geo: { country: '434' }, style: 'goldhatch', show: [23.5, 27.1] },
    ...['818', '729'].map(c => ({ geo: { country: c }, style: 'redhatch', show: [24.1, 27.1] })),
  ],
  outlines: [],
  marks: [],
  labels: [
    { text: 'EGYPT', at: [29.5, 26.6], size: 36, cls: 'big', show: [0.3, 2.9] },
    { text: 'LIBYA', at: [17.5, 26.8], size: 36, cls: 'big', show: [0.3, 2.9] },
    { text: 'SUDAN', at: [30, 16.5], size: 36, cls: 'big', show: [0.3, 2.9] },
    { text: 'CHAD', at: [18.6, 15.5], size: 36, cls: 'big', show: [0.3, 2.9] },
    { text: 'A F R I C A', at: [20, -4], size: 34, cls: 'big', show: [13.4, 15.8] },
    { text: 'E G Y P T', at: [30, 26.2], size: 40, cls: 'big', show: [16.4, 19.3] },
    { text: 'S A H A R A', at: [12, 26.5], size: 40, cls: 'big', show: [28.4, 29.8] },
    { text: 'CANADA', at: [-106, 54.5], size: 38, cls: 'big', show: [36.6, 38.8] },
    { text: 'UNITED STATES', at: [-104, 44.2], size: 34, cls: 'big', show: [36.6, 38.8] },
  ],
  tags: [
    { text: t => 'MEASURED: ' + fmt(measured(scanCut(t))) + ' KM', screen: [90, 1262], at: [0, 0], cls: 'dark xl', rot: -2, show: [3.3, 8.6] },
    { text: '233,014 KM', screen: [90, 1130], at: [0, 0], cls: 'red huge', rot: -4, show: [8.25, 8.65] },
    { text: '18.9% STRAIGHT', screen: [90, 1262], at: [0, 0], cls: 'red huge', rot: -4, show: [10.85, 12.6] },
    { text: '44,088 KM OF RULER LINES', screen: [90, 1130], at: [0, 0], cls: 'dark xl', rot: 1.5, show: [11.2, 12.6] },
    { text: '54%', screen: [90, 1130], at: [0, 0], cls: 'red huge', rot: -4, show: [13.9, 15.85] },
    { text: "OF THE WORLD'S RULER LINES", screen: [90, 1262], at: [0, 0], cls: 'dark xl', rot: 1.5, show: [13.5, 15.85] },
    { text: '80% STRAIGHT', screen: [90, 1262], at: [0, 0], cls: 'red huge', rot: -4, show: [17.0, 19.3] },
    { text: '2,081 OF 2,590 KM', screen: [90, 1130], at: [0, 0], cls: 'dark xl', rot: 1.5, show: [17.5, 19.3] },
    { text: 'LIBYA 70%', at: [17.5, 27.5], dx: -120, dy: -10, cls: 'paper xl', rot: -2, show: [19.9, 22.2] },
    { text: 'MAURITANIA 70%', at: [-10.5, 20.5], dx: -120, dy: 30, cls: 'paper xl', rot: 2, show: [20.6, 22.2] },
    { text: 'FRANCE', at: [1, 16], dx: -60, cls: 'blue xl', rot: -2, show: [23.0, 27.0] },
    { text: 'ITALY', at: [17.5, 27.5], dx: -60, cls: 'xl', rot: 2, show: [23.6, 27.0] },
    { text: 'BRITAIN', at: [30.5, 18], dx: -70, cls: 'red xl', rot: -2, show: [24.2, 27.0] },
    { text: '25°E', at: [25, 31.2], dx: 14, dy: -10, cls: 'dark xl', rot: -2, show: [27.3, 29.8] },
    { text: '22°N', at: [33, 22], dx: -40, dy: -50, cls: 'dark xl', rot: 2, show: [27.8, 29.8] },
    { text: '24°E', at: [24, 12.5], dx: -170, dy: 0, cls: 'dark xl', rot: -2, show: [28.2, 29.8] },
    { text: t => fmt(2013 * io(pr(t, P49[0], P49[1]))) + ' KM', at: t => partial(L49, io(pr(t, P49[0], P49[1]))).at(-1), dx: -250, dy: -64, cls: 'paper xl', rot: -2, show: [P49[0], 35.75] },
    { text: '2,013 KM', screen: [90, 1262], at: [0, 0], cls: 'red huge', rot: -4, show: [35.6, 38.8] },
    { text: '49°N', at: [-114, 49], dx: -30, dy: -64, cls: 'dark xl', rot: -2, show: [35.3, 37.4] },
    { text: '141°W · 1,039 KM', at: [-141, 64], dx: 30, dy: -20, cls: 'paper xl', rot: -2, show: [37.9, 38.8] },
    { text: 'IS YOURS?', screen: [90, 1300], at: [0, 0], cls: 'red huge', rot: -4, show: [39.6, E] },
  ],
  charts: [
    { type: 'bars', show: [39.35, E], x: 60, y: 380, w: 880, rowH: 70, barW: 380, labW: 250, title: 'Share of border that is straight', max: 100, fmt: v => Math.round(v) + '%', grow: .45,
      note: 'OWN CALCULATION · NATURAL EARTH 1:10M · 1 KM / 50 KM',
      items: [
        { label: 'EGYPT', value: 80, cls: 'red', t: 39.5 }, { label: 'CANADA', value: 61, t: 39.65 }, { label: 'USA', value: 56, t: 39.8 },
        { label: 'BRAZIL', value: 11, t: 39.95 }, { label: 'CHINA', value: 6, t: 40.1 }, { label: 'RUSSIA', value: 5, t: 40.25 },
        { label: 'INDIA', value: 2, t: 40.4 }, { label: 'FRANCE', value: 0, cls: 'ink', t: 40.55 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'The Sahara.', sub: 'Borders, not roads', show: [0.2, 2.8] },
    { fig: 'FIG. 02', text: 'Every border.', sub: 'Measured on a 1:10m map', show: [2.9, 8.65] },
    { fig: 'FIG. 03', text: '1 in 5.', sub: 'Almost: 18.9% is a straight line', show: [8.75, 12.6] },
    { fig: 'FIG. 04', text: 'Africa.', sub: 'More than half of them', show: [12.7, 15.9] },
    { fig: 'FIG. 05', text: 'Egypt.', sub: 'The straightest big country', show: [16.0, 19.45] },
    { fig: 'FIG. 06', text: '70%.', sub: 'Libya and Mauritania', show: [19.55, 22.2] },
    { fig: 'FIG. 07', text: 'Empires.', sub: 'Who held the land', show: [22.3, 27.05] },
    { fig: 'FIG. 08', text: 'The grid.', sub: 'Borders on latitude and longitude', show: [27.15, 29.8] },
    { fig: 'FIG. 09', text: '49°N.', sub: 'The longest straight border', show: [29.9, 38.85] },
  ],
  stamps: [],
  update(t, ctx) {
    if (!L) init(ctx);
    const { path, projection } = ctx, P = ll => projection(ll);
    const set = (n, d, o = 1) => { n.setAttribute('d', o > 0 ? d || '' : ''); n.style.opacity = o; };
    const ML = c => ({ type: 'MultiLineString', coordinates: c });
    // hook lines
    const hk = 1 - pr(t, 3.1, 3.6);
    if (hk > 0) {
      const done = SEGS.filter(s => t > s.t[0]).map(s => partial(dens(s.a, s.b), io(pr(t, s.t[0], s.t[1]))));
      const d = path(ML(done)); set(L.hook, d, hk); set(L.hookU, d, hk);
    } else { set(L.hook, '', 0); set(L.hookU, '', 0); }
    RULERS.forEach(([a, b, t0, t1], i) => {
      const v = Math.min(out(pr(t, t0, t0 + .18)), 1 - pr(t, t1 - .2, t1));
      rulerAt(L.rulers[i], P(a), P(b), t < t1 ? v : 0, 40 * (1 - out(pr(t, t0, t0 + .22))));
    });
    // pencil: at the tip while drawing, gliding between strokes
    let tip = null, pv = 0;
    const pencilPath = [...SEGS.map(s => ({ t: s.t, a: s.a, b: s.b })), { t: P49, line: L49 }, { t: P141, line: L141 }];
    for (let i = 0; i < pencilPath.length; i++) {
      const s = pencilPath[i], nx = pencilPath[i + 1];
      const at = k => s.line ? partial(s.line, k).at(-1) : [lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k)];
      if (t >= s.t[0] - .15 && t <= s.t[1]) { tip = P(at(io(pr(t, s.t[0], s.t[1])))); pv = out(pr(t, s.t[0] - .15, s.t[0])); break; }
      if (nx && t > s.t[1] && t < nx.t[0] - .15 && nx.t[0] - s.t[1] < .5) {
        const k = io(pr(t, s.t[1], nx.t[0] - .15)), p0 = P(at(1)), p1 = P(nx.line ? nx.line[0] : nx.a);
        if (p0 && p1) tip = [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k) - 26 * Math.sin(Math.PI * k)]; pv = 1; break;
      }
      if (t > s.t[1] && t < s.t[1] + .3 && (!nx || nx.t[0] - s.t[1] >= .5)) { tip = P(at(1)); const k = pr(t, s.t[1], s.t[1] + .3); pv = 1 - k; if (tip) tip = [tip[0] + 60 * k, tip[1] - 60 * k]; break; }
    }
    if (tip && pv > 0) { L.pencil.style.opacity = pv; L.pencil.setAttribute('transform', `translate(${tip[0]},${tip[1]}) rotate(-58)`); } else L.pencil.style.opacity = 0;
    // scan: every border, measured by longitude
    const so = Math.min(out(pr(t, SCAN[0] - .2, SCAN[0] + .2)), 1 - .55 * pr(t, 12.4, 13.2));
    if (t > SCAN[0] - .2) {
      const cut = scanCut(t);
      set(L.ink, path(ML(t >= SCAN[1] ? G.borders_all.coordinates : cutLines(G.borders_all.coordinates, p => rel(p[0]) <= cut))), so);
      const lon = L0 + cut, sv = Math.min(out(pr(t, SCAN[0] - .2, SCAN[0] + .1)), 1 - pr(t, SCAN[1] - .1, SCAN[1] + .15));
      set(L.scan, sv > 0 ? path({ type: 'LineString', coordinates: Array.from({ length: 33 }, (_, i) => [lon, -80 + i * 5]) }) : '', sv);
    } else { set(L.ink, '', 0); set(L.scan, '', 0); }
    // straight lines: sweep in, Africa stays bright while the rest dims
    if (t > SWEEP[0]) {
      const cut = sweepLon(t), f = p => p[0] <= cut;
      const af = t >= SWEEP[1] ? G.straight_af.coordinates : cutLines(G.straight_af.coordinates, f);
      const rs = t >= SWEEP[1] ? G.straight_rest.coordinates : cutLines(G.straight_rest.coordinates, f);
      const ro = 1 - .75 * Math.min(pr(t, DIM[0], DIM[0] + .6), 1 - pr(t, DIM[1], DIM[1] + .8));
      const dA = path(ML(af)), dR = path(ML(rs));
      set(L.af, dA); set(L.afU, dA); set(L.rest, dR, ro); set(L.restU, dR, ro);
      const pop = 1 + 1.2 * Math.max(0, 1 - Math.abs(t - 11.0) / .35);
      L.af.setAttribute('stroke-width', 6 * pop); L.rest.setAttribute('stroke-width', 6 * pop);
    } else for (const n of [L.af, L.afU, L.rest, L.restU]) set(n, '', 0);
    // the grid behind the lines
    const gv = Math.min(out(pr(t, 27.2, 27.7)), 1 - pr(t, 29.5, 29.9));
    set(L.grid, gv > 0 ? path(ML([dens([25, 36], [25, 8]), dens([-5, 22], [45, 22]), dens([24, 26], [24, 8])])) : '', gv);
    // the 49th parallel and 141°W, drawn by the pencil
    const k49 = io(pr(t, P49[0], P49[1])), k141 = io(pr(t, P141[0], P141[1])), lv = 1 - pr(t, 39.2, 39.9);
    if (t > SWEEP[0] && t < 29.6) {
      const cut = sweepLon(t), ro = 1 - .75 * pr(t, DIM[0], DIM[0] + .6), pop = 1 + 1.2 * Math.max(0, 1 - Math.abs(t - 11.0) / .35);
      const d = path(ML(t >= SWEEP[1] ? [L49, L141] : cutLines([L49, L141], p => p[0] <= cut)));
      set(L.long, d, ro); set(L.longU, d, ro); L.long.setAttribute('stroke-width', 6 * pop); L.longU.setAttribute('stroke-width', 11);
    } else if (t > P49[0] && lv > 0) {
      const d = path(ML([partial(L49, k49), ...(k141 > 0 ? [partial(L141, k141)] : [])]));
      set(L.long, d, lv); set(L.longU, d, lv); L.longU.setAttribute('stroke-width', 15);
      L.long.setAttribute('stroke-width', 9.5 * (1 + .6 * Math.max(0, 1 - Math.abs(t - 35.6) / .3)));
    } else { set(L.long, '', 0); set(L.longU, '', 0); }
  },
  cues: [
    [0.2, 'card'], [0.2, 'pen'], [0.72, 'pen'], [1.3, 'pen'], [1.76, 'pen'], [2.12, 'pen'],
    [2.9, 'card'], [2.95, 'whoosh'], [3.5, 'counter'], [5.3, 'counter'], [7.1, 'counter'], [8.25, 'hit'],
    [8.75, 'card'], [8.8, 'whoosh'], [9.2, 'riser'], [10.85, 'stamp'], [11.2, 'tape'],
    [12.7, 'card'], [12.75, 'whoosh'], [13.5, 'tape'], [13.9, 'stamp'],
    [16.0, 'card'], [16.05, 'whoosh_s'], [17.0, 'stamp'], [17.5, 'tape'],
    [19.55, 'card'], [19.6, 'whoosh_s'], [19.9, 'tape'], [20.6, 'tape'],
    [22.3, 'card'], [22.9, 'click'], [23.6, 'click'], [24.2, 'click'],
    [27.15, 'card'], [27.3, 'tape'], [27.8, 'tape'], [28.2, 'tape'],
    [29.9, 'card'], [29.95, 'whoosh'], [32.7, 'pen_long'], [35.6, 'hit'], [35.65, 'stamp'], [37.4, 'pen'], [37.9, 'tape'],
    [39.3, 'whoosh'], [39.5, 'click'], [39.8, 'click'], [40.1, 'click'], [40.4, 'click'], [40.55, 'click'], [39.6, 'stamp'], [41.2, 'swell'],
  ],
};
