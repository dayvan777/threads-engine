// Gibraltar — 300 years over 2.6 square miles. Times in seconds of voice.wav (see timing.json)
// High-zoom coastline: OpenStreetMap data (ODbL, © OpenStreetMap contributors) via @geo-maps/countries-land-100m.
const GIB = [-5.3485, 36.136], BORDER = [-5.345, 36.1535], OLIVEROS = [-5.5173, 36.0372], CIRES = [-5.4831, 35.9084],
  FLEET0 = [-5.44, 36.06], FLEET1 = [-5.366, 36.127];
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (k) => 1 - Math.pow(1 - k, 3);
const count = (t, a, b, to) => Math.round(to * ease(clamp((t - a) / (b - a)))).toLocaleString('en-US');
const SHIPS_MED = { type: 'LineString', coordinates: [[-14, 35.6], [-9, 35.85], [-5.6, 35.97], [-3, 36.1], [2, 37.4], [8, 38.0], [14, 36.8]] };
const SHIPS_E = { type: 'LineString', coordinates: [[-6.7, 35.88], [-6.0, 35.93], [-5.55, 35.975], [-5.33, 36.03], [-5.0, 36.08], [-4.3, 36.17]] };
const SHIPS_W = { type: 'LineString', coordinates: [[-4.3, 36.07], [-5.0, 35.99], [-5.33, 35.96], [-5.55, 35.93], [-6.0, 35.87], [-6.7, 35.8]] };

// 1967 referendum ballot: 12,138 Britain vs 44 Spain
const BAL = { show: [34.5, 41.6], gb: [35.7, 37.6], es: [38.7, 39.3] };
let ballot = null;
function drawBallot(t, { overlay, E, prog, vis }) {
  if (!ballot) {
    const n = document.createElement('div'); n.className = 'chart'; overlay.appendChild(n);
    n.innerHTML = `<svg viewBox="0 0 880 640">
      <text class="ax" x="48" y="74">GIBRALTAR · SOVEREIGNTY REFERENDUM · 1967</text>
      <line x1="48" x2="832" y1="98" y2="98" stroke="#2a2620" stroke-width="2"/>
      <text class="big" x="48" y="214">Britain</text><text class="big n1" x="832" y="214" text-anchor="end"></text>
      <rect x="48" y="244" height="74" fill="#d9a531" stroke="#2a2620" stroke-width="3" class="b1"/>
      <text class="big" x="48" y="420">Spain</text><text class="big n2" x="832" y="420" text-anchor="end"></text>
      <rect x="48" y="450" height="74" fill="#b23b2b" stroke="#2a2620" stroke-width="3" class="b2"/>
      <text class="ax pc" x="832" y="590" text-anchor="end"></text>
    </svg>`;
    ballot = { n, b1: n.querySelector('.b1'), b2: n.querySelector('.b2'), n1: n.querySelector('.n1'), n2: n.querySelector('.n2'), pc: n.querySelector('.pc') };
  }
  const v = vis(t, BAL.show, .35, .3);
  ballot.n.style.opacity = v; ballot.n.style.display = v ? '' : 'none'; if (!v) return;
  const k0 = E.out(prog(t, BAL.show[0], BAL.show[0] + .45));
  ballot.n.style.transform = `translateY(${(1 - k0) * 60}px) rotate(${-.6 + (1 - k0) * 2}deg)`;
  const k1 = E.out(prog(t, ...BAL.gb)), k2 = E.out(prog(t, ...BAL.es)), W = 784;
  ballot.b1.setAttribute('width', Math.max(1, W * k1));
  ballot.b2.setAttribute('width', k2 > 0 ? Math.max(5, W * 44 / 12138 * k2) : 0);
  ballot.n1.textContent = Math.round(12138 * k1).toLocaleString('en-US');
  ballot.n2.textContent = k2 > 0 ? String(Math.round(44 * k2)) : '';
  ballot.pc.textContent = t > 39.6 ? '99.64%  vs  0.36%' : '';
}

export default {
  duration: 51.6,
  focusY: 1000,
  rivers: false,
  lakes: false,
  detail: { from: 20000, land: 'detailLand', borders: false },
  camera: [
    [0, -5.352, 36.138, 420000],
    [3.0, -5.352, 36.138, 460000, 'lin'],
    [4.7, -4.5, 44.5, 1700, 'io'],
    [6.3, -4.5, 44.5, 1780, 'lin'],
    [7.8, 9, 38.5, 1250, 'io'],
    [9.3, 9, 38.5, 1300, 'lin'],
    [10.4, -5.47, 36.0, 115000, 'io'],
    [11.9, -5.47, 36.0, 120000, 'lin'],
    [13.2, -5.5, 36.0, 26000, 'io'],
    [16.8, -5.5, 36.0, 27500, 'lin'],
    [18.0, -5.385, 36.105, 150000, 'io'],
    [25.8, -5.38, 36.11, 165000, 'lin'],
    [26.7, -5.355, 36.15, 330000, 'io'],
    [32.8, -5.355, 36.147, 350000, 'lin'],
    [33.9, -5.352, 36.138, 380000, 'io'],
    [41.6, -5.352, 36.138, 400000, 'lin'],
    [42.6, -5.346, 36.149, 720000, 'io'],
    [45.6, -5.346, 36.149, 780000, 'lin'],
    [46.6, -5.352, 36.138, 430000, 'io'],
    [48.7, -5.352, 36.138, 450000, 'lin'],
    [49.9, -5.3, 36.32, 62000, 'io'],
    [51.6, -5.3, 36.32, 66000, 'lin'],
  ],
  shakes: [[18.6, 6], [24.85, 8], [31.9, 8], [43.3, 7]],
  highlights: [
    { geo: 'gibraltar', style: 'gold', show: [0.3, 51.6], reveal: { from: GIB, dur: 1.0 }, edgeWidth: 4 },
    { geo: { country: '724' }, style: 'redhatch', show: [3.6, 6.4], edgeWidth: 2 },
    { geo: { country: '826' }, style: 'hatch', show: [3.6, 6.4], edgeWidth: 2 },
    { geo: 'morocco', style: 'hatch', show: [9.7, 17.0], edgeWidth: 2 },
    { geo: 'gibraltar', style: 'redhatch', show: [17.1, 20.0], edgeWidth: 4 },
    { geo: 'spain', style: 'redhatch', show: [26.4, 33.2], edgeWidth: 2 },
    { geo: 'spain', style: 'redhatch', show: [49.3, 51.6], edgeWidth: 2 },
  ],
  flows: [
    { geo: SHIPS_MED, show: [7.4, 9.4], grow: 1.4, color: '#24425e', width: 6 },
    { geo: SHIPS_E, show: [12.6, 17.0], grow: 1.6, color: '#24425e', width: 6 },
    { geo: SHIPS_W, show: [13.2, 17.0], grow: 1.6, color: '#24425e', width: 6 },
  ],
  outlines: [{ geo: 'border', show: [42.3, 45.9], trace: [42.5, 43.3], width: 12, color: '#b23b2b', dash: '' }],
  routes: [
    { from: OLIVEROS, to: CIRES, show: [10.0, 12.1], draw: [10.1, 11.0], color: '#b23b2b', width: 6 },
    { from: FLEET0, to: FLEET1, show: [17.9, 21.4], draw: [18.0, 18.8], color: '#2a2620', width: 6 },
  ],
  marks: [
    { at: GIB, kind: 'pulse', show: [4.7, 9.4] },
    { at: GIB, kind: 'pulse', show: [49.6, 51.6] },
    { at: [-5.357, 36.165], kind: 'xred', show: [26.5, 33.2], size: 20 },
    { at: [-5.343, 36.168], kind: 'xred', show: [26.9, 33.2], size: 20 },
    { at: [-5.37, 36.163], kind: 'xred', show: [27.3, 33.2], size: 20 },
    { at: [-5.376, 36.145], kind: 'xred', show: [27.7, 33.2], size: 20 },
    { at: [-5.33, 36.158], kind: 'xred', show: [28.1, 33.2], size: 20 },
  ],
  labels: [
    { text: 'SPAIN', at: [-5.345, 36.168], size: 34, cls: 'big', show: [0.5, 3.6] },
    { text: 'BAY OF GIBRALTAR', at: [-5.385, 36.118], size: 22, cls: 'sea', rotate: -80, show: [0.5, 3.6] },
    { text: 'MEDITERRANEAN', at: [-5.322, 36.122], size: 22, cls: 'sea', rotate: -80, show: [0.5, 3.6] },
    { text: 'SPAIN', at: [-3.8, 40.2], size: 34, cls: 'big', show: [4.4, 6.4] },
    { text: 'BRITAIN', at: [-1.6, 52.6], size: 34, cls: 'big', show: [4.4, 6.4] },
    { text: 'ATLANTIC OCEAN', at: [-11, 41.5], size: 26, cls: 'sea', show: [7.4, 9.4] },
    { text: 'MEDITERRANEAN SEA', at: [16, 35.6], size: 28, cls: 'sea', show: [7.4, 9.4] },
    { text: 'EUROPE', at: [-5.6, 36.1], size: 34, cls: 'big', show: [10.0, 12.0] },
    { text: 'AFRICA', at: [-5.42, 35.86], size: 34, cls: 'big', show: [10.0, 12.0] },
    { text: 'ATLANTIC', at: [-6.25, 35.7], size: 28, cls: 'sea', show: [12.8, 17.0] },
    { text: 'MEDITERRANEAN', at: [-4.75, 36.3], size: 28, cls: 'sea', show: [12.8, 17.0] },
    { text: 'SPAIN', at: [-5.6, 36.35], size: 32, cls: 'big', show: [12.8, 17.0] },
    { text: 'MOROCCO', at: [-5.55, 35.62], size: 32, cls: 'big', show: [12.8, 17.0] },
    { text: 'BAY OF GIBRALTAR', at: [-5.405, 36.1], size: 24, cls: 'sea', show: [18.2, 25.8] },
    { text: 'SPAIN', at: [-5.43, 36.17], size: 32, cls: 'big', show: [18.2, 25.8] },
    { text: 'SPAIN', at: [-5.36, 36.177], size: 34, cls: 'big', show: [26.8, 33.0] },
    { text: 'SPAIN', at: [-5.34, 36.1575], size: 34, cls: 'big', show: [42.8, 45.8] },
    { text: 'GIBRALTAR', at: [-5.348, 36.1485], size: 34, cls: 'big', show: [42.8, 45.8] },
    { text: 'SPAIN', at: [-5.4, 36.55], size: 40, cls: 'big', show: [50.0, 51.6] },
  ],
  tags: [
    { text: '2.6 SQ MI', at: GIB, dx: -400, dy: 150, cls: 'huge', rot: -5, show: [1.5, 3.7] },
    { text: '300 YEARS', at: GIB, dx: -130, dy: 90, cls: 'huge', rot: -4, show: [4.9, 6.4] },
    { text: 'GIBRALTAR', at: GIB, dx: 22, dy: -64, cls: 'dark', show: [7.0, 9.4] },
    { text: '9 MI', at: [-5.5, 35.973], dx: 34, dy: 0, cls: 'huge', rot: -4, show: [10.9, 12.0] },
    { text: 'GIBRALTAR', at: GIB, dx: 26, dy: -60, cls: 'dark', show: [13.6, 17.0] },
    { text: 'ANGLO-DUTCH FLEET', at: FLEET0, dx: -150, dy: 64, cls: 'paper', show: [18.3, 21.4] },
    { text: 'CAPTURED · 1704', at: GIB, dx: 40, dy: -40, cls: 'red', show: [19.6, 21.4] },
    { text: 'TREATY OF UTRECHT', at: GIB, dx: -440, dy: -120, cls: 'paper xl', rot: -3, show: [22.2, 25.9] },
    { text: '1727', at: [-5.357, 36.165], dx: 26, dy: -40, cls: 'red', show: [27.0, 29.2] },
    { text: '1779', at: [-5.33, 36.158], dx: 26, dy: -40, cls: 'red', show: [28.2, 29.2] },
    { text: (t) => count(t, 29.8, 31.6, 1324) + ' DAYS', at: [-5.35, 36.14], dx: -150, dy: 40, cls: 'huge', rot: -4, show: [29.6, 33.2] },
    { text: 'BORDER SEALED', at: BORDER, dx: -190, dy: -110, cls: 'red xl', rot: -3, show: [43.0, 45.9] },
    { text: '1969 – 1982', at: BORDER, dx: -110, dy: 70, cls: 'paper xl', rot: 3, show: [44.0, 45.9] },
    { text: 'BRITISH SINCE 1713', at: GIB, dx: -190, dy: 80, cls: 'xl', rot: -3, show: [46.8, 48.9] },
    { text: 'SPAIN WANTS IT BACK', at: GIB, dx: -360, dy: -110, cls: 'red xl', rot: -4, show: [50.2, 51.6] },
  ],
  cards: [
    { fig: 'FIG. 01', text: '2.6 sq mi.', sub: '6.8 km² · 300 years of fighting', show: [0.25, 6.4] },
    { fig: 'FIG. 02', text: 'The gate.', sub: 'Atlantic ↔ Mediterranean', show: [6.46, 9.42] },
    { fig: 'FIG. 03', text: '9 miles.', sub: 'Europe ↔ Africa', show: [9.48, 11.98] },
    { fig: 'FIG. 04', text: 'Chokepoint.', show: [12.04, 17.15] },
    { fig: 'FIG. 05', text: '1704.', sub: 'Captured from Spain', show: [17.21, 21.5] },
    { fig: 'FIG. 06', text: '1713.', sub: 'Treaty of Utrecht', show: [21.54, 26.05] },
    { fig: 'FIG. 07', text: 'Sieges.', sub: '1727 · 1779–83', show: [26.1, 29.25] },
    { fig: 'FIG. 08', text: 'The Great Siege.', sub: '1779 – 1783', show: [29.31, 33.2] },
    { fig: 'FIG. 09', text: '1967.', sub: 'Gibraltar votes', show: [33.25, 41.92] },
    { fig: 'FIG. 10', text: 'Sealed.', sub: 'Border closed by Spain', show: [41.98, 45.95] },
    { fig: 'FIG. 11', text: 'Still British.', show: [46.01, 48.85] },
    { fig: 'FIG. 12', text: 'Still wanted.', show: [48.9, 51.6] },
  ],
  stamps: [
    { html: 'FOREVER', x: 540, y: 1080, rot: -10, show: [24.85, 26.05] },
    { html: 'FAILED', x: 540, y: 1080, rot: -12, show: [31.9, 33.2] },
    { html: 'SEALED', x: 560, y: 1120, rot: -9, show: [43.3, 44.0] },
  ],
  update: drawBallot,
  cues: [
    [0.25, 'card'], [0.3, 'reveal'], [0.5, 'castanets'], [1.5, 'tape'], [3.6, 'whoosh'], [4.9, 'tape'], [4.95, 'hit'],
    [6.46, 'card'], [6.4, 'whoosh'], [6.5, 'castanets'], [7.0, 'tape'],
    [9.48, 'card'], [9.4, 'whoosh'], [10.1, 'pen'], [10.9, 'tape'],
    [12.04, 'card'], [12.0, 'whoosh_s'], [12.6, 'water'], [13.6, 'tape'],
    [17.21, 'card'], [17.1, 'whoosh'], [18.0, 'pen'], [18.3, 'tape'], [18.6, 'drum'], [19.6, 'tape'],
    [21.54, 'card'], [21.6, 'castanets'], [22.2, 'pen_long'], [24.85, 'stamp'],
    [26.1, 'card'], [26.0, 'whoosh_s'], [26.5, 'hit'], [27.3, 'hit'], [28.1, 'hit'], [27.0, 'tape'],
    [29.31, 'card'], [29.6, 'tape'], [29.8, 'counter'], [31.9, 'stamp'],
    [33.25, 'card'], [33.2, 'whoosh'], [34.5, 'card'], [35.7, 'counter'], [38.7, 'click'],
    [41.98, 'card'], [41.9, 'whoosh'], [42.5, 'pen_long'], [43.0, 'tape'], [43.3, 'stamp'], [44.0, 'tape'],
    [46.01, 'card'], [45.9, 'whoosh_s'], [46.8, 'tape'],
    [48.9, 'card'], [48.95, 'castanets'], [49.0, 'whoosh'], [50.2, 'tape'], [50.3, 'swell'],
  ],
};
