// Half of humanity in one circle: 3,300 km around Mong Khet, Myanmar (Danny Quah, LSE, 2015).
// Times in seconds of voice.wav. Shapes: Natural Earth 50m (public domain), built by build_geo.py.
const C = [99.38, 21.70], R = 3300 / 6371;
const dest = ([lon, lat], b, d) => {
  const r = Math.PI / 180, la1 = lat * r, lo1 = lon * r, br = b * r;
  const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
  const lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
  return [lo2 / r, la2 / r];
};
const RADIUS = { type: 'LineString', coordinates: Array.from({ length: 41 }, (_, i) => dest(C, 235, R * i / 40)) };
const MID = dest(C, 235, R * .55);

export default {
  duration: 45.0,
  focusY: 930,
  rivers: false,
  camera: [
    [0, 99.38, 21.7, 600],
    [3.0, 99.38, 21.7, 760, 'io'],
    [8.6, 99.38, 21.7, 800, 'lin'],
    [10.0, 99.38, 21.7, 5200, 'io'],
    [12.9, 99.38, 21.7, 5600, 'lin'],
    [14.0, 99.38, 21.7, 780, 'io'],
    [16.2, 99.38, 21.7, 790, 'lin'],
    [17.0, 101, 24, 820, 'io'],
    [22.8, 101, 24, 850, 'lin'],
    [24.0, 99.38, 21.7, 235, 'io'],
    [32.4, 99.38, 21.7, 250, 'lin'],
    [33.6, 100, 28, 1000, 'io'],
    [38.8, 100, 28, 1060, 'lin'],
    [40.0, 99.38, 21.7, 330, 'io'],
    [45.0, 99.38, 21.7, 350, 'lin'],
  ],
  shakes: [[1.6, 6], [5.7, 5], [29.6, 7]],
  highlights: [
    { geo: 'inside', style: 'gold', show: [1.1, 9.7], reveal: { from: C, dur: 1.3 }, edgeWidth: 1.6 },
    { geo: { country: '104' }, style: 'goldhatch', show: [9.5, 13.6], edgeWidth: 2.4 },
    { geo: 'inside', style: 'gold', show: [13.6, 33.4], edgeWidth: 1.6 },
    { geo: 'outside', style: 'redhatch', show: [23.6, 33.2], edgeWidth: 1.2 },
    { geo: 'inside', style: 'goldhatch', show: [33.3, 39.6], edgeWidth: 1.2 },
    { geo: 'inside', style: 'gold', show: [39.5, 45.0], edgeWidth: 1.6 },
    { geo: 'outside', style: 'redhatch', show: [40.2, 45.0], edgeWidth: 1.2 },
  ],
  outlines: [
    { geo: 'ring', show: [0.3, 45.0], trace: [0.35, 1.8], width: 7, color: '#b23b2b', dash: '20 10' },
    { geo: RADIUS, show: [14.1, 22.8], trace: [14.2, 15.3], width: 6, color: '#2a2620', dash: '12 8' },
  ],
  flows: [
    { geo: 'ganges', show: [34.4, 39.6], width: 7 },
    { geo: 'yangtze', show: [34.8, 39.6], width: 7 },
    { geo: 'huang', show: [35.2, 39.6], width: 7 },
  ],
  marks: [
    { at: C, kind: 'pulse', show: [9.4, 13.3] },
    { at: C, kind: 'xred', show: [9.6, 16.2], size: 18 },
    { at: C, kind: 'pulse', show: [40.2, 45.0] },
  ],
  labels: [
    { text: 'MONG KHET', at: [99.38, 22.05], size: 40, cls: 'big', show: [10.2, 13.2] },
    { text: 'MYANMAR', at: [97.0, 20.7], size: 44, cls: 'big', show: [10.0, 13.2] },
    { text: 'CHINA', at: [101.8, 23.3], size: 40, cls: 'big', show: [10.0, 13.2] },
    { text: 'LAOS', at: [101.9, 20.3], size: 40, cls: 'big', show: [10.0, 13.2] },
    { text: 'THAILAND', at: [99.6, 19.3], size: 40, cls: 'big', show: [10.0, 13.2] },
    { text: 'CHINA', at: [104, 33], size: 46, cls: 'big', show: [17.0, 22.8] },
    { text: 'INDIA', at: [78.5, 21.5], size: 46, cls: 'big', show: [18.1, 22.8] },
    { text: 'BANGLADESH', at: [90.3, 24.6], size: 30, cls: 'big', show: [19.2, 22.8] },
    { text: 'VIETNAM', at: [110.5, 13.5], size: 32, cls: 'big', show: [20.3, 22.8] },
    { text: 'PHILIPPINES', at: [122, 16.5], size: 32, cls: 'big', show: [21.4, 22.8] },
    { text: 'BAY OF BENGAL', at: [88.5, 15], size: 26, cls: 'sea', show: [16.5, 22.8] },
    { text: 'GANGES', at: [83.5, 24.0], size: 34, cls: 'big', show: [34.6, 39.0] },
    { text: 'YANGTZE', at: [111.5, 28.6], size: 34, cls: 'big', show: [35.0, 39.0] },
    { text: 'YELLOW RIVER', at: [108, 38.4], size: 34, cls: 'big', show: [35.4, 39.0] },
  ],
  tags: [
    { text: 'INSIDE', at: C, dx: -100, dy: -40, cls: 'huge', rot: -5, show: [1.6, 3.7] },
    { text: 'OUTSIDE', screen: [40, 1255], at: C, cls: 'red xl', rot: 3, show: [2.6, 3.7] },
    { text: t => `${(4.2 * Math.min(1, Math.max(0, (t - 4.1) / 1.6))).toFixed(1)} BILLION`, at: C, dx: -330, dy: -40, cls: 'huge', rot: -4, show: [4.0, 8.7] },
    { text: '> 50% OF ALL HUMANS', at: C, dx: -280, dy: 100, cls: 'paper xl', rot: 2, show: [6.2, 8.7] },
    { text: 'THE CENTER', at: C, dx: 30, dy: 70, cls: 'dark xl', rot: 2, show: [11.0, 13.2] },
    { text: '≈ 2,000 MI', at: MID, dx: -40, dy: -110, cls: 'huge', rot: -4, show: [14.8, 16.3] },
    { text: '3,300 KM RADIUS', at: MID, dx: -10, dy: 20, cls: 'paper', rot: 2, show: [15.0, 16.3] },
    { text: 'EUROPE', at: [15, 50], dx: -60, dy: -20, cls: 'red', show: [24.3, 32.4] },
    { text: 'AFRICA', at: [20, 5], dx: -60, dy: -20, cls: 'red', show: [25.2, 32.4] },
    { text: 'THE AMERICAS', at: [-75, 30], dx: -100, dy: 70, cls: 'red', show: [26.1, 32.4] },
    { text: 'RUSSIA', at: [80, 62], dx: -60, dy: -20, cls: 'red', show: [27.2, 32.4] },
    { text: 'AUSTRALIA', at: [134, -25], dx: -80, dy: -20, cls: 'red', show: [28.1, 32.4] },
    { text: '< 7%', screen: [560, 1110], at: C, cls: 'huge', rot: -4, show: [29.6, 32.6] },
    { text: 'OF EARTH’S SURFACE', screen: [430, 1235], at: C, cls: 'paper xl', rot: 2, show: [30.2, 32.6] },
    { text: 'MONSOON RAIN', at: [88, 19], dx: -220, dy: 40, cls: 'xl', rot: -3, show: [35.6, 39.0] },
    { text: 'RICE FARMING', at: [112, 24], dx: -130, dy: 60, cls: 'paper xl', rot: 3, show: [36.8, 39.0] },
    { text: 'INSIDE?', at: C, dx: -120, dy: -40, cls: 'huge', rot: -5, show: [40.4, 45.0] },
    { text: 'OR OUTSIDE?', screen: [60, 1200], at: C, cls: 'red xl', rot: 3, show: [41.4, 45.0] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'This circle.', show: [0.25, 3.8] },
    { fig: 'FIG. 02', text: 'Half of us.', sub: '4.2 billion people (UN, 2022)', show: [3.85, 8.8] },
    { fig: 'FIG. 03', text: 'Mong Khet.', sub: 'Shan State, Myanmar', show: [8.85, 13.2] },
    { fig: 'FIG. 04', text: '3,300 km.', sub: 'About 2,050 miles', show: [13.25, 16.1] },
    { fig: 'FIG. 05', text: 'Inside.', show: [16.15, 23.0] },
    { fig: 'FIG. 06', text: 'Outside.', sub: 'Everyone else', show: [23.05, 29.2] },
    { fig: 'FIG. 07', text: 'Less than 7%.', sub: 'Of the planet’s surface', show: [29.25, 32.7] },
    { fig: 'FIG. 08', text: 'Why?', show: [32.75, 34.0] },
    { fig: 'FIG. 09', text: 'Rivers & rice.', show: [34.05, 39.0] },
    { fig: 'FIG. 10', text: 'Where are you?', sub: 'Inside or outside', show: [39.1, 45.0] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.3, 'pen_long'], [0.5, 'riser'], [1.1, 'reveal'], [1.6, 'stamp'], [2.6, 'tape'],
    [3.85, 'card'], [4.0, 'counter'], [5.7, 'hit'], [6.2, 'tape'],
    [8.85, 'card'], [8.9, 'whoosh'], [9.6, 'drum'], [11.0, 'tape'],
    [13.25, 'card'], [13.2, 'whoosh'], [14.2, 'pen'], [14.8, 'tape'], [15.0, 'tape'],
    [16.15, 'card'], [17.0, 'click'], [18.1, 'click'], [19.2, 'click'], [20.3, 'click'], [21.4, 'click'],
    [23.05, 'card'], [23.2, 'whoosh'], [24.3, 'tape'], [25.2, 'tape'], [26.1, 'tape'], [27.2, 'tape'], [28.1, 'tape'],
    [29.25, 'card'], [29.6, 'stamp'], [30.2, 'tape'],
    [32.75, 'card'], [32.9, 'whoosh'],
    [34.05, 'card'], [34.4, 'water'], [35.6, 'tape'], [36.8, 'tape'],
    [39.1, 'card'], [39.3, 'whoosh'], [40.2, 'swell'], [40.4, 'hit'], [41.4, 'tape'],
  ],
};
