// One straight line (a great circle) around the Earth that crosses 38 UN member states.
// Own calculation (reels/calc/line.py, line2.py): ~100,000 great circles tested against Natural Earth 50m
// countries; the best robust one has its pole at 44.14°N 151.12°W and every crossing is at least ~20 km long.
// Order: Portugal, Spain, Andorra, France, Italy, Croatia, Bosnia, Serbia, Romania, Moldova, Ukraine, Russia,
// Kazakhstan, Uzbekistan, Turkmenistan, Tajikistan, Afghanistan, Pakistan, India, China, Nepal, Bhutan, Bangladesh,
// Myanmar, Thailand, Laos, Cambodia, Vietnam, Brunei, Malaysia, Indonesia, East Timor, Australia, New Zealand,
// Peru, Brazil, Guyana, Suriname.
const D = await fetch('/stories/line38/line.json').then(r => r.json());
const PTS = D.points, N = PTS.length - 1, CS = D.countries;
const SHORT = { 'Republic of Serbia': 'Serbia', 'Bosnia and Herzegovina': 'Bosnia & Herz.', 'East Timor': 'Timor-Leste' };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// monotone cubic through keyframes: smooth speed changes, no overshoot
const pchip = P => {
  const n = P.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return t => {
    if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (t > P[i + 1][0]) i++;
    const s = (t - P[i][0]) / h[i], s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * P[i][1] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * P[i + 1][1] + (s3 - s2) * h[i] * m[i + 1];
  };
};
const at = k => { const f = (((k % 1) + 1) % 1) * N, i = Math.min(N - 1, Math.floor(f)); return d3.geoInterpolate(PTS[i], PTS[i + 1])(f - i); };
const hookK = t => 1 - Math.pow(1 - cl((t - 0.1) / 3.5), 1.3);
const mainK = pchip([[7.3, 0], [8.2, 0.04], [10.5, 0.137], [14.6, 0.277], [19.5, 0.575], [21.5, 0.80], [24.2, 0.895], [26.0, 1.0]]);
const camM = pchip([[3.6, 1], [7.3, 1], [8.2, 1.04], [10.5, 1.137], [14.6, 1.277], [19.5, 1.575], [21.5, 1.80], [24.2, 1.895], [26.0, 2.0], [33.2, 2.2]]);
const camS = pchip([[0, 330], [6.7, 330], [7.9, 1450], [10.3, 1450], [11.4, 1000], [14.4, 1100], [15.8, 980], [17.4, 900], [18.6, 620], [19.6, 500], [20.5, 400], [21.7, 640], [24.0, 720], [25.8, 330], [33.2, 330]].map(([t, s]) => [t, Math.log(s)]));
const inv = (fn, k, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (fn(m) < k) a = m; else b = m; } return +((a + b) / 2).toFixed(3); };
const C = CS.map(c => ({ ...c, th: inv(hookK, c.k0, 0.1, 3.6), tm: inv(mainK, c.k0, 7.3, 26.0), label: (SHORT[c.name] || c.name).toUpperCase() }));
// seeded candidate circles for the "100,000 lines tested" beat
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let cand = null;

export default {
  duration: 33.107,
  fps: 60,
  focusY: 900,
  rivers: false,
  clipMax: 115,
  camera: [[0, -26, 30, 330], [33.2, -26, 30, 330, 'lin']],
  cameraFn: t => { const p = at(t < 3.6 ? hookK(t) : camM(t)); return [p[0], p[1], Math.exp(camS(t))]; },
  shakes: [[1.0, 6], [6.4, 6], [26.1, 7]],
  highlights: [
    ...C.map(c => ({ geo: { country: c.id }, style: 'goldhatch', show: [c.th, 4.5], fade: .15, edgeWidth: 1.6 })),
    ...C.map(c => ({ geo: { country: c.id }, style: 'gold', show: [c.tm, 33.2], fade: .15, edgeWidth: 2 })),
  ],
  routes: [
    { points: PTS, k: hookK, show: [0.1, 4.5], width: 7, color: '#b23b2b', dash: '1 0', headR: 12 },
    { points: PTS, k: () => 1, show: [6.3, 7.25], width: 7, color: '#b23b2b', dash: '1 0', headR: 0 },
    { points: PTS, k: mainK, show: [7.3, 33.2], width: 7, color: '#b23b2b', dash: '1 0', headR: 13 },
  ],
  tags: [
    { text: '38 COUNTRIES', screen: [100, 1130], at: [0, 0], cls: 'red huge', rot: -4, show: [1.0, 4.4] },
    { text: '1 STRAIGHT LINE', screen: [100, 1255], at: [0, 0], cls: 'dark xl', rot: 2, show: [2.3, 4.4] },
    { text: t => 'LINES TESTED: ' + Math.round(100000 * io(cl((t - 4.6) / 1.8))).toLocaleString('en-US'), screen: [90, 1180], at: [0, 0], cls: 'dark xl', rot: -2, show: [4.6, 7.2] },
    { text: 'STRAIGHT ON A GLOBE = A GREAT CIRCLE', screen: [90, 1272], at: [0, 0], cls: 'paper', rot: 1.5, show: [5.0, 7.2] },
    { text: 'BEST: 38', screen: [560, 1075], at: [0, 0], cls: 'red xl', rot: -4, show: [6.4, 7.2] },
    { text: 'START', at: PTS[0], dx: -150, dy: -50, cls: 'dark', rot: -3, show: [7.3, 8.6], leader: true },
    { text: '38 OF 193 COUNTRIES', screen: [100, 1160], at: [0, 0], cls: 'xl', rot: -2.5, show: [26.3, 29.9] },
    { text: 'ONE FIFTH OF THE WORLD', screen: [100, 1262], at: [0, 0], cls: 'red xl', rot: 2, show: [27.3, 29.9] },
    { text: 'HOW MANY HAVE YOU VISITED?', screen: [90, 1255], at: [0, 0], cls: 'red xl', rot: -3, show: [30.2, 33.2] },
  ],
  charts: [
    { type: 'tally', show: [7.2, 29.95], x: 60, y: 236, w: 880, unit: 'countries crossed', rows: 3, rowH: 60,
      items: C.map(c => ({ label: c.label, t: c.tm })) },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'One line.', sub: 'Straight around the Earth', show: [0.25, 4.4] },
    { fig: 'FIG. 02', text: '100,000 tries.', sub: 'To find the best one', show: [4.45, 7.15] },
    { fig: 'FIG. 03', text: 'Your count?', sub: 'Out of these 38', show: [30.05, 33.2] },
  ],
  stamps: [],
  update(t, { el, path, vis, svg }) {
    if (!cand) cand = el('g', { fill: 'none', stroke: '#2a2620', 'stroke-width': 2.2, 'stroke-opacity': .5 }, svg);
    const v = vis(t, [4.6, 6.5], .2, .3); cand.style.opacity = v; cand.style.display = v ? '' : 'none'; if (!v) return;
    const r = rnd(Math.floor((t - 4.6) * 15) + 7); let d = '';
    for (let i = 0; i < 9; i++) {
      const ring = d3.geoCircle().center([r() * 360 - 180, Math.asin(r() * 2 - 1) * 180 / Math.PI]).radius(90).precision(3)().coordinates[0];
      d += path({ type: 'LineString', coordinates: ring }) || '';
    }
    cand.innerHTML = `<path d="${d}"/>`;
  },
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.2, 'pen_long'], [1.0, 'stamp'], [2.3, 'tape'],
    [4.45, 'card'], [4.6, 'counter'], [5.0, 'tape'], [6.4, 'stamp'],
    [7.2, 'whoosh'], [7.4, 'pen_long'],
    ...C.map(c => [c.tm, 'click']),
    [10.6, 'whoosh_s'], [14.7, 'whoosh_s'], [19.6, 'whoosh'], [21.6, 'water'],
    [26.1, 'hit'], [26.3, 'tape'], [27.3, 'tape'],
    [30.05, 'card'], [30.2, 'tape'], [30.6, 'swell'],
  ],
};
