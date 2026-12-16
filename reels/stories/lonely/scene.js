// The loneliest spot on land: the point farthest from any other country's land.
// Own calculation (reels/calc/lonely2.py, lonely3.py): land grouped by sovereign state (Natural Earth 50m map subunits,
// Antarctica excluded, external territories count as their state), every 0.5° land point of every state plus one point per
// island, distance to the nearest land of any other state, refined to 0.02°. Winner: 34.69°S 135.39°E, near Coffin Bay,
// Eyre Peninsula, South Australia. Nearest other land: New Zealand 2,890 km, Papua New Guinea 2,892, Indonesia 2,900,
// New Caledonia (France) 2,957, East Timor 2,990. Runners-up: Brazil's coast near Maceió 2,313 (French Guiana),
// Russia's Lena delta 2,211 (China), Hawaii 2,035 (Kiribati), Nunavut 1,737. Same 2,890 km circle around the Czechia
// spot from the 'crowd' reel: 61 UN members.
const CR = await fetch('/stories/crowd/list.json').then(r => r.json());
const EU = await fetch('/stories/lonely/list.json').then(r => r.json()).then(d => d.europe);
const SPOT = [135.39, -34.69], CZ = [15.4, 50.22], ADL = [138.6, -34.93], R = 2890;
const NZ = [166.53, -45.7], PNG = [141.13, -9.22], IDN = [140.98, -9.12];
const G0 = 14.8, G1 = 20.6, rad = t => R * Math.max(0, Math.min(1, (t - G0) / (G1 - G0)));
const SHORT = { 'Republic of Serbia': 'Serbia', 'Bosnia and Herzegovina': 'Bosnia & Herz.', 'North Macedonia': 'N. Macedonia', 'United Kingdom': 'United Kingdom' };
const E0 = 30.6, E1 = 32.4, te = i => E0 + (E1 - E0) * i / (EU.length - 1);
const CIRC = { color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.07)' };
const clicks = EU.map((c, i) => +te(i).toFixed(2)).filter((t, i, a) => i === 0 || t - a[i - 1] >= .028);

export default {
  duration: 37.797,
  fps: 60,
  focusY: 960,
  rivers: false,
  camera: [
    [0, 135.39, -34.69, 860],
    [1.7, 137, -32, 990, 'io'],
    [5.5, 137, -32, 1010, 'lin'],
    [6.9, 15.4, 50.2, 2300, 'fly'],
    [8.0, 15.4, 50.2, 2340, 'lin'],
    [9.3, 125, -22, 330, 'fly'],
    [10.8, 127, -22, 336, 'lin'],
    [12.3, 135.39, -34.69, 7000, 'fly'],
    [14.8, 135.39, -34.69, 7300, 'lin'],
    [20.7, 135.39, -34.69, 992, 'lin'],
    [25.8, 138, -30, 1000, 'io'],
    [28.9, 138, -30, 1010, 'lin'],
    [30.4, 15.4, 50.2, 992, 'fly'],
    [33.5, 15.4, 50.2, 1000, 'lin'],
    [35.0, 70, 10, 320, 'fly'],
    [37.8, 76, 10, 322, 'lin'],
  ],
  // while the circle grows, zoom out so its edge stays ~450 px from the centre
  cameraFn: t => t > G0 && t < 20.7 ? [SPOT[0], SPOT[1], Math.min(7300, Math.max(992, 450 * 6371 / Math.max(rad(t), 1)))] : null,
  shakes: [[2.3, 7], [20.6, 8], [31.0, 5]],
  heat: [
    { data: 'far', show: [8.4, 10.9], scale: [300, 2900], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.2, .55], sweep: { from: SPOT, t: [8.6, 10.6], max: Math.PI }, opacity: .95 },
    { data: 'far', show: [34.9, 37.8], scale: [300, 2900], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.2, .55], opacity: .7 },
  ],
  highlights: [
    { geo: { country: '036' }, style: 'goldhatch', show: [0.4, 5.5], edgeWidth: 2 },
    ...[['554', 1.2], ['598', 1.25], ['360', 1.3]].map(([id, t]) => ({ geo: { country: id }, style: 'redhatch', show: [t, 5.5], fade: .2, edgeWidth: 2 })),
    ...CR.list.filter(c => c.un).map((c, i) => ({ geo: { country: c.id }, style: 'gold', show: [6.2 + i * .02, 8.1], fade: .2, edgeWidth: 1.6 })),
    { geo: { country: '036' }, style: 'goldhatch', show: [11.6, 28.9], edgeWidth: 2.4 },
    ...[['554', G1], ['598', G1 + .03], ['360', G1 + .08]].map(([id, t]) => ({ geo: { country: id }, style: 'gold', show: [t, 28.9], fade: .15, edgeWidth: 2 })),
    ...EU.map((c, i) => ({ geo: { country: c.id }, style: 'gold', show: [te(i), 33.6], fade: .12, edgeWidth: 1.4 })),
  ],
  outlines: [
    { circle: { center: SPOT, km: R, grow: [0.4, 1.6] }, show: [0.4, 5.5], ...CIRC },
    { circle: { center: CZ, km: 1000, grow: [6.6, 7.3] }, show: [6.6, 8.1], ...CIRC },
    { circle: { center: SPOT, km: R, grow: [G0, G1], ease: 'lin' }, show: [G0, 28.9], ...CIRC },
    { circle: { center: CZ, km: R, grow: [30.0, 30.6] }, show: [30.0, 33.6], ...CIRC },
  ],
  routes: [
    { from: SPOT, to: NZ, show: [1.0, 5.5], draw: [1.0, 1.8], width: 5, color: '#2a2620', headR: 0 },
  ],
  marks: [
    { at: SPOT, kind: 'pulse', show: [0.2, 5.5] }, { at: SPOT, kind: 'xred', show: [0.3, 5.5], size: 13 },
    { at: CZ, kind: 'xred', show: [6.4, 8.1], size: 13 },
    { at: SPOT, kind: 'pulse', show: [11.8, 16.0] }, { at: SPOT, kind: 'xred', show: [11.8, 28.9], size: 13 },
    { at: ADL, kind: 'x', show: [12.0, 15.2], size: 11 },
    ...[NZ, PNG, IDN].map(at => ({ at, kind: 'pulse', show: [G1, 23.5] })),
    { at: CZ, kind: 'xred', show: [30.0, 33.6], size: 13 },
  ],
  labels: [
    { text: 'COFFIN BAY', at: [135.2, -34.25], size: 26, cls: 'big', show: [12.1, 15.0] },
    { text: 'EYRE PENINSULA', at: [136.4, -32.9], size: 22, cls: 'big', show: [12.2, 15.0] },
    { text: 'ADELAIDE', at: [138.4, -34.6], size: 22, cls: 'big', show: [12.3, 15.0] },
    { text: 'AUSTRALIA', at: [134, -25], size: 40, cls: 'big', show: [20.4, 28.8] },
  ],
  tags: [
    { text: '2,890 KM', at: [151, -40.5], dx: -60, dy: -50, cls: 'paper', rot: -2, show: [1.6, 5.4] },
    { text: 'NOBODY ELSE', screen: [90, 1130], at: SPOT, cls: 'red huge', rot: -4, show: [2.3, 5.4] },
    { text: '35 COUNTRIES · 1,000 KM', screen: [90, 1180], at: CZ, cls: 'dark xl', rot: -2, show: [6.8, 8.0] },
    { text: 'DARKER = FARTHER FROM ANY OTHER COUNTRY', screen: [90, 1262], at: SPOT, cls: 'paper', rot: 1.5, show: [9.0, 10.8] },
    { text: 'THE SPOT', at: SPOT, dx: -380, dy: 30, cls: 'red xl', rot: -4, show: [12.3, 15.0], leader: true },
    { text: '34.69°S 135.39°E', at: SPOT, dx: -360, dy: 130, cls: 'dark', rot: 2, show: [12.8, 15.0] },
    { text: t => 'RADIUS ' + Math.round(rad(t)).toLocaleString('en-US') + ' KM', screen: [90, 1250], at: SPOT, cls: 'dark xl', rot: -2, show: [G0, 20.6] },
    { text: '2,890 KM', screen: [90, 1110], at: SPOT, cls: 'red huge', rot: -4, show: [20.7, 25.9] },
    { text: 'NEW ZEALAND 2,890', at: NZ, dx: -420, dy: -70, cls: 'paper', rot: -2, show: [26.0, 28.8], leader: true },
    { text: 'PAPUA NEW GUINEA 2,892', at: PNG, dx: 30, dy: -90, cls: 'paper', rot: 2, show: [26.6, 28.8], leader: true },
    { text: 'INDONESIA 2,900', at: IDN, dx: -400, dy: -40, cls: 'paper', rot: -2, show: [27.3, 28.8], leader: true },
    { text: 'SAME CIRCLE', screen: [90, 1180], at: CZ, cls: 'dark xl', rot: -2, show: [30.4, 33.5] },
    { text: '61 COUNTRIES', screen: [90, 1100], at: CZ, cls: 'red huge', rot: -4, show: [32.5, 33.5] },
    { text: 'HOW FAR IS YOURS?', screen: [90, 1262], at: SPOT, cls: 'red xl', rot: -3, show: [35.0, 37.8] },
  ],
  charts: [
    { type: 'tally', show: [G0, 25.9], x: 60, y: 236, w: 880, unit: 'other countries inside', rows: 3, rowH: 60,
      items: [{ label: 'NEW ZEALAND', t: G1 }, { label: 'PAPUA NEW GUINEA', t: G1 + .03 }, { label: 'INDONESIA', t: G1 + .08 }] },
    { type: 'tally', show: [30.4, 33.6], x: 60, y: 236, w: 880, unit: 'countries within 2,890 km', rows: 3, rowH: 60,
      items: EU.map((c, i) => ({ label: (SHORT[c.name] || c.name).toUpperCase(), t: te(i) })) },
    { type: 'bars', show: [34.9, 37.8], x: 60, y: 500, w: 880, rowH: 72, barW: 360, title: 'Nearest other country', max: 2890, fmt: v => Math.round(v).toLocaleString('en-US') + ' km', grow: .5,
      note: 'OWN CALCULATION · NATURAL EARTH · ANTARCTICA EXCLUDED',
      items: [
        { label: 'AUSTRALIA', value: 2890, cls: 'red', t: 35.0 }, { label: 'BRAZIL', value: 2313, t: 35.2 }, { label: 'RUSSIA', value: 2211, t: 35.4 },
        { label: 'HAWAII', value: 2035, t: 35.6 }, { label: 'CANADA', value: 1737, t: 35.8 }, { label: 'CZECHIA', value: 61, cls: 'ink', t: 36.0 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'Alone.', sub: 'The loneliest spot on land', show: [0.25, 5.5] },
    { fig: 'FIG. 02', text: 'Last time: 35.', sub: 'Now the opposite', show: [5.55, 10.8] },
    { fig: 'FIG. 03', text: 'South Australia.', sub: 'Near Coffin Bay', show: [10.85, 14.7] },
    { fig: 'FIG. 04', text: 'Keep growing.', sub: 'Until it touches someone', show: [14.75, 20.7] },
    { fig: 'FIG. 05', text: 'Three at once.', show: [20.75, 28.9] },
    { fig: 'FIG. 06', text: 'Over Europe.', sub: 'Same circle', show: [28.95, 33.6] },
    { fig: 'FIG. 07', text: 'Your nearest?', show: [33.65, 37.8] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.5, 'pen'], [2.3, 'stamp'],
    [5.55, 'card'], [5.6, 'whoosh'], [6.6, 'pen'], [6.8, 'tape'], [8.1, 'whoosh'], [8.6, 'counter'], [9.0, 'tape'],
    [10.85, 'card'], [11.0, 'whoosh'], [12.3, 'tape'], [12.8, 'tape'],
    [14.75, 'card'], [14.8, 'pen_long'], [20.6, 'hit'], [20.7, 'stamp'],
    [20.75, 'card'], [26.0, 'tape'], [26.6, 'tape'], [27.3, 'tape'],
    [28.95, 'card'], [29.0, 'whoosh'], [30.0, 'pen'], ...clicks.map(t => [t, 'click']), [32.5, 'stamp'],
    [33.65, 'card'], [33.7, 'whoosh'], [35.0, 'click'], [35.2, 'click'], [35.4, 'click'], [35.6, 'click'], [35.8, 'click'], [36.0, 'click'], [36.2, 'swell'],
  ],
};
