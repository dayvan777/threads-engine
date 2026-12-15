// The world in 2100: UN World Population Prospects 2024, medium variant. Times in seconds of voice.wav.
// 2024 → 2100 (billions): India 1.451 → 1.505, China 1.419 → 0.633, USA 0.345 → 0.421,
// Pakistan 0.251 → 0.511, Nigeria 0.233 → 0.477, DR Congo 0.109 → 0.429. TFR: China ≈ 1.0, Nigeria ≈ 4.5.
const CHN = [104, 35], NGA = [8, 9.5], WORLD = [50, 18];
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const cl = x => Math.max(0, Math.min(1, x));
const fmtB = v => (v >= 1 ? v.toFixed(2) + 'B' : Math.round(v * 1000) + 'M');

export default {
  duration: 33.2,
  fps: 60,
  focusY: 900,
  rivers: false,
  camera: [
    [0, 104, 35, 820],
    [4.4, 104, 35, 900, 'lin'],
    [8.9, 104, 35, 960, 'lin'],
    [10.3, 60, 22, 330, 'fly'],
    [20.4, 60, 22, 350, 'lin'],
    [21.6, 35, 18, 315, 'fly'],
    [23.7, 35, 18, 330, 'lin'],
    [24.9, 104, 33, 1000, 'fly'],
    [26.5, 104, 33, 1050, 'lin'],
    [27.7, 8, 9.5, 1700, 'fly'],
    [29.6, 8, 9.5, 1800, 'lin'],
    [30.9, 35, 18, 320, 'fly'],
    [33.2, 35, 18, 305, 'lin'],
  ],
  shakes: [[2.6, 7], [8.6, 5], [17.9, 5]],
  highlights: [
    { geo: { country: '156' }, style: 'red', show: [0.3, 8.4], reveal: { from: CHN, dur: 1.0 }, edgeWidth: 2.6 },
    { geo: { country: '156' }, style: 'redhatch', show: [8.2, 10.4], edgeWidth: 2.6 },
    ...[['356', 'gold'], ['156', 'red'], ['586', 'ink'], ['566', 'gold'], ['180', 'gold'], ['840', 'blue']].map(([id, st], i) =>
      ({ geo: { country: id }, style: st, show: [21.0 + i * .25, 23.9], edgeWidth: 2 })),
    { geo: { country: '156' }, style: 'redhatch', show: [24.2, 26.8], edgeWidth: 2.4 },
    { geo: { country: '566' }, style: 'gold', show: [27.0, 29.7], reveal: { from: NGA, dur: .8 }, edgeWidth: 2.6 },
    ...['356', '156', '586', '566', '180', '840'].map((id, i) => ({ geo: { country: id }, style: 'gold', show: [30.4 + i * .12, 33.2], edgeWidth: 2 })),
  ],
  labels: [
    { text: 'CHINA', at: [103, 36], size: 56, cls: 'big', show: [0.6, 8.6] },
    { text: 'CHINA', at: [103, 36], size: 46, cls: 'big', show: [24.4, 26.6] },
    { text: 'NIGERIA', at: [8, 9.8], size: 46, cls: 'big', show: [27.3, 29.5] },
  ],
  tags: [
    { text: '−55%', at: CHN, dx: -170, dy: 120, cls: 'red huge', rot: -6, show: [2.6, 4.6] },
    { text: t => fmtB(1.419 + (0.633 - 1.419) * io(cl((t - 5.4) / 3.0))), at: CHN, dx: -250, dy: 190, cls: 'paper huge', rot: -4, show: [5.0, 9.0] },
    { text: t => (t < 6.8 ? '2024' : '2100'), at: CHN, dx: -90, dy: -230, cls: 'dark xl', rot: 3, show: [5.2, 9.0] },
    { text: t => (t < 14.4 ? 'NIGERIA ×2' : t < 15.8 ? 'PAKISTAN ×2' : 'DR CONGO ×4'), screen: [560, 1260], at: WORLD, cls: 'red xl', rot: -3, show: [12.3, 18.2] },
    { text: '#1 STAYS #1', screen: [520, 1260], at: WORLD, cls: 'xl', rot: -3, show: [18.5, 20.6] },
    { text: '#1 INDIA', at: [79, 22], dx: -60, dy: -40, cls: 'xl', rot: -3, show: [21.2, 23.8] },
    { text: '#2 CHINA', at: [104, 35], dx: -40, dy: -50, cls: 'red', rot: 2, show: [21.45, 23.8] },
    { text: '#3 PAKISTAN', at: [69, 30], dx: -230, dy: -70, cls: 'dark', rot: -2, show: [21.7, 23.8] },
    { text: '#4 NIGERIA', at: [8, 9.5], dx: -200, dy: -40, cls: 'paper', rot: 2, show: [21.95, 23.8] },
    { text: '#5 DR CONGO', at: [23, -3], dx: -120, dy: 30, cls: 'paper', rot: -2, show: [22.2, 23.8] },
    { text: '#6 USA', at: [-98, 39], dx: -50, dy: 0, cls: 'xl', rot: 3, show: [22.45, 23.8] },
    { text: '≈ 1 CHILD', at: CHN, dx: -170, dy: 110, cls: 'red huge', rot: -4, show: [25.3, 26.7] },
    { text: 'PER WOMAN', at: CHN, dx: -120, dy: 240, cls: 'paper xl', rot: 2, show: [25.5, 26.7] },
    { text: '4+ CHILDREN', at: NGA, dx: -250, dy: 120, cls: 'huge', rot: -4, show: [28.1, 29.6] },
    { text: 'PER WOMAN', at: NGA, dx: -120, dy: 250, cls: 'paper xl', rot: 2, show: [28.3, 29.6] },
    { text: 'WHERE WILL YOURS BE?', screen: [110, 1200], at: WORLD, cls: 'red xl', rot: -3, show: [30.4, 33.2] },
  ],
  charts: [
    { type: 'bars', show: [9.5, 20.8], x: 60, y: 540, w: 880, rowH: 84, barW: 390, title: 'Population · UN forecast', year: [2024, 2100], morph: [12.2, 17.9],
      note: 'UN WPP 2024 · MEDIUM VARIANT', max: 1.55, fmt: fmtB, grow: .6,
      items: [
        { label: 'INDIA', from: 1.451, to: 1.505, t: 9.7 },
        { label: 'CHINA', from: 1.419, to: 0.633, cls: 'red', t: 9.9 },
        { label: 'USA', from: 0.345, to: 0.421, cls: 'blue', t: 10.1 },
        { label: 'PAKISTAN', from: 0.251, to: 0.511, cls: 'ink', t: 10.3 },
        { label: 'NIGERIA', from: 0.233, to: 0.477, t: 10.5 },
        { label: 'DR CONGO', from: 0.109, to: 0.429, cls: 'paper', t: 10.7 },
      ] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'China, 2100.', show: [0.25, 4.85] },
    { fig: 'FIG. 02', text: '1.4B → 0.63B', show: [4.9, 9.4] },
    { fig: 'FIG. 03', text: 'The forecast.', sub: 'United Nations', show: [9.45, 12.15] },
    { fig: 'FIG. 04', text: 'Fast forward.', sub: '2024 → 2100', show: [12.2, 18.3] },
    { fig: 'FIG. 05', text: 'New top six.', show: [18.35, 24.0] },
    { fig: 'FIG. 06', text: 'Why?', sub: 'Children per woman', show: [24.05, 29.9] },
    { fig: 'FIG. 07', text: 'Your country?', show: [29.95, 33.2] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.3, 'riser'], [0.4, 'reveal'], [2.6, 'stamp'],
    [4.9, 'card'], [5.4, 'counter'], [8.4, 'hit'],
    [9.45, 'card'], [9.6, 'whoosh'], [9.7, 'click'], [9.9, 'click'], [10.1, 'click'], [10.3, 'click'], [10.5, 'click'], [10.7, 'click'],
    [12.2, 'card'], [12.2, 'counter'], [12.3, 'tape'], [14.4, 'tape'], [15.8, 'tape'], [17.9, 'hit'],
    [18.35, 'card'], [18.5, 'tape'], [20.9, 'whoosh'], [21.2, 'tape'], [21.7, 'tape'], [22.2, 'tape'],
    [24.05, 'card'], [24.2, 'whoosh'], [25.3, 'stamp'], [27.0, 'whoosh'], [28.1, 'stamp'],
    [29.95, 'card'], [30.2, 'whoosh'], [30.4, 'tape'], [30.6, 'swell'],
  ],
};
