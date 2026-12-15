// The most crowded spot on the map: 35 UN member states within 1,000 km of one point in Czechia.
// Own calculation (see reels/calc/crowd.py): every 0.5° grid point on Earth, great-circle distance to the
// nearest border of each of the 193 UN members (Natural Earth 50m), refined to 0.05° around the maximum.
// Best point ≈ 50.22°N 15.40°E. Kosovo and Vatican City are also inside the circle but are not UN members.
// Same circle elsewhere: Kansas 1, Sydney 1, Tokyo 3 (Japan, South Korea, Russia), Vienna 33, Istanbul 20, London 18.
const L = await fetch('/stories/crowd/list.json').then(r => r.json());
const SPOT = [15.4, 50.22], KS = [-98.58, 39.83], SYD = [151.21, -33.87], TYO = [139.69, 35.68], PRG = [14.44, 50.08];
const SHORT = { 'Republic of Serbia': 'Serbia', 'Bosnia and Herzegovina': 'Bosnia & Herz.', 'United Kingdom': 'United Kingdom', 'North Macedonia': 'N. Macedonia' };
const UN = L.list.filter(c => c.un);                       // 35, sorted by distance from the spot
const T0 = 14.9, T1 = 19.0, tc = i => T0 + (T1 - T0) * i / (UN.length - 1);
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), cl = x => Math.max(0, Math.min(1, x));
const circle = (center, grow, show) => ({ circle: { center, km: 1000, grow }, show, color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.07)' });

export default {
  duration: 36.395,
  fps: 60,
  focusY: 880,
  rivers: false,
  camera: [
    [0, 15.4, 50.2, 1500],
    [1.7, 15.4, 50.2, 2250, 'io'],
    [5.3, 15.4, 50.2, 2330, 'lin'],
    [6.6, 15, 40, 430, 'fly'],
    [8.4, 15, 42, 445, 'lin'],
    [9.9, 15.2, 49.9, 4300, 'fly'],
    [12.3, 15.2, 49.9, 4500, 'lin'],
    [13.7, 15.4, 50.2, 2300, 'io'],
    [23.2, 15.4, 50.2, 2340, 'lin'],
    [24.7, -98.58, 39.83, 2300, 'fly'],
    [28.3, -98.58, 39.83, 2340, 'lin'],
    [29.3, 151.21, -33.87, 2300, 'fly'],
    [30.3, 151.21, -33.87, 2320, 'lin'],
    [31.3, 139.69, 35.68, 2300, 'fly'],
    [32.6, 139.69, 35.68, 2320, 'lin'],
    [34.0, 22, 30, 330, 'fly'],
    [36.4, 32, 30, 330, 'lin'],
  ],
  shakes: [[2.4, 7], [19.3, 6], [27.5, 5], [29.8, 4], [31.8, 4]],
  heat: [
    { data: 'cnt', show: [5.7, 8.7], scale: [1, 35], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.17, .5], sweep: { from: SPOT, t: [5.8, 7.9], max: Math.PI }, opacity: .92 },
    { data: 'cnt', show: [33.3, 36.4], scale: [1, 35], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.17, .5], opacity: .8 },
  ],
  highlights: [
    ...UN.map((c, i) => ({ geo: { country: c.id }, style: 'goldhatch', show: [0.9 + i * .055, 5.4], fade: .25, edgeWidth: 2 })),
    { geo: { country: '203' }, style: 'gold', show: [9.3, 12.7], edgeWidth: 3 },
    ...UN.map((c, i) => ({ geo: { country: c.id }, style: 'gold', show: [tc(i), 23.3], fade: .18, edgeWidth: 2 })),
    { geo: { country: '840' }, style: 'gold', show: [25.4, 28.4], edgeWidth: 2 },
    { geo: { country: '036' }, style: 'gold', show: [29.5, 30.4], fade: .2, edgeWidth: 2 },
    ...['392', '410', '643'].map((id, i) => ({ geo: { country: id }, style: 'gold', show: [31.4 + i * .1, 32.7], fade: .2, edgeWidth: 2 })),
  ],
  outlines: [
    circle(SPOT, [0.5, 1.6], [0.5, 5.5]),
    circle(SPOT, [12.9, 14.4], [12.9, 23.3]),
    circle(KS, [25.0, 26.0], [25.0, 28.4]),
    circle(SYD, [29.3, 29.8], [29.3, 30.4]),
    circle(TYO, [31.2, 31.7], [31.2, 32.7]),
  ],
  routes: [
    { from: SPOT, to: [29.38, 50.22], show: [1.0, 5.5], draw: [1.0, 1.7], width: 5, color: '#2a2620', headR: 0 },
    { from: SPOT, to: [29.38, 50.22], show: [13.2, 23.3], draw: [13.2, 14.3], width: 5, color: '#2a2620', headR: 0 },
  ],
  marks: [
    { at: SPOT, kind: 'pulse', show: [0.3, 5.5] }, { at: SPOT, kind: 'xred', show: [0.4, 5.5], size: 13 },
    { at: SPOT, kind: 'pulse', show: [9.6, 14.6] }, { at: SPOT, kind: 'xred', show: [9.6, 23.3], size: 13 },
    { at: PRG, kind: 'x', show: [10.0, 12.6], size: 11 },
    { at: KS, kind: 'xred', show: [25.0, 28.4], size: 13 }, { at: SYD, kind: 'xred', show: [29.3, 30.4], size: 13 }, { at: TYO, kind: 'xred', show: [31.2, 32.7], size: 13 },
  ],
  labels: [
    { text: 'PRAGUE', at: [13.7, 50.4], size: 25, cls: 'big', show: [10.0, 12.5] },
    { text: 'CZECHIA', at: [15.7, 49.3], size: 36, cls: 'big', show: [9.8, 12.5] },
    { text: 'UNITED STATES', at: [-98.5, 43.5], size: 38, cls: 'big', show: [25.4, 28.3] },
    { text: 'AUSTRALIA', at: [146, -29.5], size: 34, cls: 'big', show: [29.5, 30.3] },
    { text: 'JAPAN', at: [138.5, 38.6], size: 30, cls: 'big', show: [31.4, 32.6] },
  ],
  tags: [
    { text: '1,000 KM', at: [22.4, 50.22], dx: -80, dy: -44, cls: 'paper', rot: -2, show: [1.5, 5.4] },
    { text: '35 COUNTRIES', at: SPOT, dx: -330, dy: 150, cls: 'red huge', rot: -5, show: [2.4, 5.4] },
    { text: t => 'POINTS CHECKED: ' + Math.round(259200 * io(cl((t - 5.8) / 2.1))).toLocaleString('en-US'), screen: [90, 1180], at: SPOT, cls: 'dark xl', rot: -2, show: [5.8, 8.5] },
    { text: 'DARKER = MORE COUNTRIES NEARBY', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [6.5, 8.5] },
    { text: 'THE SPOT', at: SPOT, dx: 70, dy: -110, cls: 'red xl', rot: -4, show: [9.9, 12.5], leader: true },
    { text: '50.22°N 15.40°E', at: SPOT, dx: 110, dy: 120, cls: 'dark', rot: 2, show: [10.4, 12.5] },
    { text: '1,000 KM', at: [22.4, 50.22], dx: -80, dy: -44, cls: 'paper', rot: -2, show: [14.2, 23.2] },
    { text: '35 OF 193 COUNTRIES', screen: [90, 1262], at: SPOT, cls: 'red xl', rot: -2.5, show: [19.5, 23.2] },
    { text: '+ KOSOVO & VATICAN CITY (NOT UN MEMBERS)', screen: [90, 1172], at: SPOT, cls: 'paper', rot: 1.5, show: [20.6, 23.2] },
    { text: 'SAME CIRCLE', at: KS, dx: -150, dy: 250, cls: 'paper xl', rot: -3, show: [25.2, 28.3] },
    { text: '1', at: KS, dx: 60, dy: 70, cls: 'red huge', rot: -6, show: [27.5, 28.3] },
    { text: 'SYDNEY', at: SYD, dx: -230, dy: -40, cls: 'dark xl', rot: -3, show: [29.3, 30.3] },
    { text: '1', at: SYD, dx: -150, dy: 90, cls: 'red huge', rot: -6, show: [29.8, 30.3] },
    { text: 'TOKYO', at: TYO, dx: 40, dy: 60, cls: 'dark xl', rot: -3, show: [31.2, 32.6] },
    { text: '3', at: TYO, dx: 60, dy: 190, cls: 'red huge', rot: -6, show: [31.8, 32.6] },
    { text: 'HOW MANY NEAR YOU?', screen: [100, 1272], at: SPOT, cls: 'red xl', rot: -3, show: [33.2, 36.4] },
  ],
  charts: [
    { type: 'tally', show: [14.6, 23.3], x: 60, y: 236, w: 880, unit: 'countries within 1,000 km', rows: 3, rowH: 60,
      items: UN.map((c, i) => ({ label: (SHORT[c.name] || c.name).toUpperCase(), t: tc(i) })) },
    { type: 'bars', show: [33.0, 36.4], x: 60, y: 560, w: 880, rowH: 72, barW: 400, title: 'Countries within 1,000 km', max: 35, fmt: v => String(Math.round(v)), grow: .5,
      note: 'UN MEMBERS · OWN CALCULATION · NATURAL EARTH',
      items: [
        { label: 'THE SPOT', value: 35, cls: 'red', t: 33.1 }, { label: 'VIENNA', value: 33, t: 33.3 }, { label: 'ISTANBUL', value: 20, t: 33.5 },
        { label: 'LONDON', value: 18, t: 33.7 }, { label: 'NEW YORK', value: 2, cls: 'ink', t: 33.9 }, { label: 'SYDNEY', value: 1, cls: 'ink', t: 34.1 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'One spot.', sub: '35 countries within 1,000 km', show: [0.25, 5.5] },
    { fig: 'FIG. 02', text: 'Every point.', sub: 'Checked one by one', show: [5.55, 8.55] },
    { fig: 'FIG. 03', text: 'Czechia.', sub: 'An hour east of Prague', show: [8.6, 12.4] },
    { fig: 'FIG. 04', text: 'Count them.', sub: 'Radius: 1,000 km', show: [12.45, 14.5] },
    { fig: 'FIG. 05', text: 'Kansas.', sub: 'The middle of the USA', show: [23.5, 28.4] },
    { fig: 'FIG. 06', text: 'Sydney. Tokyo.', show: [28.5, 32.6] },
    { fig: 'FIG. 07', text: 'Your city?', show: [32.75, 36.4] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.5, 'pen'], [2.4, 'stamp'],
    [5.55, 'card'], [5.6, 'whoosh'], [5.8, 'counter'],
    [8.6, 'card'], [8.8, 'whoosh'], [9.9, 'tape'], [10.4, 'tape'],
    [12.45, 'card'], [12.9, 'pen_long'],
    ...UN.map((c, i) => [+tc(i).toFixed(2), 'click']), [19.15, 'hit'], [19.5, 'tape'], [20.6, 'tape'],
    [23.5, 'card'], [23.7, 'whoosh'], [25.0, 'pen'], [27.5, 'stamp'],
    [28.5, 'card'], [28.5, 'whoosh_s'], [29.3, 'pen'], [29.8, 'hit'], [30.4, 'whoosh_s'], [31.2, 'pen'], [31.8, 'hit'],
    [32.75, 'card'], [32.8, 'whoosh'], [33.1, 'click'], [33.3, 'click'], [33.5, 'click'], [33.7, 'click'], [33.9, 'click'], [34.1, 'click'], [34.3, 'swell'],
  ],
};
