// The Phoenix Lights, March 13, 1997. Every NUFORC report from Arizona and Nevada that evening (54 reports,
// public NUFORC export), placed at its town and revealed by the time the witness gave. Duplicate towns are spread
// in a small sunflower pattern. NUFORC that day: 69 reports nationwide; the rest of March 1997 averaged 3.3 a day.
// Reported times along the V's path: Kingman 20:00, Prescott 20:12-20:15, Black Canyon City 20:15, Phoenix 20:00-20:45,
// "south along I-10 toward Casa Grande" ~20:30. The ~22:00 lights: flares from A-10s (Maryland Air National Guard,
// Barry M. Goldwater Range), per the US Air Force. Gov. Fife Symington mocked the sightings at a June 1997 press
// conference with an aide in an alien costume; in 2007 he said he had seen the craft himself.
const cl = x => Math.max(0, Math.min(1, x)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const KGM = [-114.05, 35.19], PRE = [-112.47, 34.54], PHX = [-112.07, 33.45], CSG = [-111.76, 32.88], TUC = [-110.93, 32.22], LV = [-115.14, 36.17];
const WP = [[1185, [-114.9, 35.75]], [1200, KGM], [1215, PRE], [1230, PHX], [1245, CSG]];
const clock = t => t < 14.6 ? 1185 : t < 21.3 ? 1185 + 60 * (t - 14.6) / 6.7 : t < 27.6 ? 1245 : 1245 + 75 * io(cl((t - 27.6) / 1.0));
const along = m => { m = Math.max(WP[0][0], Math.min(WP[WP.length - 1][0], m));
  for (let i = 0; i < WP.length - 1; i++) if (m <= WP[i + 1][0]) return d3.geoInterpolate(WP[i][1], WP[i + 1][1])((m - WP[i][0]) / (WP[i + 1][0] - WP[i][0]));
  return WP[WP.length - 1][1]; };
const hm = m => { const h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${h > 12 ? h - 12 : h}:${String(mm).padStart(2, '0')} PM`; };
const glow = (cx, cy, r, id) => `<circle cx="${cx}" cy="${cy}" r="${r * 2.6}" fill="url(#${id})"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff6d8"/>`;
const VEE = (w, rot, id = 'g' + (++UID)) => `<svg width="${w}" height="${w}" viewBox="-60 -60 120 120" style="transform:translate(-50%,0) rotate(${rot}deg)"><defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".95"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs>
  <path d="M-46,-30L0,30L46,-30" fill="rgba(30,26,20,.16)" stroke="none"/>${glow(0, 30, 5, id)}${glow(-23, 0, 5, id)}${glow(23, 0, 5, id)}${glow(-46, -30, 5, id)}${glow(46, -30, 5, id)}</svg>`;
const rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(42);
let UID = 0;
const NIGHT = (() => { let st = ''; for (let i = 0; i < 90; i++) st += `<circle cx="${(rnd() * 1080).toFixed(0)}" cy="${(rnd() * 900).toFixed(0)}" r="${(rnd() * 1.8 + .6).toFixed(1)}" fill="#fff" opacity="${(rnd() * .6 + .3).toFixed(2)}"/>`;
  let ci = ''; for (let i = 0; i < 520; i++) { const y = 1470 + Math.pow(rnd(), 1.6) * 450; ci += `<circle cx="${(rnd() * 1080).toFixed(0)}" cy="${y.toFixed(0)}" r="${(rnd() * 2 + .8).toFixed(1)}" fill="${rnd() < .7 ? '#ffc46b' : '#fff1d0'}" opacity="${(rnd() * .5 + .45).toFixed(2)}"/>`; }
  return `<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="display:block"><defs><linearGradient id="skyID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a14"/><stop offset=".62" stop-color="#141a2c"/><stop offset=".78" stop-color="#3a2a2c"/><stop offset="1" stop-color="#1a1414"/></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#skyID)"/>${st}<path d="M0,1480 L120,1440 L210,1462 L330,1380 L420,1350 L470,1392 L560,1420 L700,1405 L820,1455 L960,1430 L1080,1470 L1080,1500 L0,1500Z" fill="#0b0b10"/>${ci}</svg>`; })(), night = () => NIGHT.replace(/skyID/g, 'sky' + (++UID));
const hookPos = t => d3.geoInterpolate([-112.2, 33.85], [-111.95, 33.2])(cl(t / 9));
const FLARES = d3.range(7).map(i => [-112.85 + i * .09, 33.02 + Math.sin(i * 1.7) * .02]);
const FL = `<svg width="420" height="110" viewBox="0 0 420 110"><defs><radialGradient id="flareglow"><stop offset="0" stop-color="#ffb347" stop-opacity=".95"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient></defs>${FLARES.map((_, i) => `<circle cx="${30 + i * 60}" cy="${55 + Math.sin(i * 1.7) * 8}" r="34" fill="url(#flareglow)"/><circle cx="${30 + i * 60}" cy="${55 + Math.sin(i * 1.7) * 8}" r="9" fill="#fff1c9"/>`).join('')}</svg>`;

export default {
  duration: 42.931,
  fps: 60,
  focusY: 1060,
  rivers: false,
  camera: [
    [0, -112.07, 33.55, 26000],
    [2.0, -112.07, 33.55, 21000, 'io'],
    [8.7, -112.05, 33.5, 19000, 'lin'],
    [10.2, -112.4, 34.0, 8200, 'fly'],
    [14.1, -112.4, 34.0, 8400, 'lin'],
    [21.4, -112.5, 34.05, 8000, 'io'],
    [26.6, -112.5, 34.05, 8100, 'lin'],
    [28.2, -112.3, 33.3, 11000, 'io'],
    [32.4, -112.3, 33.3, 11400, 'lin'],
    [33.8, -112.2, 33.8, 10500, 'io'],
    [39.8, -112.2, 33.8, 11000, 'lin'],
    [41.0, -112.4, 34.0, 8600, 'io'],
    [42.93, -112.4, 34.0, 8800, 'lin'],
  ],
  shakes: [[0.9, 5], [11.0, 5], [21.5, 4], [28.6, 6], [36.6, 5]],
  heat: [
    { data: 'rep', show: [14.3, 42.93], year: t => clock(t), popYears: 4, sizeBy: false, scale: [0, 1], colors: ['#b23b2b', '#b23b2b'], buckets: 2, r: [1.15, 1.15], opacity: .95 },
  ],
  highlights: [
    { geo: { state: 'Arizona' }, style: 'goldhatch', show: [9.6, 42.93], fade: .6, edgeWidth: 3 },
  ],
  outlines: [],
  routes: [
    { points: WP.map(w => w[1]), k: t => cl((clock(Math.min(t, 21.3)) - 1185) / 60), show: [14.6, 26.8], width: 5, color: '#2a2620', dash: '12 9', headR: 0 },
  ],
  marks: [
    { at: KGM, kind: 'x', show: [9.8, 42.93], size: 9 }, { at: PRE, kind: 'x', show: [9.9, 42.93], size: 9 }, { at: PHX, kind: 'x', show: [10.0, 42.93], size: 9 },
    { at: TUC, kind: 'x', show: [10.1, 42.93], size: 9 }, { at: LV, kind: 'x', show: [10.2, 42.93], size: 9 },
  ],
  labels: [
    { text: 'PHOENIX', at: [-112.07, 33.62], size: 30, cls: 'big', show: [0.2, 42.93] },
    { text: 'KINGMAN', at: [-114.05, 35.33], size: 24, cls: 'big', show: [9.8, 42.93] },
    { text: 'PRESCOTT', at: [-112.47, 34.68], size: 24, cls: 'big', show: [9.9, 42.93] },
    { text: 'TUCSON', at: [-110.93, 32.36], size: 24, cls: 'big', show: [10.1, 42.93] },
    { text: 'LAS VEGAS', at: [-115.14, 36.31], size: 22, cls: 'big', show: [10.2, 42.93] },
    { text: 'A R I Z O N A', at: [-111.4, 34.4], size: 34, cls: 'big', show: [10.0, 42.93] },
  ],
  tags: [
    { text: night(), screen: [0, 960], at: PHX, cls: 'bare', rot: 0.001, show: [-1, 9.2] },
    { text: VEE(380, 18), at: hookPos, cls: 'bare', rot: 0.001, dy: -190, show: [-1, 9.2] },
    { text: 'OVER PHOENIX · 8:30 PM', screen: [90, 1135], at: PHX, cls: 'dark', rot: -1, show: [1.6, 4.4] },
    { text: 'MARCH 13, 1997', screen: [90, 1250], at: PHX, cls: 'red huge', rot: -4, show: [0.9, 4.4] },
    { text: '"5 LIGHTS IN THE SHAPE OF AN ARROW"', screen: [90, 1180], at: PHX, cls: 'paper', rot: -2, show: [5.2, 8.9] },
    { text: '"CLOSE TO A MILE LONG"', screen: [90, 1262], at: PHX, cls: 'paper', rot: 1.5, show: [6.4, 8.9] },
    { text: 'WITNESS REPORTS · NUFORC', screen: [90, 1100], at: PHX, cls: 'dark', rot: -1, show: [5.6, 8.9] },
    { text: VEE(160, 28), at: t => along(clock(t)), cls: 'bare', rot: 0.001, dy: -80, show: [14.6, 26.8] },
    { text: 'EVERY DOT = ONE REPORT', screen: [560, 1290], at: PHX, cls: 'paper', rot: 2, show: [15.2, 21.2] },
    { text: '8:00', at: KGM, dx: 20, dy: 40, cls: 'dark xl', rot: -3, show: [21.6, 26.8] },
    { text: '8:15', at: PRE, dx: -150, dy: 40, cls: 'dark xl', rot: -3, show: [23.0, 26.8] },
    { text: '8:30', at: PHX, dx: 30, dy: 50, cls: 'dark xl', rot: -3, show: [24.6, 26.8] },
    { text: night(), screen: [0, 960], at: PHX, cls: 'bare', rot: 0.001, show: [27.4, 32.4] },
    { text: FL.replace('width="420" height="110"', 'width="860" height="225"'), screen: [110, 1020], at: PHX, cls: 'bare', rot: 0.001, show: [28.3, 32.4] },
    { text: t => hm(clock(t)), screen: [90, 1250], at: PHX, cls: 'red huge', rot: -3, show: [14.4, 32.2] },
    { text: 'OFFICIAL: FLARES FROM A-10 JETS', screen: [90, 1140], at: PHX, cls: 'paper xl', rot: -2, show: [29.6, 32.3] },
    { text: 'GOV. FIFE SYMINGTON', screen: [90, 1160], at: PHX, cls: 'dark xl', rot: -2, show: [32.7, 36.4] },
    { text: 'JUNE 1997: AIDE IN AN ALIEN COSTUME', screen: [90, 1262], at: PHX, cls: 'paper', rot: 1.5, show: [33.6, 36.3] },
    { text: night(), screen: [0, 960], at: PHX, cls: 'bare', rot: 0.001, show: [36.2, 40.2] },
    { text: VEE(380, 18), at: t => d3.geoInterpolate([-112.2, 33.75], [-111.95, 33.3])(cl((t - 36.2) / 6)), cls: 'bare', rot: 0.001, dy: -190, show: [36.2, 40.2] },
    { text: '2007: "I SAW IT TOO"', screen: [90, 1262], at: PHX, cls: 'red xl', rot: -3, show: [36.6, 39.8] },
    { text: 'GOV. FIFE SYMINGTON ', screen: [90, 1160], at: PHX, cls: 'dark xl', rot: -2, show: [36.6, 39.8] },
    { text: 'WHAT WAS IT?', screen: [90, 1250], at: PHX, cls: 'red huge', rot: -4, show: [40.5, 42.93] },
  ],
  charts: [
    { type: 'bars', show: [9.2, 14.0], x: 60, y: 236, w: 880, rowH: 84, barW: 450, title: 'UFO reports per day', max: 69, fmt: v => String(Math.round(v)), grow: .7,
      note: 'NUFORC · MARCH 1997',
      items: [{ label: 'MARCH 13', value: 69, cls: 'red', t: 11.6 }, { label: 'NORMAL DAY', value: 3.3, cls: 'ink', t: 12.6 }] },
  ],
  cards: [
    { fig: 'FIG. 01', text: 'The Phoenix Lights.', show: [0.25, 9.0] },
    { fig: 'FIG. 02', text: 'Sixty-nine.', sub: 'Reports in one day', show: [9.05, 14.05] },
    { fig: 'FIG. 03', text: 'Watch it fly.', sub: 'Every report, by time', show: [14.1, 26.9] },
    { fig: 'FIG. 04', text: '10 PM.', sub: 'The second lights', show: [26.95, 32.5] },
    { fig: 'FIG. 05', text: 'The governor.', show: [32.55, 40.2] },
    { fig: 'FIG. 06', text: 'Your theory?', show: [40.25, 42.93] },
  ],
  stamps: [],
  cues: [
    [0.25, 'card'], [0.3, 'riser'], [0.9, 'stamp'], [5.2, 'tape'], [6.4, 'tape'],
    [9.05, 'card'], [9.2, 'whoosh'], [11.6, 'click'], [12.6, 'click'],
    [14.1, 'card'], [14.4, 'counter'], [14.6, 'pen_long'],
    [21.6, 'tape'], [23.0, 'tape'], [24.6, 'tape'],
    [26.95, 'card'], [27.6, 'whoosh'], [28.6, 'hit'], [29.6, 'tape'],
    [32.55, 'card'], [32.7, 'tape'], [33.6, 'tape'], [36.6, 'stamp'],
    [40.25, 'card'], [40.5, 'stamp'], [41.0, 'swell'],
  ],
};
