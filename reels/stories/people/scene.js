// One spot, one in six humans: the 1,000 km circle that holds the most people on Earth.
// Own calculation (reels/calc/people.py): NASA SEDAC Gridded Population of the World v4 (rev. 11, population count 2020,
// 0.25° cells, world total 7.97 billion). For every 1° point on Earth, sum of all cells within 1,000 km (great circle),
// refined to 0.05°. Best point 25.05°N 79.50°E, near Chhatarpur / Khajuraho, Madhya Pradesh: 1,289 million people,
// 16.2% of the world (1 in 6.2). A 1,000 km cap covers 0.615% of Earth's surface. The circle touches 6 countries
// (India, Nepal, China, Pakistan, Bangladesh, Bhutan). Americas in 2020: about 1.02 billion.
// Same circle elsewhere: best spot in China (31.5°N 112.5°E) 1,110 M, Shanghai 810, the 35-country spot in Czechia 342,
// Lagos 327, London 282, New York 140, Tokyo 137, Sydney 16, Perth 2.1.
const D = await fetch('/stories/people/data.json').then(r => r.json());
const SPOT = [79.5, 25.05], CZ = [15.4, 50.22], NY = [-74.01, 40.71], PER = [115.86, -31.95];
const cl = x => Math.max(0, Math.min(1, x)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const G0 = 15.0, G1 = 20.6, rad = t => 1000 * cl((t - G0) / (G1 - G0)), tc = km => G0 + (G1 - G0) * km / 1000;
const inside = r => { const i = Math.min(D.rs.length - 2, Math.floor(r / 10)), f = r / 10 - i; return D.cum[i] + (D.cum[i + 1] - D.cum[i]) * f; };
const KEEP = ['Kanpur', 'Lucknow', 'Bhopal', 'Jaipur', 'Nagpur', 'Indore', 'Delhi', 'Patna', 'Ahmedabad', 'Surat', 'Hyderabad', 'Lahore', 'Pune', 'Kolkata', 'Mumbai'];
const CITIES = D.cities.filter(c => KEEP.includes(c.name));
const LAB = { Delhi: [0, .75], Lucknow: [1.9, .5], Patna: [0, .75], Kolkata: [-1.2, .8], Mumbai: [1.5, -1.0], Lahore: [0, .8], Hyderabad: [0, -1.1], Ahmedabad: [0, .75], Jaipur: [-1.6, .5], Nagpur: [0, -1.0] };
const POPC = ['#ecd79a', '#dca933', '#c8602c', '#7a1d14'], PSCALE = [30000, 9e6];
const RSW = 1000 / 6371 / 1.1;                               // heat sweep radius that keeps pace with a 1,000 km circle
const pop = (show, sweep) => ({ data: 'pop', show, log: true, scale: PSCALE, colors: POPC, r: [.2, .66], opacity: .95, ...(sweep ? { sweep: { ...sweep, max: RSW, soft: .012 } } : {}) });
const circle = (center, grow, show, ease) => ({ circle: { center, km: 1000, grow, ...(ease ? { ease } : {}) }, show, color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.06)' });

export default {
  duration: 41.719,
  fps: 60,
  focusY: 880,
  rivers: false,
  camera: [
    [0, 79.5, 25.05, 1650],
    [1.8, 79.5, 25.05, 2250, 'io'],
    [6.6, 79.5, 25.05, 2340, 'lin'],
    [8.0, 79, 14, 430, 'fly'],
    [9.5, 76, 16, 445, 'lin'],
    [11.0, 79.4, 24.8, 4300, 'fly'],
    [13.2, 79.4, 24.8, 4500, 'lin'],
    [14.6, 79.5, 25.05, 2300, 'io'],
    [25.9, 79.5, 25.05, 2350, 'lin'],
    [27.3, 72, 18, 400, 'fly'],
    [28.7, 68, 20, 408, 'lin'],
    [30.1, 15.4, 50.2, 2300, 'fly'],
    [33.0, 15.4, 50.2, 2340, 'lin'],
    [34.2, -74.01, 40.71, 2300, 'fly'],
    [35.7, -74.01, 40.71, 2330, 'lin'],
    [36.75, 115.86, -31.95, 2300, 'fly'],
    [38.15, 115.86, -31.95, 2330, 'lin'],
    [39.45, 60, 22, 330, 'fly'],
    [41.72, 70, 22, 330, 'lin'],
  ],
  shakes: [[2.6, 7], [20.7, 8], [31.5, 5], [34.9, 4], [37.0, 4]],
  heat: [
    pop([0.3, 6.7], { from: SPOT, t: [0.4, 1.6] }),
    { data: 'p1000', show: [6.9, 9.7], scale: [2, 1289], colors: ['#ecd79a', '#dca933', '#b23b2b', '#4d1711'], r: [.15, .52], sweep: { from: SPOT, t: [7.0, 9.1], max: Math.PI }, opacity: .92 },
    pop([G0, 26.1], { from: SPOT, t: [G0, G1] }),
    pop([26.2, 28.9]),
    pop([29.3, 33.2], { from: CZ, t: [29.6, 30.5] }),
    pop([33.6, 35.9], { from: NY, t: [33.8, 34.5] }),
    pop([36.3, 38.25], { from: PER, t: [36.5, 37.0] }),
    { data: 'p1000', show: [38.5, 41.72], scale: [2, 1289], colors: ['#ecd79a', '#dca933', '#b23b2b', '#4d1711'], r: [.15, .52], opacity: .85 },
  ],
  highlights: [
    { geo: { country: '356' }, style: 'goldhatch', show: [9.9, 14.9], fade: .5, edgeWidth: 2.4 },
  ],
  outlines: [
    circle(SPOT, [0.4, 1.6], [0.4, 6.7], 'lin'),
    circle(SPOT, [G0, G1], [G0, 28.9], 'lin'),
    circle(CZ, [29.6, 30.5], [29.6, 33.2], 'lin'),
    circle(NY, [33.8, 34.5], [33.8, 35.9], 'lin'),
    circle(PER, [36.5, 37.0], [36.5, 38.25], 'lin'),
  ],
  routes: [
    { from: SPOT, to: [89.43, 25.05], show: [1.0, 6.7], draw: [1.0, 1.7], width: 5, color: '#2a2620', headR: 0 },
  ],
  marks: [
    { at: SPOT, kind: 'pulse', show: [0.3, 6.7] }, { at: SPOT, kind: 'xred', show: [0.4, 6.7], size: 13 },
    { at: SPOT, kind: 'pulse', show: [10.6, 16.0] }, { at: SPOT, kind: 'xred', show: [10.6, 28.9], size: 13 },
    { at: [77.21, 28.61], kind: 'x', show: [10.9, 14.6], size: 10 },
    ...CITIES.filter(c => LAB[c.name]).map(c => ({ at: c.at, kind: 'x', show: [tc(c.km), 25.9], size: 8 })),
    { at: CZ, kind: 'xred', show: [29.6, 33.2], size: 13 }, { at: NY, kind: 'xred', show: [33.8, 35.9], size: 13 }, { at: PER, kind: 'xred', show: [36.5, 38.25], size: 13 },
  ],
  labels: [
    { text: 'I N D I A', at: [79.5, 21.0], size: 44, cls: 'big', show: [10.2, 14.4] },
    { text: 'DELHI', at: [77.21, 29.25], size: 26, cls: 'big', show: [10.9, 14.4] },
    { text: 'KHAJURAHO', at: [80.9, 24.35], size: 22, cls: 'big', show: [11.2, 14.4] },
    ...CITIES.filter(c => LAB[c.name]).map(c => ({ text: c.name.toUpperCase(), at: [c.at[0] + LAB[c.name][0], c.at[1] + LAB[c.name][1]], size: 22, cls: 'big', show: [tc(c.km) + .1, 25.8] })),
    { text: 'NEW YORK', at: [-68.6, 39.3], size: 32, cls: 'big', show: [33.9, 35.7] },
    { text: 'PERTH', at: [115.9, -30.6], size: 32, cls: 'big', show: [36.6, 38.15] },
  ],
  tags: [
    { text: '1,000 KM', at: [85.2, 25.05], dx: -80, dy: -44, cls: 'paper', rot: -2, show: [1.6, 6.6] },
    { text: '1 IN 6 HUMANS', screen: [90, 1262], at: SPOT, cls: 'red huge', rot: -4, show: [2.6, 6.6] },
    { text: t => 'POINTS CHECKED: ' + Math.round(64800 * io(cl((t - 7.0) / 2.1))).toLocaleString('en-US'), screen: [90, 1180], at: SPOT, cls: 'dark xl', rot: -2, show: [7.0, 9.5] },
    { text: 'DARKER = MORE PEOPLE WITHIN 1,000 KM', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [7.6, 9.5] },
    { text: 'THE SPOT', at: SPOT, dx: 70, dy: -120, cls: 'red xl', rot: -4, show: [10.8, 14.4], leader: true },
    { text: '25.05°N 79.50°E', at: SPOT, dx: -360, dy: 120, cls: 'dark', rot: 2, show: [11.4, 14.4] },
    { text: '1,000 KM', at: [85.2, 25.05], dx: -80, dy: -44, cls: 'paper', rot: -2, show: [20.4, 25.8] },
    { text: 'EVERY DOT = PEOPLE', screen: [90, 1272], at: SPOT, cls: 'paper', rot: 1.5, show: [15.6, 20.4] },
    { text: '1.3 BILLION', screen: [90, 1130], at: SPOT, cls: 'red huge', rot: -4, show: [20.9, 25.8] },
    { text: '> NORTH + SOUTH AMERICA', screen: [90, 1262], at: SPOT, cls: 'dark xl', rot: 1.5, show: [23.2, 25.8] },
    { text: '0.6% OF EARTH', screen: [90, 1180], at: SPOT, cls: 'red huge', rot: -4, show: [27.2, 28.8] },
    { text: '16% OF HUMANITY', screen: [90, 1310], at: SPOT, cls: 'dark xl', rot: 1.5, show: [27.7, 28.8] },
    { text: '35 COUNTRIES', screen: [90, 1160], at: CZ, cls: 'paper xl', rot: -2, show: [30.3, 33.1] },
    { text: '342 MILLION', screen: [90, 1272], at: CZ, cls: 'red huge', rot: -4, show: [31.5, 33.1] },
    { text: '140 MILLION', screen: [90, 1272], at: NY, cls: 'red huge', rot: -4, show: [34.9, 36.15] },
    { text: '2 MILLION', screen: [90, 1272], at: PER, cls: 'red huge', rot: -4, show: [37.0, 38.3] },
    { text: 'HOW MANY NEAR YOU?', screen: [100, 1290], at: SPOT, cls: 'red xl', rot: -3, show: [38.6, 41.72] },
  ],
  charts: [
    { type: 'tally', show: [14.7, 20.9], x: 60, y: 236, w: 880, unit: 'million people inside', rows: 3, rowH: 60, nbW: 400, numSize: 170,
      value: t => Math.round(inside(rad(t)) / 1e6).toLocaleString('en-US'),
      items: CITIES.map(c => ({ label: c.name.toUpperCase(), t: tc(c.km) })) },
    { type: 'dots', show: [21.0, 25.9], x: 60, y: 236, w: 880, n: 100, cols: 25, fill: 1.3, suffix: '%',
      items: [{ value: 16, cls: 'red', label: 'of humanity, inside this circle', t: 21.2 }, { value: 84, cls: 'ink', label: 'everyone else', t: 22.3 }] },
    { type: 'bars', show: [38.3, 41.72], x: 60, y: 520, w: 880, rowH: 70, barW: 400, title: 'People within 1,000 km', max: 1289, fmt: v => Math.round(v).toLocaleString('en-US') + ' M', grow: .5,
      note: 'OWN CALCULATION · NASA GPW v4 · 2020',
      items: [
        { label: 'THE SPOT', value: 1289, cls: 'red', t: 38.3 }, { label: 'SHANGHAI', value: 810, t: 38.5 }, { label: 'CZECH SPOT', value: 342, t: 38.7 }, { label: 'LAGOS', value: 327, t: 38.9 },
        { label: 'LONDON', value: 282, t: 39.1 }, { label: 'NEW YORK', value: 140, cls: 'ink', t: 39.3 }, { label: 'SYDNEY', value: 16, cls: 'ink', t: 39.5 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'One spot.', sub: '1 in 6 humans within 1,000 km', show: [0.25, 6.65] },
    { fig: 'FIG. 02', text: 'Every point.', sub: 'Checked one by one', show: [6.75, 9.5] },
    { fig: 'FIG. 03', text: 'Central India.', sub: 'Near the temples of Khajuraho', show: [9.55, 13.05] },
    { fig: 'FIG. 04', text: 'Count them.', sub: 'Radius: 1,000 km', show: [13.1, 14.6] },
    { fig: 'FIG. 05', text: '0.6%.', sub: "Of the planet's surface", show: [26.0, 28.75] },
    { fig: 'FIG. 06', text: 'Europe.', sub: 'The 35-country spot', show: [28.8, 33.1] },
    { fig: 'FIG. 07', text: 'New York. Perth.', show: [33.15, 38.1] },
    { fig: 'FIG. 08', text: 'Your city?', show: [38.15, 41.72] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.5, 'pen'], [2.6, 'stamp'],
    [6.75, 'card'], [6.8, 'whoosh'], [7.0, 'counter'],
    [9.55, 'card'], [9.7, 'whoosh'], [10.8, 'tape'], [11.4, 'tape'],
    [13.1, 'card'], [15.0, 'pen_long'], [15.1, 'counter'], [17.0, 'counter'], [18.9, 'counter'],
    ...CITIES.map(c => [+tc(c.km).toFixed(2), 'click']), [20.7, 'hit'], [20.9, 'stamp'], [23.2, 'tape'],
    [26.0, 'card'], [26.2, 'whoosh'], [27.2, 'tape'], [27.7, 'tape'],
    [28.8, 'card'], [28.9, 'whoosh'], [29.6, 'pen'], [30.3, 'tape'], [31.5, 'stamp'],
    [33.15, 'card'], [33.2, 'whoosh_s'], [33.8, 'pen'], [34.9, 'hit'], [35.75, 'whoosh_s'], [36.5, 'pen'], [37.0, 'hit'],
    [38.15, 'card'], [38.2, 'whoosh'], [38.3, 'click'], [38.5, 'click'], [38.7, 'click'], [38.9, 'click'], [39.1, 'click'], [39.3, 'click'], [39.5, 'click'], [39.7, 'swell'],
  ],
};
