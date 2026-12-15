// Space is closer (and smaller) than you think. Times in seconds of voice.wav (timing.json).
// Kármán line 100 km; ISS ~400 km; London–Paris 344 km. Moon diameter 3,474 km, surface 37.9M km²;
// Australia ~4,000 km wide (Steep Point–Cape Byron); Asia 44.6M km²; Pluto (r = 1,188 km) 17.7M km²; Russia 17.1M km².
// Discs on the map are drawn at true size: a spherical cap with the same area (or diameter) on Earth.
const LON = [-0.12, 51.51], PAR = [2.35, 48.86], AUS = [134, -25.5], ASIA = [92, 44], RUS = [96, 61];
const STEEP = [113.15, -26.15], BYRON = [153.64, -28.64];
const cap = (c, areaMkm2) => d3.geoCircle().center(c).radius(Math.acos(1 - areaMkm2 * 1e6 / (2 * Math.PI * 6371 * 6371)) * 180 / Math.PI).precision(1.5)();
const MOON_DISC = d3.geoCircle().center([134, -26.5]).radius(1737.4 / 6371 * 180 / Math.PI).precision(1)();
const MOON_SURF = cap(ASIA, 37.93), PLUTO_SURF = cap([97, 59], 17.74);

// altitude gauge (screen space), built on first frame
const io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const cl = x => Math.max(0, Math.min(1, x));
const alt = t => (t < 10.9 ? 100 * io(cl((t - 0.6) / 3.9)) : 100 + 300 * io(cl((t - 10.9) / 4.3)));
const G = { x: 600, y: 470, w: 330, h: 830, top: 120, bot: 760 };
const yOf = a => G.bot - Math.sqrt(a / 420) * (G.bot - G.top);
let gauge = null;
function buildGauge(div) {
  const n = div('ichart gauge', `<div class="ttl">Straight up</div><div class="clock"></div>
    <svg width="${G.w}" height="${G.h}" viewBox="0 0 ${G.w} ${G.h}" style="position:absolute;left:0;top:0">
      <line x1="80" y1="${G.top}" x2="80" y2="${G.bot}" stroke="#2a2620" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round"/>
      <rect class="fill" x="72" width="16" fill="#d9a531"/>
      ${[[11, 'JETS · 11 KM', '#2a2620'], [100, 'SPACE · 100 KM', '#b23b2b'], [400, 'ISS · 400 KM', '#2f5a80']].map(([a, l, c], i) => `
        <g class="mk" data-i="${i}"><line x1="40" x2="${G.w - 30}" y1="${yOf(a)}" y2="${yOf(a)}" stroke="${c}" stroke-width="${a === 100 ? 5 : 3}" stroke-dasharray="${a === 100 ? '14 8' : '6 6'}"/>
        <text x="100" y="${yOf(a) - 14}" font-family="IBM Plex Mono" font-weight="600" font-size="25" fill="${c}">${l}</text></g>`).join('')}
      <g class="car"><rect x="-26" y="-16" width="52" height="22" rx="6" fill="#b23b2b"/><rect x="-14" y="-30" width="28" height="16" rx="5" fill="#b23b2b"/>
        <circle cx="-15" cy="8" r="7" fill="#2a2620"/><circle cx="15" cy="8" r="7" fill="#2a2620"/></g>
    </svg>`);
  n.style.left = G.x + 'px'; n.style.top = G.y + 'px'; n.style.width = (G.w - 80) + 'px'; n.style.height = (G.h - 74) + 'px';
  return { n, car: n.querySelector('.car'), fill: n.querySelector('.fill'), clock: n.querySelector('.clock'), mks: [...n.querySelectorAll('.mk')] };
}

export default {
  duration: 30.05,
  fps: 60,
  focusY: 900,
  rivers: false,
  detail: { from: 5000, land: 'land10' },
  camera: [
    [0, 3.6, 50.0, 6200],
    [15.9, 3.6, 50.0, 7200, 'lin'],
    [17.3, 134, -26, 960, 'fly'],
    [19.2, 134, -26, 1000, 'lin'],
    [20.4, 92, 42, 330, 'fly'],
    [22.3, 92, 42, 345, 'lin'],
    [23.4, 96, 60, 420, 'fly'],
    [27.3, 96, 60, 440, 'lin'],
    [28.3, 70, 30, 300, 'fly'],
    [30.05, 70, 30, 290, 'lin'],
  ],
  shakes: [[4.5, 5], [15.2, 6], [17.9, 6], [20.6, 6], [24.4, 6]],
  highlights: [
    { geo: { country: '036' }, style: 'gold', show: [16.8, 19.6], edgeWidth: 2.4 },
    { geo: MOON_DISC, style: 'moon', noclip: true, opacity: .88, show: [17.7, 19.6], reveal: { from: [134, -26.5], dur: .6 }, edgeWidth: 3 },
    { geo: 'asia', style: 'gold', show: [19.6, 22.6], edgeWidth: 1.6 },
    { geo: MOON_SURF, style: 'moon', noclip: true, opacity: .85, show: [20.3, 22.6], reveal: { from: ASIA, dur: .7 }, edgeWidth: 3 },
    { geo: { country: '643' }, style: 'gold', show: [22.7, 27.5], edgeWidth: 1.8 },
    { geo: PLUTO_SURF, style: 'moon', noclip: true, opacity: .82, show: [24.3, 27.5], reveal: { from: [97, 59], dur: .7 }, edgeWidth: 3 },
  ],
  routes: [
    { from: LON, to: PAR, show: [8.1, 15.9], draw: [8.1, 9.3], width: 6, color: '#b23b2b' },
  ],
  outlines: [
    { geo: { type: 'LineString', coordinates: [STEEP, BYRON] }, show: [16.9, 19.6], trace: [17.0, 17.8], width: 6, color: '#2a2620', dash: '14 8' },
  ],
  marks: [
    { at: LON, kind: 'x', show: [8.0, 15.9], size: 14 }, { at: PAR, kind: 'x', show: [9.2, 15.9], size: 14 },
  ],
  labels: [
    { text: 'LONDON', at: [-0.12, 51.85], size: 34, cls: 'big', show: [8.0, 15.9] },
    { text: 'PARIS', at: [2.35, 48.55], size: 34, cls: 'big', show: [9.2, 15.9] },
    { text: 'AUSTRALIA', at: [134, -20.5], size: 40, cls: 'big', show: [17.0, 19.4] },
    { text: 'ASIA', at: [100, 58], size: 48, cls: 'big', show: [19.8, 22.4] },
    { text: 'RUSSIA', at: [130, 66], size: 44, cls: 'big', show: [22.9, 27.4] },
  ],
  tags: [
    { text: '344 KM', at: [1.1, 50.2], dx: -230, dy: 20, cls: 'paper huge', rot: -4, show: [9.3, 10.6] },
    { text: 'SPACE: ONLY 100 KM ↑', at: [1.1, 50.2], dx: -300, dy: 150, cls: 'red', rot: 2, show: [9.7, 10.6] },
    { text: '≈ 4,000 KM WIDE', at: AUS, dx: -250, dy: -200, cls: 'paper xl', rot: -3, show: [17.4, 19.4] },
    { text: 'MOON · 3,474 KM', at: AUS, dx: -200, dy: 240, cls: 'dark xl', rot: 2, show: [18.0, 19.4] },
    { text: 'ALL OF THE MOON', at: ASIA, dx: -230, dy: -40, cls: 'dark xl', rot: -3, show: [20.6, 22.4] },
    { text: 'ALL OF PLUTO', at: [97, 59], dx: -200, dy: -40, cls: 'dark xl', rot: -3, show: [24.6, 27.4] },
    { text: '1 HOUR TO SPACE', screen: [80, 820], at: ASIA, cls: 'xl', rot: -3, show: [28.0, 30.05] },
    { text: 'MOON < AUSTRALIA', screen: [80, 930], at: ASIA, cls: 'paper xl', rot: 2, show: [28.3, 30.05] },
    { text: 'PLUTO ≈ RUSSIA', screen: [80, 1040], at: ASIA, cls: 'red xl', rot: -2, show: [28.6, 30.05] },
  ],
  charts: [
    { type: 'bars', show: [20.0, 22.5], x: 60, y: 1030, w: 880, rowH: 80, barW: 470, title: 'Surface, million km²', fmt: v => v.toFixed(1) + 'M', max: 46,
      items: [{ label: 'ASIA', value: 44.6, t: 20.1 }, { label: 'MOON', value: 37.9, cls: 'ink', t: 20.4 }] },
    { type: 'bars', show: [23.0, 27.5], x: 60, y: 1030, w: 880, rowH: 80, barW: 470, title: 'Surface, million km²', fmt: v => v.toFixed(1) + 'M', max: 19,
      items: [{ label: 'PLUTO', value: 17.7, cls: 'ink', t: 24.4 }, { label: 'RUSSIA', value: 17.1, t: 23.2 }] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'Drive up?', sub: 'At 100 km/h', show: [0.25, 5.0] },
    { fig: 'FIG. 02', text: '100 km.', sub: 'The edge of space', show: [5.05, 8.0] },
    { fig: 'FIG. 03', text: 'Closer.', sub: 'London → Paris: 344 km', show: [8.05, 10.55] },
    { fig: 'FIG. 04', text: 'The ISS.', sub: '≈ 400 km up', show: [10.6, 16.3] },
    { fig: 'FIG. 05', text: 'The Moon.', sub: '3,474 km across', show: [16.35, 19.45] },
    { fig: 'FIG. 06', text: '< Asia.', sub: 'Its whole surface', show: [19.5, 22.45] },
    { fig: 'FIG. 07', text: 'Pluto.', sub: '≈ Russia, flattened', show: [22.5, 27.5] },
    { fig: 'FIG. 08', text: 'Which one?', show: [27.55, 30.05] },
  ],
  update(t, { div, vis, E, prog }) {
    if (!gauge) gauge = buildGauge(div);
    const v = vis(t, [0.3, 16.2], .4, .4); gauge.n.style.opacity = v; gauge.n.style.display = v ? '' : 'none'; if (!v) return;
    const kin = E.out(prog(t, .3, .8)); gauge.n.style.transform = `translateX(${(1 - kin) * 120}px) rotate(.6deg)`;
    const a = alt(t), y = yOf(Math.max(a, .01));
    gauge.car.setAttribute('transform', `translate(80,${y}) rotate(${-90 + 90 * cl(1 - a / 2)})`);
    gauge.fill.setAttribute('y', y); gauge.fill.setAttribute('height', G.bot - y);
    const mins = Math.round(a / 100 * 60);
    gauge.clock.innerHTML = `${Math.floor(mins / 60)}<small>h</small> ${String(mins % 60).padStart(2, '0')}<small>m</small>`;
    gauge.mks.forEach((m, i) => { const at = [0.9, 4.1, 14.4][i]; m.style.opacity = E.out(prog(t, at, at + .4)); });
  },
  cues: [
    [0.25, 'card'], [0.3, 'riser'], [0.6, 'counter'], [4.4, 'hit'],
    [5.05, 'card'], [5.2, 'tape'],
    [8.05, 'card'], [8.1, 'pen'], [9.3, 'stamp'], [9.7, 'tape'],
    [10.6, 'card'], [10.9, 'counter'], [14.4, 'tape'], [15.2, 'hit'],
    [16.35, 'card'], [16.5, 'whoosh'], [17.0, 'pen'], [17.7, 'reveal'], [18.0, 'tape'],
    [19.5, 'card'], [19.6, 'whoosh'], [20.3, 'reveal'], [20.6, 'tape'],
    [22.5, 'card'], [22.7, 'whoosh'], [24.3, 'reveal'], [24.6, 'tape'],
    [27.55, 'card'], [27.8, 'whoosh'], [28.0, 'tape'], [28.3, 'tape'], [28.6, 'tape'], [28.4, 'swell'],
  ],
};
