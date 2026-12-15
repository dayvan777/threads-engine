// The spot on Earth closest to every human. Own calculation (reels/calc/center.py): population-weighted mean
// great-circle distance from every 1° grid point to all humans (34,000 GeoNames cities scaled to country totals).
// Minimum ≈ 30.2°N 75.6°E (Punjab, India, near the Pakistan border): 5,180 km. The minimum is flat: Lahore and
// Delhi are within 5 km of it. 61% of people live within 5,000 km of the spot. London 7,090 km, New York 10,260 km,
// Sydney 11,170 km. Maximum ≈ 30.5°S 104.5°W (South Pacific, ~570 km from Easter Island): 14,835 km.
const SPOT = [75.55, 30.2], FAR = [-104.5, -30.5], EASTER = [-109.35, -27.12];
const LON = [-0.13, 51.51], NYC = [-74.01, 40.71], SYD = [151.21, -33.87];
const RAYS = [LON, [37.62, 55.75], [31.24, 30.04], [3.38, 6.52], [28.05, -26.2], [106.85, -6.2], SYD, [139.69, 35.68], [116.4, 39.9], NYC, [-46.63, -23.55], [-99.13, 19.43]];
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), cl = x => Math.max(0, Math.min(1, x));
const COLORS = ['#e2b23a', '#c9772b', '#b23b2b', '#5a2a22', '#2a2620'];
const km = v => (Math.round(v / 10) * 10).toLocaleString('en-US');

export default {
  duration: 40.39,
  fps: 60,
  focusY: 900,
  rivers: false,
  camera: [
    [0, -150, -18, 330],
    [9.3, 35, 22, 336, 'io'],
    [10.9, 75.55, 30.2, 1500, 'fly'],
    [15.9, 75.55, 30.2, 1640, 'lin'],
    [17.3, 75.55, 28, 300, 'fly'],
    [25.5, 72, 27, 306, 'lin'],
    [26.7, 40, 44, 300, 'fly'],
    [28.0, 40, 44, 300, 'lin'],
    [29.2, 15, 64, 300, 'fly'],
    [30.0, 15, 64, 300, 'lin'],
    [31.2, 112, 0, 300, 'fly'],
    [32.5, 112, -2, 300, 'lin'],
    [34.0, -104.5, -30.5, 430, 'fly'],
    [36.9, -106, -30, 460, 'lin'],
    [38.2, 75, 25, 330, 'fly'],
    [40.4, 82, 25, 334, 'lin'],
  ],
  shakes: [[11.0, 7], [18.4, 5], [34.2, 6]],
  heat: [
    { data: 'avg', show: [-0.6, 10.5], scale: [5180, 14835], colors: COLORS, r: [.28, .47], invert: true, sweep: { from: FAR, t: [-1.6, 9.0], max: Math.PI }, opacity: .95 },
    { data: 'avg', show: [16.6, 40.39], scale: [5180, 14835], colors: COLORS, r: [.16, .47], invert: true, opacity: .62 },
  ],
  highlights: [
    { geo: { country: '356' }, style: 'goldhatch', show: [11.3, 16.2], edgeWidth: 2.4 },
    { geo: { country: '586' }, style: 'hatch', show: [11.3, 16.2], edgeWidth: 2.4 },
  ],
  outlines: [
    { circle: { center: SPOT, km: 5000, grow: [21.4, 22.7] }, show: [21.4, 25.5], color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(220,169,51,.16)' },
  ],
  routes: [
    ...RAYS.map((to, i) => ({ from: SPOT, to, show: [17.0, 21.2], draw: [17.0 + i * .07, 18.3 + i * .07], width: 3.4, color: '#2a2620', headR: 6 })),
    { from: SPOT, to: LON, show: [26.2, 32.5], draw: [26.2, 27.2], width: 7, color: '#2f5a80' },
    { from: SPOT, to: NYC, show: [28.2, 32.5], draw: [28.2, 29.5], width: 7, color: '#2a2620' },
    { from: SPOT, to: SYD, show: [30.3, 32.5], draw: [30.3, 31.4], width: 7, color: '#b23b2b' },
  ],
  marks: [
    { at: SPOT, kind: 'pulse', show: [10.6, 25.6] }, { at: SPOT, kind: 'xred', show: [10.8, 32.5], size: 14 },
    { at: [74.34, 31.55], kind: 'x', show: [12.6, 16.0], size: 10 }, { at: [77.21, 28.61], kind: 'x', show: [12.9, 16.0], size: 10 },
    { at: FAR, kind: 'pulse', show: [33.8, 37.0] }, { at: FAR, kind: 'xred', show: [33.9, 37.0], size: 15 },
    { at: EASTER, kind: 'x', show: [34.6, 37.0], size: 10 },
    { at: SPOT, kind: 'pulse', show: [37.9, 40.39] },
  ],
  labels: [
    { text: 'INDIA', at: [78.5, 23.5], size: 54, cls: 'big', show: [11.6, 16.0] },
    { text: 'PAKISTAN', at: [68.6, 28.6], size: 40, cls: 'big', show: [11.6, 16.0] },
    { text: 'LAHORE', at: [73.2, 32.15], size: 24, cls: 'big', show: [12.6, 16.0] },
    { text: 'DELHI', at: [78.4, 28.2], size: 24, cls: 'big', show: [12.9, 16.0] },
    { text: 'SOUTH PACIFIC', at: [-112, -40], size: 40, cls: 'sea', show: [34.0, 36.9] },
  ],
  tags: [
    { text: '8,000,000,000 PEOPLE', screen: [100, 1130], at: SPOT, cls: 'dark xl', rot: -2.5, show: [0.5, 4.4] },
    { text: 'ONE SPOT', screen: [100, 1245], at: SPOT, cls: 'red huge', rot: -4, show: [1.9, 4.4] },
    { text: t => 'POINTS CHECKED: ' + Math.round(64800 * io(cl((t - 4.7) / 4.2))).toLocaleString('en-US'), screen: [90, 1180], at: SPOT, cls: 'dark xl', rot: -2, show: [4.7, 9.4] },
    { text: 'GOLD = CLOSER TO EVERYONE', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [6.2, 9.4] },
    { text: 'PUNJAB', at: SPOT, dx: 50, dy: -120, cls: 'red huge', rot: -5, show: [11.6, 15.9], leader: true },
    { text: '30.2°N 75.6°E', at: SPOT, dx: 70, dy: 90, cls: 'dark', rot: 2, show: [12.2, 15.9] },
    { text: 'CLOSEST TO EVERYONE', screen: [100, 1255], at: SPOT, cls: 'xl', rot: -3, show: [13.2, 15.9] },
    { text: t => km(5180 * io(cl((t - 17.6) / 1.4))) + ' KM', at: SPOT, dx: -250, dy: 230, cls: 'paper huge', rot: -4, show: [17.6, 21.2] },
    { text: 'TO THE AVERAGE HUMAN', at: SPOT, dx: -220, dy: 350, cls: 'dark xl', rot: 2, show: [18.4, 21.2] },
    { text: '5,000 KM', at: [75.55, -14.6], dx: -90, dy: 44, cls: 'paper', rot: -2, show: [22.5, 25.4] },
    { text: 'LONDON', at: LON, dx: -150, dy: -44, cls: 'dark', rot: -3, show: [26.9, 32.4] },
    { text: 'NEW YORK', at: NYC, dx: -90, dy: 50, cls: 'dark', rot: 2, show: [29.2, 32.4] },
    { text: 'SYDNEY', at: SYD, dx: -150, dy: 50, cls: 'dark', rot: -3, show: [31.1, 32.4] },
    { text: '14,800 KM', at: FAR, dx: -270, dy: 150, cls: 'red huge', rot: -4, show: [34.3, 36.9] },
    { text: 'FROM THE AVERAGE HUMAN', at: FAR, dx: -250, dy: 270, cls: 'paper xl', rot: 2, show: [34.8, 36.9] },
    { text: 'EASTER ISLAND', at: EASTER, dx: -330, dy: -40, cls: 'dark', rot: -2, show: [34.6, 36.9], leader: true },
    { text: 'YOUR CITY = ? KM', screen: [100, 1240], at: SPOT, cls: 'red xl', rot: -3, show: [37.3, 40.39] },
  ],
  charts: [
    { type: 'dots', show: [21.2, 25.55], x: 60, y: 236, w: 880, n: 100, cols: 25, title: 'Of every 100 people on Earth', fill: 1.5, suffix: '',
      items: [{ value: 61, cls: 'gold', label: 'live within 5,000 km', t: 21.6 }, { value: 39, cls: 'ink', label: 'farther', t: 23.3 }] },
    { type: 'bars', show: [25.6, 32.55], x: 60, y: 236, w: 880, rowH: 82, barW: 400, title: 'Average distance to a human, km', sort: false, max: 11500, fmt: km, grow: .8,
      note: 'OWN CALCULATION · 8 BILLION PEOPLE',
      items: [
        { label: 'PUNJAB', value: 5180, t: 25.7 }, { label: 'LONDON', value: 7090, cls: 'blue', t: 26.3 },
        { label: 'NEW YORK', value: 10260, cls: 'ink', t: 28.3 }, { label: 'SYDNEY', value: 11170, cls: 'red', t: 30.4 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'One spot.', sub: 'Closest to every human alive', show: [0.25, 4.5] },
    { fig: 'FIG. 02', text: 'Every point.', sub: 'Measured to all 8 billion', show: [4.6, 9.5] },
    { fig: 'FIG. 03', text: 'The winner.', sub: 'India–Pakistan border', show: [9.6, 16.0] },
    { fig: 'FIG. 04', text: '5,180 km.', sub: 'To the average human', show: [16.1, 21.1] },
    { fig: 'FIG. 07', text: 'Loneliest.', sub: 'South Pacific, near Easter Island', show: [32.65, 36.95] },
    { fig: 'FIG. 08', text: 'Your city?', sub: 'Comment it for its number', show: [37.0, 40.39] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.3, 'riser'], [0.5, 'tape'], [1.9, 'stamp'],
    [4.6, 'card'], [4.7, 'counter'], [6.2, 'tape'],
    [9.6, 'card'], [9.7, 'whoosh'], [11.0, 'reveal'], [11.6, 'stamp'], [12.2, 'tape'], [13.2, 'tape'],
    [16.1, 'card'], [16.2, 'whoosh'], [17.0, 'pen_long'], [17.6, 'counter'], [18.4, 'tape'], [19.0, 'hit'],
    [21.2, 'whoosh_s'], [21.4, 'pen'], [21.6, 'counter'], [23.2, 'hit'],
    [25.6, 'whoosh_s'], [25.7, 'click'], [26.2, 'pen'], [26.3, 'click'], [28.2, 'pen'], [28.3, 'click'], [30.3, 'pen'], [30.4, 'click'], [31.4, 'hit'],
    [32.65, 'card'], [32.8, 'whoosh'], [34.2, 'drum'], [34.3, 'stamp'], [34.8, 'tape'],
    [37.0, 'card'], [37.1, 'whoosh'], [37.3, 'tape'], [38.2, 'swell'],
  ],
};
