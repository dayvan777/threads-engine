// One circle, 100 km in radius, 73 million people: the most crowded 100 km circle on Earth.
// Own calculation (reels/calc/hundred.py): NASA SEDAC Gridded Population of the World v4 (rev. 11, population count 2020,
// 0.25° cells, world total 7.97 billion), split into 0.05° sub-cells with a Natural Earth 10m land mask and GeoNames
// places as weights (cell totals preserved). For each of 229,248 populated cells: everyone within 100 km (great circle);
// regional peaks refined to 0.01°. Best point 22.97°N 113.63°E, in Dongguan, Guangdong: 72.7 million people,
// 0.91% of the world (1 in 110), on 0.006% of Earth's surface. 2020 census cross-check for the same circle: about 76 million.
// Canada + Australia: about 69 million people (2025) on 17.7 million km²; the circle is 31,416 km², 560 times smaller.
// Runners-up (best point in each region): Shanghai–Suzhou 66.4 M, Dhaka 63.3, Delhi region 61.8, Jakarta–Bandung 59.5,
// Bihar 57.9. Centred on a city: Tokyo 43.7, Cairo 43.6, New York 21.5, London 21.8, Paris 14.8, Sydney 4.7.
// The split into sub-cells moves these by a few percent: read them as about 73, 66, 63 and 62 million.
const D = await fetch('/stories/hundred/data.json').then(r => r.json());
const [SPOT, SH, DH, DL] = D.peaks.slice(0, 4).map(p => p.at), PAC = [-175, 5];
const cl = x => Math.max(0, Math.min(1, x)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const G0 = 15.3, G1 = 20.8, rad = t => 100 * cl((t - G0) / (G1 - G0)), tc = km => G0 + (G1 - G0) * km / 100;
const inside = r => { const i = Math.min(D.rs.length - 2, Math.floor(r)), f = r - i; return D.cum[i] + (D.cum[i + 1] - D.cum[i]) * f; };
const CITIES = D.places;
const LAB = { Dongguan: [.2, .09], Guangzhou: [0, .1], Foshan: [-.06, -.1], Zhongshan: [0, -.1], Shenzhen: [.06, .1], Jiangmen: [-.08, -.1], Zhuhai: [-.2, .02], Huizhou: [0, .1], Macau: [-.02, -.11], 'Hong Kong': [.1, -.1] };
const POPC = ['#ecd79a', '#dca933', '#c8602c', '#7a1d14'];
const RSW = 100 / 6371 / 1.1;                                // heat sweep radius that keeps pace with a 100 km circle
const fine = (show, sweep) => ({ data: 'fine', show, log: true, scale: [1500, 4e5], colors: POPC, r: [.2, .66], opacity: .95, ...(sweep ? { sweep: { ...sweep, max: RSW, soft: .0012 } } : {}) });
const world = show => ({ data: 'pop', show, log: true, scale: [30000, 9e6], colors: POPC, r: [.2, .66], opacity: .9 });
const circle = (center, grow, show, ease) => ({ circle: { center, km: 100, grow, ...(ease ? { ease } : {}) }, show, color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.06)' });
const Z = 23000, E = 43.81, KM = .9757;                      // KM: 100 km in degrees of longitude at the spot
// runners-up: a = camera leaves, c = circle starts, hit = number lands, b = everything gone
const RUN = [{ P: SH, a: 28.2, c: 29.2, hit: 30.55, b: 31.7, n: '66 MILLION' }, { P: DH, a: 31.45, c: 32.1, hit: 32.65, b: 33.75, n: '63 MILLION' }, { P: DL, a: 33.45, c: 34.0, hit: 34.45, b: 35.75, n: '62 MILLION' }];

export default {
  duration: E,
  fps: 60,
  focusY: 880,
  rivers: false,
  detail: { from: 6000, land: 'land10' },
  camera: [
    [0, SPOT[0], SPOT[1], 17000],
    [1.15, SPOT[0], SPOT[1], Z, 'io'],
    [1.55, SPOT[0], SPOT[1], Z * 1.01, 'lin'],
    [2.5, PAC[0], PAC[1], 360, 'fly'],
    [6.9, PAC[0] + 3, PAC[1], 366, 'lin'],
    [8.0, 100, 24, 430, 'io'],
    [9.6, 96, 24, 440, 'lin'],
    [10.7, 113, 29, 1700, 'fly'],
    [11.0, 113, 28.8, 1730, 'lin'],
    [12.0, 113.7, 22.8, 13000, 'fly'],
    [14.1, 113.7, 22.8, 13500, 'lin'],
    [15.2, SPOT[0], SPOT[1], Z, 'io'],
    [28.2, SPOT[0], SPOT[1], Z * 1.02, 'lin'],
    [29.2, SH[0], SH[1], Z, 'fly'], [31.45, SH[0], SH[1], Z * 1.01, 'lin'],
    [32.2, DH[0], DH[1], Z, 'fly'], [33.45, DH[0], DH[1], Z * 1.01, 'lin'],
    [34.1, DL[0], DL[1], Z, 'fly'], [35.3, DL[0], DL[1], Z * 1.01, 'lin'],
    [36.6, 104, 22, 330, 'fly'],
    [E, 112, 22, 330, 'lin'],
  ],
  shakes: [[1.0, 7], [3.5, 5], [21.1, 8], [30.55, 5], [32.65, 5], [34.45, 5]],
  heat: [
    fine([0.3, 2.2], { from: SPOT, t: [0.35, 1.15] }),
    { data: 'p100', show: [7.1, 9.7], log: true, scale: [.3, 72.6], colors: ['#ecd79a', '#dca933', '#b23b2b', '#4d1711'], r: [.15, .56], sweep: { from: SPOT, t: [7.3, 9.1], max: Math.PI }, opacity: .92 },
    world([9.9, 11.4]),
    fine([11.5, 15.25]),
    fine([G0, 28.6], { from: SPOT, t: [G0, G1] }),
    ...RUN.map(r => fine([r.c - .2, r.b], { from: r.P, t: [r.c, r.c + .6] })),
    world([35.9, E]),
  ],
  highlights: [
    { geo: { country: '124' }, style: 'gold', show: [2.4, 6.9], fade: .35, edgeWidth: 2.2 },
    { geo: { country: '036' }, style: 'gold', show: [2.95, 6.9], fade: .35, edgeWidth: 2.2 },
  ],
  outlines: [
    circle(SPOT, [0.35, 1.15], [0.35, 6.9], 'lin'),
    circle(SPOT, [G0, G1], [G0, 28.6], 'lin'),
    ...RUN.map(r => circle(r.P, [r.c, r.c + .6], [r.c, r.b], 'lin')),
  ],
  routes: [
    { from: SPOT, to: [SPOT[0] + KM, SPOT[1]], show: [0.75, 2.1], draw: [0.75, 1.2], width: 5, color: '#2a2620', headR: 0 },
    { from: [SPOT[0] - KM, SPOT[1]], to: [SPOT[0] + KM, SPOT[1]], show: [25.3, 28.4], draw: [25.4, 27.1], width: 6, color: '#2a2620', dash: '4 12', headR: 13 },
  ],
  marks: [
    { at: SPOT, kind: 'xred', show: [0.35, 2.2], size: 13 },
    { at: SPOT, kind: 'pulse', show: [2.5, 9.6] }, { at: SPOT, kind: 'xred', show: [2.5, 9.6], size: 9 },
    { at: SPOT, kind: 'pulse', show: [10.4, 16.2] }, { at: SPOT, kind: 'xred', show: [10.4, 28.6], size: 13 },
    ...['Guangzhou', 'Shenzhen', 'Hong Kong'].map(n => ({ at: CITIES.find(c => c.name === n).at, kind: 'x', show: [12.0, 15.0], size: 9 })),
    ...CITIES.map(c => ({ at: c.at, kind: 'x', show: [tc(c.km), 28.4], size: 8 })),
    ...RUN.map(r => ({ at: r.P, kind: 'xred', show: [r.c - .1, r.b], size: 13 })),
    { at: [121.47, 31.23], kind: 'x', show: [29.1, 31.6], size: 9 }, { at: [77.21, 28.61], kind: 'x', show: [34.0, 35.6], size: 9 },
  ],
  labels: [
    { text: 'C H I N A', at: [106, 34.5], size: 44, cls: 'big', show: [10.3, 11.3] },
    { text: 'GUANGZHOU', at: [113.26, 23.3], size: 26, cls: 'big', show: [12.0, 15.0] },
    { text: 'SHENZHEN', at: [114.2, 22.72], size: 26, cls: 'big', show: [12.0, 15.0] },
    { text: 'HONG KONG', at: [114.35, 22.14], size: 26, cls: 'big', show: [12.0, 15.0] },
    ...CITIES.map(c => ({ text: c.name.toUpperCase(), at: [c.at[0] + LAB[c.name][0], c.at[1] + LAB[c.name][1]], size: 23, cls: 'big', show: [tc(c.km) + .1, 28.3] })),
    { text: 'SHANGHAI', at: [121.47, 31.12], size: 26, cls: 'big', show: [29.1, 31.6] },
    { text: 'SUZHOU', at: [120.6, 31.2], size: 22, cls: 'big', show: [29.3, 31.6] },
    { text: 'DHAKA', at: [DH[0], DH[1] - .13], size: 26, cls: 'big', show: [32.1, 33.65] },
    { text: 'DELHI', at: [77.21, 28.5], size: 26, cls: 'big', show: [34.0, 35.6] },
    { text: 'MEERUT', at: [77.75, 29.1], size: 22, cls: 'big', show: [34.1, 35.6] },
  ],
  tags: [
    { text: '100 KM', at: [SPOT[0] + .52, SPOT[1]], dx: -70, dy: -44, cls: 'paper', rot: -2, show: [1.15, 2.0] },
    { text: '73 MILLION', screen: [90, 1272], at: SPOT, cls: 'red huge', rot: -4, show: [1.0, 2.45] },
    { text: 'CANADA · 41 MILLION', at: [-100, 57], dx: -150, dy: 50, cls: 'paper', rot: -2, show: [2.5, 6.8] },
    { text: 'AUSTRALIA · 28 MILLION', at: [134, -25], dx: -130, dy: -20, cls: 'paper', rot: 1.5, show: [3.0, 6.8] },
    { text: 'THIS CIRCLE: 73 MILLION', at: SPOT, dx: -30, dy: 150, cls: 'red xl', rot: -3, show: [2.6, 6.8], leader: true },
    { text: 'CANADA + AUSTRALIA: 69 MILLION', screen: [90, 1272], at: SPOT, cls: 'dark xl', rot: 1.5, show: [3.5, 5.2] },
    { text: '560× SMALLER', screen: [90, 1272], at: SPOT, cls: 'red huge', rot: -4, show: [5.3, 6.8] },
    { text: t => 'SPOTS CHECKED: ' + Math.round(D.points * io(cl((t - 7.3) / 1.8))).toLocaleString('en-US'), screen: [90, 1180], at: SPOT, cls: 'dark xl', rot: -2, show: [7.3, 9.5] },
    { text: 'DARKER = MORE PEOPLE WITHIN 100 KM', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [7.8, 9.5] },
    { text: 'THE SPOT', at: SPOT, dx: 60, dy: -150, cls: 'red xl', rot: -4, show: [12.0, 14.9], leader: true },
    { text: 'DONGGUAN · 10 MILLION PEOPLE', screen: [90, 1262], at: SPOT, cls: 'dark xl', rot: 1.5, show: [12.2, 14.9] },
    { text: '100 KM', at: [SPOT[0] + .52, SPOT[1]], dx: -70, dy: -44, cls: 'paper', rot: -2, show: [20.6, 25.2] },
    { text: 'EVERY DOT = PEOPLE', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [15.8, 20.6] },
    { text: '73 MILLION', screen: [90, 1130], at: SPOT, cls: 'red huge', rot: -4, show: [21.1, 28.1] },
    { text: '1 IN 110 HUMANS', screen: [90, 1262], at: SPOT, cls: 'dark xl', rot: 1.5, show: [23.0, 25.2] },
    { text: '200 KM ACROSS · A 2-HOUR DRIVE', screen: [90, 1262], at: SPOT, cls: 'dark xl', rot: 1.5, show: [25.35, 28.1] },
    ...RUN.map(r => ({ text: r.n, screen: [90, 1272], at: r.P, cls: 'red huge', rot: -4, show: [r.hit, r.b + (r.P === DL ? 0 : .05)] })),
    { text: 'HOW MANY NEAR YOU?', screen: [100, 1290], at: SPOT, cls: 'red xl', rot: -3, show: [39.9, E] },
  ],
  charts: [
    { type: 'tally', show: [15.0, 22.9], x: 60, y: 236, w: 880, unit: 'million people inside', rows: 3, rowH: 60, nbW: 330, numSize: 170,
      value: t => Math.round(inside(rad(t)) / 1e6).toLocaleString('en-US'),
      items: CITIES.map(c => ({ label: c.name.toUpperCase(), t: tc(c.km) })) },
    { type: 'dots', show: [23.0, 28.1], x: 60, y: 236, w: 880, n: 110, cols: 22, fill: 1.3,
      items: [{ value: 1, cls: 'red', label: 'human inside this circle', t: 23.2 }, { value: 109, cls: 'ink', label: 'everywhere else', t: 24.0 }] },
    { type: 'bars', show: [35.5, E], x: 60, y: 500, w: 880, rowH: 66, barW: 330, labW: 300, title: 'People within 100 km', max: 73, fmt: v => Math.round(v) + ' M', grow: .5,
      note: 'OWN CALCULATION · NASA GPW v4 · 2020',
      items: [
        { label: 'THE SPOT', value: 73, cls: 'red', t: 35.55 }, { label: 'SHANGHAI DELTA', value: 66, t: 35.7 }, { label: 'DHAKA', value: 63, t: 35.85 }, { label: 'DELHI', value: 62, t: 36.0 },
        { label: 'TOKYO', value: 44, t: 36.25 }, { label: 'NEW YORK', value: 22, cls: 'ink', t: 37.5 }, { label: 'LONDON', value: 22, cls: 'ink', t: 38.0 }, { label: 'SYDNEY', value: 5, cls: 'ink', t: 39.3 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'One circle.', show: [0.25, 4.4] },
    { fig: 'FIG. 02', text: '100 km.', sub: 'In radius', show: [4.5, 6.85] },
    { fig: 'FIG. 03', text: 'Every spot.', sub: 'Checked one by one', show: [6.95, 9.55] },
    { fig: 'FIG. 04', text: 'Dongguan.', sub: 'Southern China', show: [9.65, 13.95] },
    { fig: 'FIG. 05', text: 'Count them.', sub: 'Radius: 100 km', show: [14.0, 14.95] },
    { fig: 'FIG. 06', text: 'Runners-up.', sub: 'Best spot in each region', show: [28.2, 35.3] },
    { fig: 'FIG. 07', text: 'Your city?', show: [35.4, E] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.35, 'riser'], [0.45, 'pen'], [1.0, 'stamp'], [1.6, 'whoosh'], [2.45, 'tape'], [2.95, 'tape'], [3.5, 'hit'],
    [4.5, 'card'], [5.3, 'stamp'],
    [6.95, 'card'], [7.0, 'whoosh'], [7.3, 'counter'],
    [9.65, 'card'], [9.7, 'whoosh'], [11.05, 'whoosh_s'], [12.0, 'tape'], [12.2, 'tape'],
    [14.0, 'card'], [15.3, 'pen_long'], [15.4, 'counter'], [17.3, 'counter'], [19.2, 'counter'],
    ...CITIES.map(c => [+tc(c.km).toFixed(2), 'click']), [21.0, 'hit'], [21.1, 'stamp'], [23.0, 'tape'], [25.4, 'pen_long'],
    [28.2, 'card'], [28.25, 'whoosh'], ...RUN.flatMap((r, i) => [...(i ? [[r.a, 'whoosh_s']] : []), [r.c, 'pen'], [r.hit, 'hit']]),
    [35.4, 'card'], [35.45, 'whoosh'], [35.55, 'click'], [35.7, 'click'], [35.85, 'click'], [36.0, 'click'], [36.25, 'click'], [37.5, 'click'], [38.0, 'click'], [39.3, 'click'], [39.9, 'swell'],
  ],
};
