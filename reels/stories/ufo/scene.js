// Aliens keep redesigning their spaceships: 80,332 geocoded UFO reports (NUFORC database, 1906–2014,
// public 'scrubbed' export by planetsig/ufo-reports). Own counts:
// share of reports by shape, per decade: disk 29.1% (1950s) -> 3.6% (2010s); triangle 1.9% (1950s), peak 12.9% (1980s);
// fireball 5.7% (2009) -> 14.4% (2012). Lines use a 5-year centred window.
// Busiest dates: July 4 = 1,208 reports, January 1 = 676, average day = 220.
// Map: 72,730 reports inside the contiguous-US box, 0.3° cells, a cell appears in the year of its first report.
const D = await fetch('/stories/ufo/data.json').then(r => r.json());
const CUM = await fetch('/stories/ufo/cum.json').then(r => r.json());
const cl = x => Math.max(0, Math.min(1, x)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const seg = (t, a, b) => io(cl((t - a) / (b - a)));
const yHook = t => 1950 + 64 * cl((t - 0.3) / 6.0);
const cur = t => 1955 + 10 * seg(t, 7.3, 9.4) + 48 * seg(t, 12.4, 15.8);
const reports = Y => { let n = 0; for (const k in CUM) if (+k <= Y) n = CUM[k]; return n; };
const S5 = k => D.shares[k].filter(d => d[0] >= 1955);
const ICON = {
  disk: '<svg viewBox="0 0 46 46"><path d="M13 24a10 9 0 0 1 20 0z" fill="currentColor" opacity=".65"/><ellipse cx="23" cy="27" rx="21" ry="7" fill="currentColor"/><circle cx="12" cy="27" r="2" fill="#f4f0e6"/><circle cx="23" cy="29" r="2" fill="#f4f0e6"/><circle cx="34" cy="27" r="2" fill="#f4f0e6"/></svg>',
  triangle: '<svg viewBox="0 0 46 46"><path d="M23 7L43 39H3z" fill="currentColor"/><circle cx="23" cy="13" r="2.6" fill="#f4f0e6"/><circle cx="9" cy="36" r="2.6" fill="#f4f0e6"/><circle cx="37" cy="36" r="2.6" fill="#f4f0e6"/></svg>',
  fireball: '<svg viewBox="0 0 46 46"><path d="M20 20L5 7M22 25L4 19M25 18L17 3" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".6"/><circle cx="29" cy="29" r="13" fill="currentColor"/></svg>',
};
const COL = { disk: '#2a2620', triangle: '#2f5a80', fireball: '#b23b2b' };
const big = (k, s) => `<span style="display:inline-flex;align-items:center;gap:14px;color:inherit">${ICON[k].replace('<svg', '<svg width="64" height="64"')}${s}</span>`;

export default {
  duration: 44.53,
  fps: 60,
  focusY: 1230,
  rivers: false,
  camera: [
    [0, -97, 38.5, 1180],
    [2.2, -97, 38.5, 1540, 'io'],
    [7.0, -96.5, 38.3, 1570, 'lin'],
    [33.0, -96, 38.3, 1600, 'lin'],
    [34.4, -95.5, 38.6, 1640, 'io'],
    [44.53, -96, 38.4, 1680, 'lin'],
  ],
  shakes: [[3.4, 5], [15.9, 6], [21.2, 5], [27.6, 5], [36.0, 7]],
  heat: [
    { data: 'all', show: [0.1, 7.2], year: yHook, popYears: 2, log: true, scale: [1, 250], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.32, .95], opacity: .95 },
    { data: 'disk', show: [7.1, 17.8], year: cur, popYears: 2, log: true, scale: [1, 30], colors: ['#8c8577', '#2a2620'], r: [.36, .95], opacity: .9 },
    { data: 'triangle', show: [17.8, 24.8], log: true, scale: [1, 25], colors: ['#9db3c6', '#2f5a80'], r: [.36, .95], opacity: .9 },
    { data: 'fireball', show: [24.8, 33.1], log: true, scale: [1, 25], colors: ['#e7b8a6', '#b23b2b'], r: [.36, .95], opacity: .9 },
    { data: 'all', show: [33.1, 44.53], log: true, scale: [1, 250], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.32, .95], opacity: .7 },
  ],
  highlights: [],
  outlines: [],
  routes: [],
  marks: [],
  labels: [],
  tags: [
    { text: t => String(Math.floor(yHook(t))), screen: [90, 1010], at: [-97, 38.5], cls: 'red huge', rot: -4, show: [0.4, 6.9] },
    { text: t => 'REPORTS: ' + reports(yHook(t)).toLocaleString('en-US'), screen: [90, 1150], at: [-97, 38.5], cls: 'dark xl', rot: -2, show: [0.8, 6.9] },
    { text: 'EVERY DOT = UFO REPORTS · NUFORC DATABASE', screen: [90, 1250], at: [-97, 38.5], cls: 'paper', rot: 1.5, show: [3.7, 6.9] },
    { text: big('disk', 'FLYING SAUCER'), screen: [90, 880], at: [-97, 38.5], cls: 'paper xl strike', rot: -2, show: [9.4, 17.6], strike: [15.6, 16.1] },
    { text: 'EXTINCT', screen: [500, 1060], at: [-97, 38.5], cls: 'red huge', rot: -6, show: [15.9, 17.6] },
    { text: big('triangle', 'PEAK TRIANGLE · 1980s'), screen: [90, 880], at: [-97, 38.5], cls: 'paper xl', rot: -2, show: [19.0, 24.6] },
    { text: 'STEALTH JETS: SECRET TEST FLIGHTS FROM 1981', screen: [90, 1005], at: [-97, 38.5], cls: 'dark', rot: 1.5, show: [21.2, 24.6] },
    { text: big('fireball', 'FIREBALLS ×2.5'), screen: [90, 880], at: [-97, 38.5], cls: 'paper xl', rot: -2, show: [26.6, 32.9] },
    { text: '2009: 5.7% → 2012: 14.4%', screen: [90, 1005], at: [-97, 38.5], cls: 'dark', rot: 1.5, show: [27.6, 32.9] },
    { text: 'SKY LANTERN CRAZE', screen: [440, 1100], at: [-97, 38.5], cls: 'red xl', rot: -4, show: [29.8, 32.9] },
    { text: 'FIREWORKS.', screen: [400, 1060], at: [-97, 38.5], cls: 'red huge', rot: -6, show: [36.0, 37.8] },
    { text: 'WHAT SHAPE WAS IT?', screen: [90, 1000], at: [-97, 38.5], cls: 'red xl', rot: -3, show: [41.5, 44.53] },
  ],
  charts: [
    { type: 'line', show: [7.2, 33.0], x: 60, y: 236, w: 880, h: 430, title: 'Share of UFO reports by shape', year: true,
      xr: [1955, 2013], yr: [0, 30], yTicks: [0, 10, 20, 30], fmtY: v => v + '%', xTicks: [1960, 1980, 2000], cursor: cur,
      series: [
        { label: 'SAUCER', data: S5('disk'), color: COL.disk, icon: ICON.disk, show: [7.2, 33.0], hi: [7.2, 17.6], dy: 22 },
        { label: 'TRIANGLE', data: S5('triangle'), color: COL.triangle, icon: ICON.triangle, show: [17.9, 33.0], hi: [17.9, 24.6], dy: 12 },
        { label: 'FIREBALL', data: S5('fireball'), color: COL.fireball, icon: ICON.fireball, show: [24.9, 33.0], hi: [24.9, 32.9], dy: -22 },
      ] },
    { type: 'bars', show: [33.2, 38.0], x: 60, y: 236, w: 880, rowH: 78, barW: 420, title: 'UFO reports by date', max: 1208, fmt: v => Math.round(v).toLocaleString('en-US'), grow: .6,
      note: 'ALL YEARS · NUFORC',
      items: [{ label: 'JULY 4', value: 1208, cls: 'red', t: 34.6 }, { label: 'JAN 1', value: 676, t: 35.0 }, { label: 'AVG. DAY', value: 220, cls: 'ink', t: 33.4 }] },
    { type: 'line', show: [38.1, 44.53], x: 60, y: 236, w: 880, h: 430, title: 'Share of UFO reports by shape', xr: [1955, 2013], yr: [0, 30], yTicks: [0, 10, 20, 30],
      fmtY: v => v + '%', xTicks: [1960, 1980, 2000], cursor: t => 1955 + 58 * seg(t, 38.2, 40.6),
      series: [
        { label: 'SAUCER', data: S5('disk'), color: COL.disk, icon: ICON.disk, dy: 22 },
        { label: 'TRIANGLE', data: S5('triangle'), color: COL.triangle, icon: ICON.triangle, dy: 12 },
        { label: 'FIREBALL', data: S5('fireball'), color: COL.fireball, icon: ICON.fireball, dy: -22 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'UFOs, redesigned.', sub: '80,332 reports · 1906–2014', show: [0.25, 7.0] },
    { fig: 'FIG. 02', text: 'The saucer.', show: [7.05, 17.8] },
    { fig: 'FIG. 03', text: 'The triangle.', show: [17.85, 24.8] },
    { fig: 'FIG. 04', text: 'The fireball.', show: [24.85, 33.0] },
    { fig: 'FIG. 05', text: 'July 4th.', show: [33.05, 38.0] },
    { fig: 'FIG. 06', text: 'Look up.', show: [38.05, 44.53] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.5, 'counter'], [3.4, 'stamp'], [3.7, 'tape'],
    [7.05, 'card'], [7.2, 'whoosh'], [7.4, 'pen'], [9.4, 'tape'], [12.4, 'pen_long'], [15.6, 'pen'], [15.9, 'stamp'],
    [17.85, 'card'], [17.9, 'whoosh_s'], [19.0, 'tape'], [21.2, 'hit'],
    [24.85, 'card'], [24.9, 'whoosh_s'], [26.6, 'tape'], [27.6, 'tape'], [29.8, 'hit'],
    [33.05, 'card'], [33.2, 'whoosh'], [33.4, 'click'], [34.6, 'click'], [35.0, 'click'], [36.0, 'stamp'],
    [38.05, 'card'], [38.2, 'pen_long'], [41.5, 'tape'], [42.0, 'swell'],
  ],
};
