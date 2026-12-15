// "India, measured": pilot of the per-country format. Five numbers from our own calculations (reels/calc/country.py).
// 1. True size: India (3.29M km²) moved onto Europe without distortion.
// 2. Most remote point: 22.41°N 79.42°E (near Seoni, Madhya Pradesh), 654 km from the nearest border or coast.
// 3. 23.8% of humanity (~1.9 billion) lives within 2,000 km of Delhi.
// 4. Mean distance from Delhi to every human: ~5,190 km (global minimum 5,180 km, 370 km away in Punjab).
// 5. Antipode of Delhi: 28.61°S 102.79°W, South Pacific, ~670 km from Easter Island (nearest inhabited place).
const IN = [79, 22], DEL = [77.21, 28.61], REM = [79.42, 22.41], ANTI = [-102.79, -28.61], EASTER = [-109.35, -27.12], EU = [12, 48];
const RAYS = [[-0.13, 51.51], [37.62, 55.75], [31.24, 30.04], [3.38, 6.52], [106.85, -6.2], [151.21, -33.87], [139.69, 35.68], [116.4, 39.9], [-74.01, 40.71], [-46.63, -23.55]];
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), cl = x => Math.max(0, Math.min(1, x));
const COLORS = ['#e2b23a', '#c9772b', '#b23b2b', '#5a2a22', '#2a2620'];
const km = v => (Math.round(v / 10) * 10).toLocaleString('en-US');

export default {
  duration: 42.793,
  fps: 60,
  focusY: 900,
  rivers: false,
  clipMax: 150,
  camera: [
    [0, 79, 22, 380],
    [1.7, 79, 22, 880, 'io'],
    [5.5, 79, 22, 900, 'lin'],
    [7.6, 12, 47, 1200, 'fly'],
    [11.2, 12, 47, 1250, 'lin'],
    [12.6, 79.4, 21.6, 1850, 'fly'],
    [17.9, 79.4, 21.6, 1930, 'lin'],
    [19.2, 77.2, 26.5, 900, 'io'],
    [27.3, 77.2, 26.5, 930, 'lin'],
    [28.6, 77.2, 22, 310, 'io'],
    [33.7, 70, 22, 316, 'lin'],
    [35.0, 172, -6, 300, 'fly'],
    [36.4, -102.79, -28.61, 520, 'fly'],
    [39.7, -104, -28.4, 560, 'lin'],
    [41.0, 79, 22, 420, 'fly'],
    [42.8, 79, 22, 440, 'lin'],
  ],
  shakes: [[1.8, 7], [7.7, 5], [14.2, 6], [24.9, 5], [36.5, 8]],
  heat: [
    { data: 'avg', show: [28.2, 34.6], scale: [5180, 14835], colors: COLORS, r: [.2, .47], invert: true, sweep: { from: DEL, t: [28.2, 29.6], max: Math.PI }, opacity: .7 },
    { data: 'avg', show: [35.6, 39.9], scale: [5180, 14835], colors: COLORS, r: [.2, .47], invert: true, opacity: .55 },
  ],
  highlights: [
    { geo: { country: '356' }, style: 'gold', show: [0.3, 5.7], reveal: { from: IN, dur: 1.0 }, edgeWidth: 2.6 },
    { geo: { country: '356' }, style: 'goldhatch', show: [5.5, 11.3], edgeWidth: 2 },
    { geo: { country: '356' }, style: 'gold', noclip: true, opacity: .86, fly: { to: EU, t: [5.6, 7.6] }, show: [5.4, 11.3], edgeWidth: 3 },
    { geo: { country: '356' }, style: 'goldhatch', show: [11.6, 27.5], edgeWidth: 2.6 },
    { geo: { country: '356' }, style: 'gold', show: [40.4, 42.8], edgeWidth: 2.6 },
  ],
  outlines: [
    { circle: { center: REM, km: 654, grow: [13.4, 14.6] }, show: [13.4, 17.9], color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.10)' },
    { circle: { center: DEL, km: 2000, grow: [19.4, 20.8] }, show: [19.4, 27.4], color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(220,169,51,.18)' },
  ],
  routes: [
    { from: REM, to: [85.55, 22.41], show: [14.2, 17.9], draw: [14.2, 14.9], width: 5, color: '#2a2620', headR: 0 },
    ...RAYS.map((to, i) => ({ from: DEL, to, show: [28.9, 33.6], draw: [28.9 + i * .07, 30.2 + i * .07], width: 3.4, color: '#2a2620', headR: 6 })),
  ],
  marks: [
    { at: REM, kind: 'pulse', show: [12.9, 17.9] }, { at: REM, kind: 'xred', show: [13.0, 17.9], size: 14 },
    { at: DEL, kind: 'xred', show: [19.2, 33.7], size: 13 }, { at: DEL, kind: 'pulse', show: [28.4, 33.7] },
    { at: ANTI, kind: 'pulse', show: [36.3, 39.8] }, { at: ANTI, kind: 'xred', show: [36.4, 39.8], size: 15 },
    { at: EASTER, kind: 'x', show: [37.2, 39.8], size: 10 },
  ],
  labels: [
    { text: 'INDIA', at: [79, 22.5], size: 60, cls: 'big', show: [0.9, 5.4] },
    { text: 'SOUTH PACIFIC', at: [-110, -38], size: 40, cls: 'sea', show: [36.6, 39.7] },
  ],
  tags: [
    { text: '5 NUMBERS', at: IN, dx: -210, dy: 250, cls: 'red huge', rot: -5, show: [2.0, 4.6] },
    { text: 'NOBODY CALCULATED', at: IN, dx: -190, dy: 370, cls: 'dark xl', rot: 2, show: [2.6, 4.6] },
    { text: 'INDIA · TRUE SIZE', at: EU, dx: -450, dy: 60, cls: 'dark xl', rot: -3, show: [7.7, 11.1] },
    { text: 'NORWAY', at: [10.5, 61.8], dx: 60, dy: -30, cls: 'paper xl', rot: -2, show: [8.7, 11.1], leader: true },
    { text: 'NORTH AFRICA', at: [10.5, 33.2], dx: 60, dy: 50, cls: 'paper xl', rot: 2, show: [9.6, 11.1], leader: true },
    { text: '654 KM', at: REM, dx: -160, dy: -110, cls: 'red huge', rot: -5, show: [14.3, 17.8] },
    { text: 'FROM ANY BORDER OR COAST', at: REM, dx: -250, dy: 330, cls: 'dark xl', rot: 2, show: [15.4, 17.8] },
    { text: 'NEAR SEONI, MADHYA PRADESH', at: REM, dx: 30, dy: 80, cls: 'paper', rot: -2, show: [13.3, 17.8], leader: true },
    { text: 'DELHI', at: DEL, dx: 30, dy: -44, cls: 'dark', rot: -3, show: [19.3, 27.3] },
    { text: '2,000 KM', at: [77.21, 10.7], dx: -90, dy: 40, cls: 'paper', rot: -2, show: [20.6, 27.3] },
    { text: '1.9 BILLION PEOPLE', at: DEL, dx: -330, dy: 170, cls: 'red xl', rot: -4, show: [21.4, 27.3] },
    { text: '≈ 1 IN 4 HUMANS', screen: [100, 1262], at: DEL, cls: 'xl', rot: 2, show: [24.9, 27.3] },
    { text: 'DELHI', at: DEL, dx: 30, dy: -44, cls: 'dark', rot: -3, show: [28.6, 33.6] },
    { text: 'TOP 5 OF 500 BIG CITIES', screen: [100, 1262], at: DEL, cls: 'red xl', rot: -3, show: [30.9, 33.6] },
    { text: 'STRAIGHT THROUGH THE EARTH', screen: [90, 1262], at: DEL, cls: 'dark xl', rot: -2, show: [34.0, 36.2] },
    { text: 'THE OTHER SIDE OF DELHI', at: ANTI, dx: -330, dy: 110, cls: 'red xl', rot: -4, show: [36.6, 39.7] },
    { text: 'NEAREST PEOPLE: 670 KM', at: ANTI, dx: -300, dy: 210, cls: 'paper xl', rot: 2, show: [37.6, 39.7] },
    { text: 'EASTER ISLAND', at: EASTER, dx: -300, dy: -60, cls: 'dark', rot: -2, show: [37.2, 39.7], leader: true },
    { text: 'WHICH COUNTRY NEXT?', screen: [100, 1255], at: IN, cls: 'red xl', rot: -3, show: [40.2, 42.8] },
  ],
  charts: [
    { type: 'dots', show: [20.6, 27.4], x: 60, y: 236, w: 880, n: 100, cols: 25, title: '3 / 5 · Of every 100 people on Earth', fill: 1.6,
      items: [{ value: 24, cls: 'gold', label: 'within 2,000 km of Delhi', t: 21.4 }, { value: 76, cls: 'ink', label: 'everyone else', t: 23.4 }] },
    { type: 'bars', show: [28.4, 33.7], x: 60, y: 236, w: 880, rowH: 82, barW: 400, title: '4 / 5 · Average distance to a human, km', sort: false, max: 11500, fmt: km, grow: .7,
      items: [
        { label: 'DELHI', value: 5190, t: 28.6 }, { label: 'LONDON', value: 7090, cls: 'blue', t: 29.4 },
        { label: 'NEW YORK', value: 10260, cls: 'ink', t: 30.0 }, { label: 'SYDNEY', value: 11170, cls: 'red', t: 30.6 },
      ] },
  ],
  cards: [
    { fig: 'MEASURED · № 01', text: 'India.', sub: 'Five numbers you have never seen', show: [0.25, 4.7] },
    { fig: '1 / 5', text: 'True size.', sub: 'India, placed on Europe', show: [4.8, 11.3] },
    { fig: '2 / 5', text: 'Most remote.', sub: 'Farthest from border and coast', show: [11.4, 17.95] },
    { fig: '3 / 5', text: 'Neighbours.', sub: 'People within 2,000 km', show: [18.1, 20.5] },
    { fig: '5 / 5', text: 'Dig down.', sub: 'The exact other side', show: [33.9, 39.8] },
    { fig: 'NEXT', text: 'Your country?', show: [39.9, 42.8] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.3, 'riser'], [0.4, 'reveal'], [2.0, 'stamp'], [2.6, 'tape'],
    [4.8, 'card'], [5.6, 'whoosh'], [7.6, 'hit'], [7.7, 'tape'], [8.7, 'tape'], [9.6, 'tape'],
    [11.4, 'card'], [11.5, 'whoosh'], [13.4, 'pen_long'], [14.3, 'stamp'], [15.4, 'tape'],
    [18.1, 'card'], [18.2, 'whoosh_s'], [19.4, 'pen_long'], [21.4, 'counter'], [24.9, 'hit'],
    [28.3, 'whoosh'], [28.6, 'click'], [28.9, 'pen_long'], [29.4, 'click'], [30.0, 'click'], [30.6, 'click'], [30.9, 'tape'],
    [33.9, 'card'], [34.0, 'riser'], [34.3, 'whoosh'], [36.5, 'drum'], [36.6, 'stamp'], [37.6, 'tape'],
    [39.9, 'card'], [40.0, 'whoosh'], [40.2, 'tape'], [40.8, 'swell'],
  ],
};
