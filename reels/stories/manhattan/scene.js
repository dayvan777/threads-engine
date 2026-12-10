// The $24 Manhattan myth (1626) — times in seconds of voice.wav (see timing.json)
const MAN = [-73.968, 40.778], TIP = [-74.015, 40.703], AMS = [4.9, 52.37], NA = [-74.013, 40.704];
// rough extent of Lenapehoking, the Lenape homeland (approximate; fills are clipped to land)
const LENAPE = { type: 'Polygon', coordinates: [[[-75.55, 38.8], [-75.6, 39.1], [-75.9, 39.7], [-75.9, 40.6], [-75.6, 41.5], [-75.1, 42.2], [-74.3, 42.2], [-73.75, 41.6], [-73.6, 41.0], [-73.6, 40.6], [-73.95, 40.5], [-74.0, 40.0], [-74.9, 38.93], [-75.55, 38.8]]] };
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (k) => 1 - Math.pow(1 - k, 3);
const big = (v) => v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + ' TRILLION' : v >= 1e9 ? '$' + Math.round(v / 1e9) + ' BILLION'
  : v >= 1e6 ? '$' + Math.round(v / 1e6) + ' MILLION' : '$' + Math.round(v).toLocaleString('en-US');

// $24 compounding at 7% a year from 1626 to 2026
const Y0 = 1626, Y1 = 2026, R = 1.07, val = (y) => 24 * Math.pow(R, y - Y0), VMAX = val(Y1);
const CH = { show: [36.0, 44.55], draw: [37.2, 43.2] };
let chart = null;

function drawChart(t, { overlay, E, prog, vis }) {
  if (!chart) {
    const n = document.createElement('div'); n.className = 'chart'; overlay.appendChild(n);
    const W = 880, H = 640, x0 = 92, x1 = 820, y0 = 560, y1 = 120;
    const X = (y) => x0 + (y - Y0) / (Y1 - Y0) * (x1 - x0), Yv = (v) => y0 - v / 14e12 * (y0 - y1);
    let grid = '';
    for (const yr of [1626, 1726, 1826, 1926, 2026]) grid += `<line x1="${X(yr)}" x2="${X(yr)}" y1="${y0}" y2="${y0 + 10}" stroke="#2a2620" stroke-width="2"/><text class="ax" x="${X(yr)}" y="${y0 + 44}" text-anchor="middle">${yr}</text>`;
    for (const v of [5, 10]) grid += `<line x1="${x0}" x2="${x1}" y1="${Yv(v * 1e12)}" y2="${Yv(v * 1e12)}" stroke="rgba(42,38,32,.18)" stroke-width="2" stroke-dasharray="6 8"/><text class="ax" x="${x0 - 12}" y="${Yv(v * 1e12) + 9}" text-anchor="end">$${v}T</text>`;
    const pts = []; for (let y = Y0; y <= Y1; y += 1) pts.push([X(y), Yv(val(y))]);
    const d = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
    n.innerHTML = `<svg viewBox="0 0 ${W} ${H}">
      <text class="ax" x="40" y="64">$24 · 7% A YEAR · SINCE 1626</text>
      ${grid}
      <line x1="${x0}" x2="${x1}" y1="${y0}" y2="${y0}" stroke="#2a2620" stroke-width="3"/>
      <g class="ml"><line x1="${x0}" x2="${x1}" y1="${Yv(1e12)}" y2="${Yv(1e12)}" stroke="#b23b2b" stroke-width="4" stroke-dasharray="14 10"/>
        <text class="ax" x="${x0 + 10}" y="${Yv(1e12) - 16}" fill="#b23b2b" style="fill:#b23b2b">MANHATTAN LAND · $1T+</text></g>
      <path class="cv" d="${d}" fill="none" stroke="#d9a531" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" pathLength="1000"/>
      <path class="cv2" d="${d}" fill="none" stroke="#2a2620" stroke-width="3" stroke-linecap="round" pathLength="1000"/>
      <circle class="dot" r="13" fill="#2a2620"/>
      <text class="big val" x="${x1}" y="190" text-anchor="end"></text>
      <text class="ax yr" x="${x1}" y="236" text-anchor="end"></text>
    </svg>`;
    chart = { n, X, Yv, cv: n.querySelector('.cv'), cv2: n.querySelector('.cv2'), dot: n.querySelector('.dot'), val: n.querySelector('.val'), yr: n.querySelector('.yr'), ml: n.querySelector('.ml') };
  }
  const v = vis(t, CH.show, .35, .3);
  chart.n.style.opacity = v; chart.n.style.display = v ? '' : 'none'; if (!v) return;
  const k0 = E.out(prog(t, CH.show[0], CH.show[0] + .45));
  chart.n.style.transform = `translateY(${(1 - k0) * 60}px) rotate(${.6 - (1 - k0) * 2}deg)`;
  // time runs linearly in years; the curve hugs zero for three centuries, then explodes
  const k = prog(t, CH.draw[0], CH.draw[1]), yr = Y0 + (Y1 - Y0) * (k < .5 ? k * 1.5 : .75 + (k - .5) * .5);
  const yy = Math.min(Y1, yr), vv = val(yy);
  // pathLength along the curve isn't linear in years; approximate by sampling arc length
  if (!chart.arc) {
    chart.arc = []; let s = 0, prev = null;
    for (let y = Y0; y <= Y1; y++) { const p = [chart.X(y), chart.Yv(val(y))]; if (prev) s += Math.hypot(p[0] - prev[0], p[1] - prev[1]); chart.arc.push(s); prev = p; }
    chart.arcT = s;
  }
  const i = Math.floor(yy - Y0), f = yy - Y0 - i, a = chart.arc[i] + ((chart.arc[Math.min(i + 1, chart.arc.length - 1)] - chart.arc[i]) * f);
  const L = 1000 * a / chart.arcT;
  for (const c of [chart.cv, chart.cv2]) { c.setAttribute('stroke-dasharray', `${L} 2000`); }
  chart.dot.setAttribute('cx', chart.X(yy)); chart.dot.setAttribute('cy', chart.Yv(vv)); chart.dot.style.opacity = k > 0 ? 1 : 0;
  chart.val.textContent = k > 0 ? big(vv) : '$24';
  chart.yr.textContent = String(Math.round(yy));
  chart.ml.style.opacity = E.out(prog(t, 39.6, 40.2));
}

export default {
  duration: 47.6,
  focusY: 1000,
  rivers: false,
  lakes: false,
  detail: { from: 20000, land: 'detailLand' },
  camera: [
    [0, -73.6, 40.6, 3800],
    [2.9, -73.968, 40.772, 175000, 'io'],
    [6.7, -73.968, 40.772, 190000, 'lin'],
    [8.7, -35.5, 48, 790, 'io'],
    [11.8, -35.5, 48, 820, 'lin'],
    [13.6, -73.99, 40.74, 30000, 'io'],
    [19.3, -73.99, 40.74, 33000, 'lin'],
    [20.4, -73.98, 40.76, 70000, 'io'],
    [23.9, -73.98, 40.76, 76000, 'lin'],
    [25.0, -74.6, 40.45, 15000, 'io'],
    [28.6, -74.6, 40.45, 16000, 'lin'],
    [29.9, -73.968, 40.772, 175000, 'io'],
    [35.8, -73.968, 40.772, 195000, 'lin'],
    [37.0, -73.97, 40.75, 60000, 'io'],
    [44.3, -73.97, 40.75, 66000, 'lin'],
    [45.4, -73.968, 40.772, 165000, 'io'],
    [47.6, -73.968, 40.772, 172000, 'lin'],
  ],
  shakes: [[3.6, 7], [6.0, 5], [33.6, 8], [41.6, 6]],
  highlights: [
    { geo: 'manhattan', style: 'gold', show: [1.0, 8.2], reveal: { from: TIP, dur: 1.6 }, edgeWidth: 3 },
    { geo: 'manhattan', style: 'goldhatch', show: [13.4, 28.8], edgeWidth: 3 },
    { geo: LENAPE, style: 'goldhatch', show: [25.1, 28.9], reveal: { from: MAN, dur: 1.0 }, edgeWidth: 0, edge: false },
    { geo: 'manhattan', style: 'gold', show: [29.6, 47.6], reveal: { from: TIP, dur: 1.4 }, edgeWidth: 3 },
  ],
  routes: [{ from: AMS, to: NA, show: [8.6, 13.0], draw: [9.0, 11.6], color: '#2a2620', width: 5 }],
  marks: [
    { at: AMS, kind: 'x', show: [8.9, 13.0], size: 14 },
    { at: NA, kind: 'pulse', show: [11.5, 13.2] },
    { at: TIP, kind: 'x', show: [14.0, 19.2], size: 12 },
    { at: MAN, kind: 'pulse', show: [25.2, 28.6] },
  ],
  labels: [
    { text: 'MANHATTAN', at: [-73.97, 40.785], size: 40, cls: 'big', rotate: -61, show: [1.6, 8.2] },
    { text: 'HUDSON', at: [-74.03, 40.79], size: 24, cls: 'sea', rotate: -70, show: [1.8, 8.2] },
    { text: 'EAST RIVER', at: [-73.935, 40.755], size: 24, cls: 'sea', rotate: -55, show: [1.8, 8.2] },
    { text: 'ATLANTIC OCEAN', at: [-40, 42], size: 32, cls: 'sea', show: [8.7, 13.0] },
    { text: 'AMSTERDAM', at: [4.9, 53.6], size: 26, cls: 'big', show: [9.0, 13.0] },
    { text: 'NEW AMSTERDAM', at: [-70, 44.2], size: 26, cls: 'big', show: [11.4, 13.0] },
    { text: 'MANHATTAN', at: [-73.968, 40.8], size: 26, cls: 'big', rotate: -61, show: [13.8, 24.0] },
    { text: 'LENAPEHOKING', at: [-75.0, 40.3], size: 44, cls: 'big', show: [25.0, 28.8] },
    { text: 'LENAPE HOMELAND · APPROX.', at: [-75.0, 40.17], size: 24, cls: 'sea', show: [25.3, 28.8] },
    { text: 'NEW YORK HARBOR', at: [-74.06, 40.62], size: 22, cls: 'sea', show: [14.0, 19.2] },
  ],
  tags: [
    { text: '$24', at: MAN, dx: 60, dy: -80, cls: 'huge', rot: -5, show: [3.55, 8.2], strike: [5.9, 6.3] },
    { text: 'DUTCH WEST INDIA CO.', at: AMS, dx: -150, dy: 84, cls: 'paper', show: [9.3, 13.0] },
    { text: '60 GUILDERS OF GOODS', at: NA, dx: -200, dy: 70, cls: 'xl', rot: -4, show: [13.3, 15.6] },
    { text: 'PETER MINUIT · 1626', at: NA, dx: 30, dy: -64, cls: 'paper', show: [10.9, 12.3] },
    { text: '60 GUILDERS', at: MAN, dx: -320, dy: -150, cls: 'paper xl', rot: -4, show: [20.0, 23.9] },
    { text: '≈ $24 · 1840s MATH', at: MAN, dx: -320, dy: -40, cls: 'xl', rot: 3, show: [21.2, 23.9] },
    { text: 'SHARE THE LAND', screen: [470, 560], at: MAN, cls: 'paper xl', rot: -3, show: [25.8, 28.8] },
    { text: 'SELL IT FOREVER', screen: [470, 670], at: MAN, cls: 'red xl', rot: 2, show: [26.8, 28.8], strike: [27.7, 28.1] },
    { text: (t) => { const v = 1e12 * ease(clamp((t - 30.3) / 2.2)); return v > .995e12 ? '$1 TRILLION+' : big(v); }, at: MAN, dx: -40, dy: -40, cls: 'xl', rot: -4, show: [30.2, 33.5] },
    { text: 'LAND ONLY', at: MAN, dx: -40, dy: 40, cls: 'paper', show: [31.6, 33.5] },
    { text: '$24 → $14T', at: MAN, dx: -260, dy: -110, cls: 'huge', rot: -4, show: [44.7, 47.6] },
    { text: 'LAND · $1T+', at: MAN, dx: -200, dy: 10, cls: 'paper xl', rot: 3, show: [45.2, 47.6] },
  ],
  cards: [
    { fig: 'FIG. 01', text: '1626.', sub: 'The deal of the millennium?', show: [0.25, 5.0] },
    { fig: 'FIG. 02', text: 'The legend.', show: [5.05, 7.0] },
    { fig: 'FIG. 03', text: 'What happened.', sub: 'Dutch West India Company', show: [7.05, 15.7] },
    { fig: 'FIG. 04', text: 'The math.', sub: '60 guilders → $24', show: [19.55, 24.25] },
    { fig: 'FIG. 05', text: 'Two worldviews.', show: [24.3, 28.9] },
    { fig: 'FIG. 06', text: 'Today.', sub: 'Manhattan land value', show: [28.95, 33.3] },
    { fig: 'FIG. 07', text: 'The twist.', show: [33.35, 36.0] },
    { fig: 'FIG. 08', text: 'Compound it.', sub: '$24 at 7% a year', show: [36.1, 44.6] },
    { fig: 'FIG. 09', text: 'Better deal?', show: [44.7, 47.6] },
  ],
  quotes: [
    { html: '“…they have purchased the Island Manhattes… for the value of <b>60 guilders</b>.”', who: '— PIETER SCHAGEN, LETTER · NOVEMBER 5, 1626', show: [15.75, 19.5] },
  ],
  stamps: [
    { html: 'MYTH', x: 560, y: 1060, rot: -12, show: [6.0, 7.0] },
    { html: 'STEAL?', x: 540, y: 1040, rot: -9, show: [33.6, 36.0] },
  ],
  update: drawChart,
  cues: [
    [0.25, 'card'], [0.4, 'riser'], [0.6, 'whoosh'], [1.0, 'reveal'], [3.55, 'stamp'],
    [5.05, 'card'], [5.9, 'scratch'], [6.0, 'stamp'],
    [7.05, 'card'], [7.0, 'whoosh'], [9.0, 'pen_long'], [9.3, 'tape'], [10.2, 'tape'],
    [11.9, 'whoosh'], [13.3, 'tape'],
    [15.75, 'card'], [15.8, 'drum'],
    [19.55, 'card'], [19.5, 'whoosh_s'], [20.0, 'tape'], [21.2, 'tape'], [21.3, 'hit'],
    [24.3, 'card'], [24.2, 'whoosh'], [25.8, 'tape'], [26.8, 'tape'], [27.7, 'scratch'],
    [28.95, 'card'], [29.0, 'whoosh'], [29.6, 'reveal'], [30.3, 'counter'], [31.6, 'tape'],
    [33.35, 'card'], [33.6, 'stamp'],
    [36.1, 'card'], [36.0, 'whoosh_s'], [37.2, 'pen_long'], [39.6, 'counter'], [41.6, 'hit'],
    [44.7, 'card'], [44.6, 'whoosh_s'], [44.75, 'stamp'], [45.2, 'tape'], [45.6, 'swell'],
  ],
};
