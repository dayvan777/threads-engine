// Half the world in one circle: the smallest circle on Earth that reaches 97 of the 193 UN members.
// Own calculation (reels/calc/half.py): for every 1° grid point, great-circle distance to the nearest border of
// each UN member (Natural Earth 50m, 3 km densified borders); radius = distance to the 97th nearest country.
// Refined to 0.02°: centre 27.06°N 16.44°E (southern Libya, ~200 km east of Sabha), radius 3,523 km.
// A spherical cap of that radius covers 7.45% of Earth's surface. Just outside: Burundi 3,565, Turkmenistan 3,630, Finland 3,677, Oman 3,732.
const L = await fetch('/stories/half/list.json').then(r => r.json());
const SPOT = [16.44, 27.06], SABHA = [14.43, 27.04], R = L.R;
const SHORT = { 'Republic of Serbia': 'Serbia', 'Bosnia and Herzegovina': 'Bosnia & Herz.', 'United Republic of Tanzania': 'Tanzania', 'Democratic Republic of the Congo': 'DR Congo',
  'Republic of the Congo': 'Congo', 'Central African Republic': 'C. African Rep.', 'São Tomé and Principe': 'São Tomé', 'United Arab Emirates': 'UAE', 'North Macedonia': 'N. Macedonia', 'Equatorial Guinea': 'Eq. Guinea' };
const IN = L.list.slice(0, 97), OUT = L.list.slice(97);
const G0 = 13.0, G1 = 19.6, tc = km => G0 + (G1 - G0) * km / R;            // linear growth: country appears when the radius reaches it
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), cl = x => Math.max(0, Math.min(1, x));
const rad = t => R * cl((t - G0) / (G1 - G0));
const CIRC = { color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.07)' };
const MISS = ['108', '795', '246', '512'];                                 // Burundi, Turkmenistan, Finland, Oman
const clicks = []; for (const c of IN) { const t = +tc(c.km).toFixed(2); if (!clicks.length || t - clicks[clicks.length - 1] >= .075) clicks.push(t); }

export default {
  duration: 35.588,
  fps: 60,
  focusY: 960,
  rivers: false,
  camera: [
    [0, 16.44, 27.06, 690],
    [1.7, 16.44, 27.06, 820, 'io'],
    [4.2, 16.44, 27.06, 840, 'lin'],
    [5.4, 20, 18, 330, 'fly'],
    [8.0, 22, 18, 336, 'lin'],
    [9.7, 16.0, 27.0, 2500, 'fly'],
    [12.6, 16.0, 27.0, 2650, 'lin'],
    [13.0, 16.44, 27.06, 2600, 'io'],
    [19.8, 16.44, 27.06, 820, 'lin'],
    [24.9, 16.44, 27.06, 840, 'lin'],
    [26.2, 18, 20, 330, 'fly'],
    [28.2, 20, 20, 334, 'lin'],
    [29.7, -70, 5, 330, 'io'],
    [31.9, -200, 5, 330, 'io'],
    [33.3, -343.56, 27.06, 820, 'io'],
    [35.6, -343.56, 27.06, 850, 'lin'],
  ],
  // while the circle grows, zoom so its edge stays ~450 px from the centre
  cameraFn: (t, c) => t > G0 && t < 19.8 ? [SPOT[0], SPOT[1], Math.min(2600, Math.max(814, 450 * 6371 / Math.max(rad(t), 1)))] : null,
  shakes: [[2.2, 7], [19.7, 7], [25.6, 5], [33.4, 4]],
  heat: [
    { data: 'R', show: [4.5, 8.4], scale: [3523, 6800], colors: ['#e6d7a8', '#dca933', '#b23b2b', '#4d1711'], r: [.16, .52], invert: true, sweep: { from: SPOT, t: [4.6, 7.4], max: Math.PI }, opacity: .9 },
  ],
  highlights: [
    ...IN.map((c, i) => ({ geo: { country: c.id }, style: 'goldhatch', show: [0.5 + c.km / R * 1.1, 4.4], fade: .2, edgeWidth: 1.6 })),
    { geo: { country: '434' }, style: 'gold', show: [9.4, 12.8], edgeWidth: 3 },
    ...IN.map(c => ({ geo: { country: c.id }, style: 'gold', show: [tc(c.km), 28.4], fade: .15, edgeWidth: 1.6 })),
    ...OUT.map((c, i) => ({ geo: { country: c.id }, style: 'blue', show: [28.4 + (i % 12) * .03, 32.1], fade: .2, edgeWidth: 1.4 })),
    ...IN.map(c => ({ geo: { country: c.id }, style: 'goldhatch', show: [28.4, 32.1], fade: .2, edgeWidth: 1.2 })),
    ...IN.map(c => ({ geo: { country: c.id }, style: 'gold', show: [32.2, 35.6], fade: .3, edgeWidth: 1.6 })),
    ...MISS.map((id, i) => ({ geo: { country: id }, style: 'redhatch', show: [33.4 + i * .12, 35.6], fade: .2, edgeWidth: 2 })),
  ],
  outlines: [
    { circle: { center: SPOT, km: R, grow: [0.4, 1.7] }, show: [0.4, 4.4], ...CIRC },
    { circle: { center: SPOT, km: R, grow: [G0, G1], ease: 'lin' }, show: [G0, 35.6], ...CIRC },
  ],
  routes: [
    { from: SPOT, to: [52.3, 27.06], show: [1.0, 4.4], draw: [1.0, 1.8], width: 5, color: '#2a2620', headR: 0 },
  ],
  marks: [
    { at: SPOT, kind: 'pulse', show: [0.2, 4.4] }, { at: SPOT, kind: 'xred', show: [0.3, 4.4], size: 13 },
    { at: SPOT, kind: 'pulse', show: [9.5, 14.0] }, { at: SPOT, kind: 'xred', show: [9.5, 35.6], size: 13 },
    { at: SABHA, kind: 'x', show: [10.2, 12.8], size: 11 },
  ],
  labels: [
    { text: 'LIBYA', at: [20.5, 24.0], size: 40, cls: 'big', show: [9.6, 12.7] },
    { text: 'SABHA', at: [13.0, 27.75], size: 24, cls: 'big', show: [10.2, 12.7] },
    { text: 'S A H A R A', at: [13.5, 22.4], size: 26, cls: 'big', show: [10.6, 12.7] },
  ],
  tags: [
    { text: '3,523 KM', at: [40, 27.06], dx: -110, dy: -46, cls: 'paper', rot: -2, show: [1.6, 4.3] },
    { text: 'HALF THE WORLD', screen: [90, 1130], at: SPOT, cls: 'red huge', rot: -4, show: [2.2, 4.3] },
    { text: t => 'CIRCLES TESTED: ' + Math.round(48960 * io(cl((t - 4.6) / 2.8))).toLocaleString('en-US'), screen: [90, 1180], at: SPOT, cls: 'dark xl', rot: -2, show: [4.6, 8.3] },
    { text: 'DARKER = SMALLER CIRCLE NEEDED', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [5.3, 8.3] },
    { text: 'THE CENTER', at: SPOT, dx: 80, dy: -120, cls: 'red xl', rot: -4, show: [9.9, 12.7], leader: true },
    { text: '27.06°N 16.44°E', at: SPOT, dx: -360, dy: 150, cls: 'dark', rot: 2, show: [10.5, 12.7] },
    { text: t => 'RADIUS ' + Math.round(rad(t)).toLocaleString('en-US') + ' KM', screen: [90, 1250], at: SPOT, cls: 'dark xl', rot: -2, show: [13.0, 20.0] },
    { text: '97 OF 193', screen: [90, 1110], at: SPOT, cls: 'red huge', rot: -4, show: [20.1, 24.8] },
    { text: 'ANY PART INSIDE COUNTS · UN MEMBERS', screen: [90, 1262], at: SPOT, cls: 'paper', rot: 1.5, show: [20.8, 24.8] },
    { text: '7.45% OF EARTH', at: SPOT, dx: -250, dy: 200, cls: 'red xl', rot: -3, show: [25.6, 28.1] },
    { text: 'THE OTHER 96', screen: [90, 1170], at: SPOT, cls: 'dark xl', rot: -3, show: [28.7, 32.0] },
    { text: 'SPREAD OVER 92.5% OF THE PLANET', screen: [90, 1262], at: SPOT, cls: 'paper', rot: 1.5, show: [29.3, 32.0] },
    { text: 'IS YOURS INSIDE?', screen: [90, 1170], at: SPOT, cls: 'red xl', rot: -3, show: [33.0, 35.6] },
    { text: 'JUST MISSED: BURUNDI · FINLAND · OMAN', screen: [90, 1262], at: SPOT, cls: 'paper', rot: 1.5, show: [33.6, 35.6] },
  ],
  charts: [
    { type: 'tally', show: [G0 - .2, 20.0], x: 60, y: 236, w: 880, unit: 'countries inside the circle', rows: 3, rowH: 60,
      items: IN.map(c => ({ label: (SHORT[c.name] || c.name).toUpperCase(), t: tc(c.km) })) },
    { type: 'dots', show: [20.1, 24.8], x: 60, y: 236, w: 880, n: 193, cols: 33, fill: 1.4,
      items: [{ value: 97, cls: 'red', label: 'inside the circle', t: 20.3 }, { value: 96, cls: 'ink', label: 'everywhere else', t: 21.4 }] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'Half the world.', sub: 'One circle', show: [0.25, 4.3] },
    { fig: 'FIG. 02', text: 'Every point.', sub: 'Smallest circle wins', show: [4.35, 8.3] },
    { fig: 'FIG. 03', text: 'Libya.', sub: 'The middle of the Sahara', show: [8.35, 12.7] },
    { fig: 'FIG. 04', text: 'Grow it.', sub: 'Count every country it reaches', show: [12.75, 20.0] },
    { fig: 'FIG. 05', text: 'Exactly half.', show: [20.05, 24.8] },
    { fig: 'FIG. 06', text: '7.45%.', sub: "Of Earth's surface", show: [24.85, 28.15] },
    { fig: 'FIG. 07', text: 'Everyone else.', show: [28.2, 32.0] },
    { fig: 'FIG. 08', text: 'Your country?', show: [32.05, 35.6] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.5, 'pen'], [2.2, 'stamp'],
    [4.35, 'card'], [4.5, 'whoosh'], [4.6, 'counter'],
    [8.35, 'card'], [8.5, 'whoosh'], [9.9, 'tape'], [10.5, 'tape'],
    [12.75, 'card'], [13.0, 'pen_long'],
    ...clicks.map(t => [t, 'click']), [19.65, 'hit'],
    [20.05, 'card'], [20.1, 'stamp'], [20.8, 'tape'],
    [24.85, 'card'], [25.0, 'whoosh'], [25.6, 'hit'],
    [28.2, 'card'], [28.3, 'whoosh_s'], [28.7, 'tape'], [29.3, 'tape'],
    [32.05, 'card'], [32.2, 'whoosh'], [33.0, 'stamp'], [33.6, 'tape'], [34.0, 'swell'],
  ],
};
