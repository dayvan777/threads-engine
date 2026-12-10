// The Louisiana Purchase — scene timeline. Times are seconds into voice.wav (see timing.json).
const NOLA = [-90.07, 29.95], DC = [-77.04, 38.9], PARIS = [2.35, 48.86], HAITI = [-72.4, 19.0], LONDON = [-0.13, 51.5];
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (k) => 1 - Math.pow(1 - k, 3);
const count = (t, a, b, to, fmt) => fmt(to * ease(clamp((t - a) / (b - a))));

const US1803 = ['Maine', 'New Hampshire', 'Vermont', 'Massachusetts', 'Rhode Island', 'Connecticut', 'New York', 'New Jersey',
  'Pennsylvania', 'Delaware', 'Maryland', 'District of Columbia', 'Virginia', 'West Virginia', 'North Carolina', 'South Carolina', 'Georgia',
  'Kentucky', 'Tennessee', 'Ohio', 'Indiana', 'Illinois', 'Michigan', 'Wisconsin', 'Alabama', 'Mississippi'];
const FIFTEEN = ['Louisiana', 'Arkansas', 'Missouri', 'Iowa', 'Minnesota', 'Oklahoma', 'Kansas', 'Nebraska', 'South Dakota',
  'North Dakota', 'Texas', 'New Mexico', 'Colorado', 'Wyoming', 'Montana'];
const STATE_T0 = 39.8, STATE_STEP = 0.13;

export default {
  duration: 47.25,
  focusY: 1000,
  captionsFrom: 0,
  // [t, centerLon, centerLat, scale, easing-into-this-key]
  camera: [
    [0, -95.5, 38.5, 1500],
    [4.9, -94, 37.5, 1680, 'lin'],
    [6.9, -90.25, 30.5, 4800, 'io'],
    [7.6, -90.2, 30.4, 5000, 'lin'],
    [9.7, -87.6, 35.2, 2750, 'io'],
    [12.95, -87.4, 35.4, 2850, 'lin'],
    [15.0, -37.5, 46.5, 760, 'io'],
    [18.0, -37.5, 46.5, 790, 'lin'],
    [19.3, -38, 36, 620, 'io'],
    [22.95, -38, 36.5, 650, 'lin'],
    [24.1, -1, 46.6, 2300, 'io'],
    [24.9, -1, 46.6, 2450, 'lin'],
    [27.0, -100, 39.5, 2100, 'io'],
    [29.1, -100, 39.5, 2160, 'lin'],
    [36.4, -100, 39.3, 2380, 'lin'],
    [37.7, -91, 39, 1480, 'io'],
    [42.4, -91.5, 39, 1540, 'lin'],
    [47.25, -95, 40, 1260, 'io'],
  ],
  shakes: [[24.15, 6], [34.3, 9]],

  highlights: [
    { geo: { country: '250' }, style: 'goldhatch', show: [13.6, 25.6], edgeWidth: 2 },
    { geo: { states: US1803 }, style: 'hatch', show: [0.9, 5.2], edgeWidth: 1.1, fade: .6 },
    { geo: { country: '826' }, style: 'redhatch', show: [21.0, 23.1], edgeWidth: 2 },
    { geo: { states: US1803 }, style: 'hatch', show: [36.9, 48], edgeWidth: 1.1, fade: .6 },
    { geo: 'purchase', style: 'gold', show: [29.2, 48], reveal: { from: NOLA, dur: 1.7 }, edgeWidth: 3 },
  ],
  outlines: [
    { geo: 'purchase', show: [25.7, 48], trace: [25.8, 28.9], width: 4, dash: '' },
  ],
  flows: [
    { geo: 'mississippi', show: [7.9, 13.0], grow: 2.2 },
    { geo: 'ohio', show: [8.6, 13.0], grow: 1.8 },
  ],
  ridges: [
    { show: [9.4, 13.0], points: [[-85.2, 34.2], [-84.1, 35.0], [-83.0, 35.8], [-81.9, 36.5], [-80.7, 37.3], [-79.6, 38.2], [-78.6, 39.2], [-77.6, 40.2], [-76.6, 41.1]] },
  ],
  stateBorders: { names: FIFTEEN, show: [STATE_T0, 48], stagger: STATE_STEP },
  routes: [
    { from: DC, to: PARIS, show: [13.5, 18.1], draw: [13.9, 15.9] },
  ],
  marks: [
    { at: NOLA, kind: 'pulse', show: [5.5, 13.05] },
    { at: DC, kind: 'x', show: [13.6, 18.1], size: 12 },
    { at: PARIS, kind: 'x', show: [15.6, 25.6], size: 12 },
    { at: HAITI, kind: 'xred', show: [19.4, 23.1], size: 30 },
    { at: NOLA, kind: 'pulse', show: [42.7, 48] },
  ],
  labels: [
    { text: 'UNITED STATES', at: [-82.5, 38.2], size: 32, show: [1.0, 5.0], cls: 'big' },
    { text: 'PARIS', at: [2.35, 49.9], size: 34, show: [23.8, 25.6], cls: 'big' },
    { text: 'GULF OF MEXICO', at: [-90, 25.6], size: 30, cls: 'sea', show: [0.2, 13.0] },
    { text: 'MISSISSIPPI R.', at: [-91.55, 35.7], size: 28, cls: 'sea', rotate: -78, show: [8.4, 13.0] },
    { text: 'OHIO R.', at: [-86.3, 38.55], size: 28, cls: 'sea', rotate: 18, show: [9.0, 13.0] },
    { text: 'APPALACHIANS', at: [-79.6, 36.6], size: 26, cls: 'sea', rotate: -38, show: [9.4, 13.0] },
    { text: 'ATLANTIC OCEAN', at: [-42, 41], size: 34, cls: 'sea', show: [13.5, 25.0] },
    { text: 'FRANCE', at: [2.4, 46.4], size: 26, show: [13.6, 23.2], cls: 'big' },
    { text: 'CARIBBEAN SEA', at: [-74, 14.6], size: 24, cls: 'sea', show: [19.0, 24.8] },
    { text: 'LOUISIANA', at: [-103, 45.2], size: 58, cls: 'big', show: [30.0, 48] },
    { text: 'NEW SPAIN', at: [-106.5, 31.6], size: 30, show: [26.2, 48] },
    { text: 'BRITISH NORTH AMERICA', at: [-99, 51.7], size: 26, show: [26.2, 48] },
    { text: 'GULF OF MEXICO', at: [-89.5, 26.2], size: 28, cls: 'sea', show: [26.2, 48] },
    { text: 'UNITED STATES', at: [-83.5, 38.6], size: 34, cls: 'big', show: [37.0, 48] },
    { text: 'ATLANTIC', at: [-72, 34.5], size: 28, cls: 'sea', show: [37.0, 48] },
  ],
  tags: [
    { text: 'NEW ORLEANS · 1803', at: NOLA, dx: -170, dy: -78, show: [5.7, 13.0] },
    { text: 'WASHINGTON', at: DC, dx: -40, dy: 52, cls: 'paper', show: [13.8, 18.0] },
    { text: 'PARIS', at: PARIS, dx: -130, dy: 52, cls: 'paper', show: [15.7, 18.0] },
    { text: (t) => count(t, 15.3, 16.9, 10e6, money), at: [-38, 52.5], dx: -150, dy: -110, cls: 'xl', show: [15.2, 18.0] },
    { text: 'SAINT-DOMINGUE · 1802', at: HAITI, dx: 44, dy: 56, cls: 'red', show: [19.6, 23.0] },
    { text: 'WAR WITH BRITAIN', at: LONDON, dx: -330, dy: 70, cls: 'red', show: [21.2, 23.0] },
    { text: (t) => count(t, 29.6, 31.4, 828000, (v) => Math.round(v).toLocaleString('en-US') + ' SQ MI'), at: [-100.5, 39.6], dx: -175, dy: 0, cls: 'paper xl', show: [29.5, 34.25] },
    { text: (t) => count(t, 32.2, 33.6, 15e6, money), at: [-100.5, 37.2], dx: -150, dy: 20, cls: 'xl', show: [32.1, 34.25] },
    { text: '×2', at: [-99, 33.6], dx: -80, dy: 0, cls: 'huge', rot: -6, show: [37.9, 39.6] },
    { text: 'NAPOLEON NEEDS MONEY', at: PARIS, dx: -230, dy: 120, cls: 'red', show: [23.9, 25.6] },
  ],
  cards: [
    { fig: 'FIG. 01', text: '1803.', sub: 'The best real estate deal in history', show: [0.25, 4.95] },
    { fig: 'FIG. 02', text: 'One city.', show: [5.1, 7.45] },
    { fig: 'FIG. 03', text: 'The port.', sub: 'Every crop from the West floated past it', show: [7.6, 12.95] },
    { fig: 'FIG. 04', text: 'The offer.', sub: 'New Orleans only', show: [13.05, 17.95] },
    { fig: 'FIG. 05', text: 'The problem.', sub: 'Haiti, 1802 · Britain, 1803', show: [18.05, 22.95] },
    { fig: 'FIG. 06', text: 'Cash. Fast.', show: [23.0, 25.15] },
    { fig: 'FIG. 07', text: 'Everything.', show: [29.1, 34.1] },
    { fig: 'FIG. 08', text: 'The price.', show: [34.2, 36.45] },
    { fig: 'FIG. 09', text: 'Doubled.', sub: 'Overnight', show: [36.5, 39.6] },
    { fig: 'FIG. 10', text: (t) => `${Math.max(1, Math.min(15, Math.floor((t - STATE_T0) / STATE_STEP) + 1))} states.`, sub: 'Born from that land', show: [39.65, 42.45] },
    { fig: 'FIG. 11', text: (t) => `A city.<span class="l2" style="opacity:${clamp((t - 44.25) / .3)}">A continent.</span>`, show: [42.55, 48] },
  ],
  quotes: [
    { html: '“What would you give for <b>the whole</b> of Louisiana?”', who: '— TALLEYRAND, FRENCH FOREIGN MINISTER · APRIL 11, 1803', show: [25.25, 29.0] },
  ],
  stamps: [
    { html: '3¢<small>AN ACRE</small>', x: 520, y: 980, rot: -11, show: [34.3, 36.45] },
  ],
  cues: [
    // [time, sound]
    [0.25, 'card'], [0.6, 'riser'],
    [5.0, 'whoosh'], [5.1, 'card'], [5.7, 'tape'], [5.5, 'pen'],
    [7.6, 'card'], [7.9, 'water'], [7.75, 'whoosh_s'],
    [13.0, 'whoosh'], [13.05, 'card'], [13.9, 'pen_long'], [15.2, 'tape'], [15.3, 'counter'],
    [18.05, 'card'], [18.1, 'whoosh_s'], [19.4, 'scratch'], [19.6, 'tape'], [21.0, 'drum'], [21.2, 'tape'],
    [23.0, 'card'], [23.1, 'whoosh'], [23.9, 'tape'], [24.15, 'hit'],
    [25.25, 'card'], [25.4, 'whoosh'], [25.8, 'pen_long'],
    [29.1, 'card'], [29.2, 'reveal'], [29.5, 'tape'], [29.6, 'counter'], [32.1, 'tape'], [32.2, 'counter'],
    [34.2, 'card'], [34.3, 'stamp'],
    [36.5, 'card'], [36.6, 'whoosh'], [37.9, 'tape'],
    [39.65, 'card'], ...Array.from({ length: 15 }, (_, i) => [STATE_T0 + i * STATE_STEP, 'click']),
    [42.55, 'card'], [44.25, 'swell'],
  ],
};
