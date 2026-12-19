// Dig straight through the Earth: where do you come out?
// Own calculation (reels/calc/antipode.py, antipode_cities.py). The antipode of (lat, lon) is (-lat, lon + 180).
// Natural Earth 10m land and countries on a 0.05° grid; people from NASA SEDAC GPW v4 (2020).
// - 3.98% of Earth's surface has land at both ends (14.0% of all land; 8.6% without Antarctica).
// - 1,667 million people (20.9%, about 1 in 5) would come out on land. 1,009 million of them are in China:
//   904 million Chinese live opposite Argentina and 99 million opposite Chile (70% of China's people).
// - Philippines, Malaysia, Taiwan, Hong Kong and Singapore: 100% land. Chile 99%, New Zealand 88% (Spain),
//   Indonesia 88% (Colombia 102 M, Venezuela 98 M), Argentina 86% of its area (China, Mongolia).
// - United States 0.5% (Hawaii lands in Botswana, northern Alaska in Antarctica), India 0.1%, UK, Germany, Nigeria 0%.
// - Centre of the contiguous US (39.83°N 98.58°W) comes out at 39.83°S 81.42°E, southern Indian Ocean.
// - London comes out 213 km from land south-east of New Zealand, Lagos and Delhi in the open Pacific.
// - 162 of the 500 biggest cities come out on land. Nearly exact opposites: Xi'an – Santiago (97 km off),
//   Taipei – Asunción (90), Auckland – Málaga (74), Nanjing – Rosario (111), Wuhan – Córdoba (170).
const cl = x => Math.max(0, Math.min(1, x)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), pr = (t, a, b) => cl((t - a) / (b - a));
const anti = ([lon, lat]) => [lon > 0 ? lon - 180 : lon + 180, -lat];
const E = 39.76, US = [-98.58, 39.83], USA = anti(US), COR = [-64.19, -31.42], CORA = anti(COR);
const CN = { BEIJING: [116.41, 39.9], SHANGHAI: [121.47, 31.23], 'HONG KONG': [114.17, 22.32], "XI'AN": [108.95, 34.27], WUHAN: [114.31, 30.59] };
const POPC = ['#ecd79a', '#dca933', '#c8602c', '#7a1d14'];
const people = show => ({ data: 'antipop', show, land: true, log: true, scale: [30000, 9e6], colors: POPC, r: [.2, .66], opacity: .92 });
const ghost = (geo, show, o = {}) => [
  { geo, style: 'goldhatch', show, fade: .35, edge: false },
  ...(o.fill === false ? [] : [{ geo, style: 'blue', noclip: true, opacity: o.opacity || .28, show, fade: .35, edge: false }]),
];
const line = (geo, show) => ({ geo, show, color: '#1d3b57', width: 5, dash: '12 7' });

// the tunnel panel: a cross-section of the Earth with the hole being dug, and where it starts and ends
const P1 = t => .5 * pr(t, .5, 4.5) + .5 * io(pr(t, 4.6, 5.9)), P2 = t => .3 * pr(t, 31.9, 32.6) + .7 * io(pr(t, 32.6, 33.9));
const small = "font:26px 'Special Elite',monospace;letter-spacing:.1em;color:rgba(42,38,32,.55);margin-top:14px", big = "font:600 50px/1.1 'IBM Plex Mono',monospace;letter-spacing:-.02em;color:#2a2620";
const panel = (p, from, exit) => {
  const y = -140 + 280 * p;
  return `<div style="width:930px;box-sizing:border-box;padding:30px 38px;display:flex;gap:40px;align-items:center;background:url(/assets/card_paper.png) center/cover;box-shadow:0 14px 34px rgba(30,24,12,.32),0 1px 2px rgba(30,24,12,.3)">
  <svg width="310" height="310" viewBox="-155 -155 310 310" style="flex:none">
    <circle r="142" fill="#d6cbb0" stroke="#2a2620" stroke-width="4"/><circle r="128" fill="#dca933"/><circle r="128" fill="none" stroke="#a5761b" stroke-width="2"/>
    <circle r="80" fill="#c8602c"/><circle r="34" fill="#7a1d14"/>
    <line x1="0" y1="-142" x2="0" y2="${y}" stroke="#2a2620" stroke-width="16" stroke-linecap="round"/>
    <line x1="0" y1="-142" x2="0" y2="${y}" stroke="#f4f0e6" stroke-width="8" stroke-linecap="round"/>
    <circle cx="0" cy="${y}" r="${p >= 1 ? 13 : 9}" fill="#b23b2b" stroke="#f4f0e6" stroke-width="3"/>
    <path d="M-13,-153 L13,-153 L0,-136 Z" fill="#2a2620"/>
  </svg>
  <div style="white-space:nowrap"><div style="${small};margin-top:0">START</div><div style="${big}">${from}</div>
    <div style="${small}">DEPTH</div><div style="${big}">${Math.round(12742 * p).toLocaleString('en-US')} KM</div>
    <div style="${small}">EXIT</div><div style="${big}">${exit}</div></div></div>`;
};
const red = s => `<span style="color:#b23b2b">${s}</span>`, struck = s => `<span style="color:rgba(42,38,32,.45);text-decoration:line-through;text-decoration-color:#b23b2b;text-decoration-thickness:6px">${s}</span>`;
const TWINS = [["XI'AN", 'SANTIAGO'], ['TAIPEI', 'ASUNCIÓN'], ['AUCKLAND', 'MÁLAGA'], ['NANJING', 'ROSARIO'], ['WUHAN', 'CÓRDOBA']];
const twins = t => `<div style="width:930px;box-sizing:border-box;padding:34px 40px 30px;background:url(/assets/card_paper.png) center/cover;box-shadow:0 14px 34px rgba(30,24,12,.32),0 1px 2px rgba(30,24,12,.3)">
  <div style="${small};margin:0 0 12px">ALMOST EXACTLY OPPOSITE</div>
  ${TWINS.map(([a, b], i) => `<div style="display:grid;grid-template-columns:1fr 90px 1fr;align-items:center;height:64px;opacity:${pr(t, 36.9 + i * .22, 37.1 + i * .22)};font:600 44px 'IBM Plex Mono',monospace;color:#2a2620;letter-spacing:-.02em">
    <span style="text-align:right">${a}</span><span style="text-align:center;color:#b23b2b">↔</span><span>${b}</span></div>`).join('')}</div>`;
const tagAt = (text, at, show, o = {}) => ({ text, at, dx: o.dx ?? 26, dy: o.dy ?? -34, cls: o.cls || 'paper', rot: o.rot ?? -2, show, ...(o.leader ? { leader: true } : {}) });

export default {
  duration: E,
  fps: 60,
  focusY: 900,
  rivers: false,
  camera: [
    [0, US[0], US[1], 800],
    [4.6, US[0], US[1], 900, 'lin'],
    [5.9, USA[0], USA[1], 640, 'io'],
    [8.3, USA[0] + 3, USA[1] + 1, 665, 'lin'],
    [9.6, 105, 5, 385, 'io'],
    [15.9, 126, 8, 392, 'lin'],
    [16.7, 207, -28, 430, 'io'],
    [19.6, 212, -29, 440, 'lin'],
    [20.9, 288.5, -36, 930, 'io'],
    [25.7, 289.5, -35.5, 960, 'lin'],
    [26.5, 356.5, 40, 2250, 'fly'], [27.6, 356.6, 40, 2300, 'lin'],
    [28.5, 296, 3, 1150, 'fly'], [29.6, 296.2, 3, 1170, 'lin'],
    [30.4, 302, -11.5, 1450, 'fly'], [31.5, 302.2, -11.5, 1470, 'lin'],
    [32.3, 360 + COR[0], COR[1], 900, 'fly'], [32.6, 360 + COR[0], COR[1], 905, 'lin'],
    [33.9, 360 + CORA[0], CORA[1], 900, 'io'],
    [36.5, 360 + CORA[0] + 1, CORA[1], 930, 'lin'],
    [37.6, 465, 14, 385, 'io'],
    [E, 474, 14, 385, 'lin'],
  ],
  shakes: [[3.2, 6], [5.9, 8], [18.4, 5], [21.6, 7], [33.9, 8]],
  heat: [
    people([21.3, 25.7]), people([26.3, 27.9]), people([28.3, 29.8]), people([30.2, 31.6]), people([33.8, 36.5]),
  ],
  highlights: [
    ...ghost('anti_usa', [5.3, 8.5], { opacity: .5 }),
    ...ghost('antiworld', [8.9, 19.6], { opacity: .42 }).map((h, i) => i ? h : { ...h, style: 'red', show: [12.0, 19.6] }),
    ...ghost('anti_china', [20.7, 25.7], { fill: false }),
    ...ghost('anti_nz', [26.1, 27.9], { fill: false }),
    ...ghost('anti_indonesia', [28.1, 29.8], { fill: false }),
    ...ghost('anti_philippines', [30.0, 31.6], { fill: false }),
    ...ghost('anti_argentina', [33.6, 36.5], { fill: false }),
    ...ghost('antiworld', [36.9, E], { opacity: .42 }).map((h, i) => i ? h : { ...h, style: 'red' }),
  ],
  outlines: [
    line('anti_usa', [5.3, 8.5]), line('anti_china', [20.7, 25.7]), line('anti_nz', [26.1, 27.9]), line('anti_indonesia', [28.1, 29.8]),
    line('anti_philippines', [30.0, 31.6]), line('anti_argentina', [33.6, 36.5]),
  ],
  marks: [
    { at: US, kind: 'pulse', show: [0.3, 4.9] }, { at: US, kind: 'xred', show: [0.3, 4.9], size: 14 },
    { at: USA, kind: 'pulse', show: [5.7, 8.4] }, { at: USA, kind: 'xred', show: [5.7, 8.4], size: 14 },
    { at: anti([-0.13, 51.51]), kind: 'xred', show: [16.2, 19.5], size: 10 }, { at: anti([3.38, 6.52]), kind: 'xred', show: [16.9, 19.5], size: 10 }, { at: anti([77.21, 28.61]), kind: 'xred', show: [17.6, 19.5], size: 10 },
    ...Object.values(CN).map((c, i) => ({ at: anti(c), kind: 'x', show: [21.8 + i * .2, 25.6], size: 8 })),
    { at: [-70.67, -33.45], kind: 'x', show: [21.8, 25.6], size: 8 },
    { at: anti([174.76, -36.85]), kind: 'x', show: [26.5, 27.8], size: 8 }, { at: anti([174.78, -41.29]), kind: 'x', show: [26.5, 27.8], size: 8 },
    { at: anti([106.85, -6.21]), kind: 'x', show: [28.5, 29.7], size: 8 }, { at: anti([120.98, 14.6]), kind: 'x', show: [30.4, 31.5], size: 8 },
    { at: COR, kind: 'pulse', show: [31.9, 33.0] }, { at: COR, kind: 'xred', show: [31.9, 33.0], size: 14 },
    { at: CORA, kind: 'pulse', show: [33.7, 36.4] }, { at: CORA, kind: 'xred', show: [33.7, 36.4], size: 14 },
  ],
  labels: [
    { text: 'UNITED STATES', at: [-98.5, 44.5], size: 30, cls: 'big', show: [0.3, 4.7] },
    { text: 'AUSTRALIA', at: [122.5, -25.5], size: 28, cls: 'big', show: [6.0, 8.3] },
    { text: 'ANTARCTICA', at: [82, -73], size: 28, cls: 'big', show: [6.0, 8.3] },
    { text: 'A R G E N T I N A', at: [-65.5, -44.5], size: 30, cls: 'big', show: [21.0, 25.5] },
    { text: 'S P A I N', at: [-3.5, 39.3], size: 34, cls: 'big', show: [26.4, 27.8] },
    { text: 'COLOMBIA', at: [-73.5, 2.2], size: 30, cls: 'big', show: [28.4, 29.7] },
    { text: 'VENEZUELA', at: [-66, 7.2], size: 26, cls: 'big', show: [28.4, 29.7] },
    { text: 'B R A Z I L', at: [-52, -9], size: 36, cls: 'big', show: [30.3, 31.5] },
    { text: 'C H I N A', at: [106, 35.5], size: 40, cls: 'big', show: [33.8, 36.4] },
  ],
  tags: [
    { text: t => panel(P1(t), 'UNITED STATES', t < 3.2 ? 'CHINA ?' : t < 5.9 ? struck('CHINA') : red('INDIAN OCEAN')), html: true, screen: [56, 420], at: US, cls: 'bare', rot: 0.001, show: [0, 8.2] },
    { text: 'DIG STRAIGHT DOWN', screen: [90, 1262], at: US, cls: 'dark xl', rot: 1.5, show: [0.15, 3.1] },
    { text: 'NOT CHINA', screen: [90, 1272], at: US, cls: 'red huge', rot: -4, show: [3.2, 4.7] },
    { text: 'INDIAN OCEAN', screen: [90, 1272], at: USA, cls: 'red huge', rot: -4, show: [5.9, 8.2] },
    tagAt('THE USA, FROM THE OTHER SIDE', [78, -30.5], [6.5, 8.2], { dx: -250, dy: -40, rot: 1.5 }),
    { text: 'BLUE = LAND ON THE OTHER SIDE', screen: [90, 1272], at: US, cls: 'paper xl', rot: 1.5, show: [9.5, 11.7] },
    { text: 'RED = LAND ON BOTH SIDES', screen: [90, 1280], at: US, cls: 'red xl', rot: -2, show: [12.3, 15.8] },
    { text: '4 OUT OF 5 PEOPLE HIT WATER', screen: [90, 1150], at: US, cls: 'dark xl', rot: 1.5, show: [14.0, 15.8] },
    tagAt('LONDON', anti([-0.13, 51.51]), [16.2, 19.5]), tagAt('LAGOS', anti([3.38, 6.52]), [16.9, 19.5]), tagAt('DELHI', anti([77.21, 28.61]), [17.6, 19.5]),
    { text: 'OPEN OCEAN', screen: [90, 1272], at: US, cls: 'red huge', rot: -4, show: [18.4, 19.6] },
    ...Object.entries(CN).map(([n, c], i) => tagAt(n, anti(c), [21.8 + i * .2, 25.6], n === "XI'AN" ? { dx: -150, dy: -30 } : n === 'WUHAN' ? { dx: -160, dy: 10 } : {})),
    { text: '900 MILLION', screen: [90, 1272], at: US, cls: 'red huge', rot: -4, show: [21.6, 25.6] },
    tagAt('AUCKLAND', anti([174.76, -36.85]), [26.5, 27.8]), tagAt('WELLINGTON', anti([174.78, -41.29]), [26.5, 27.8]),
    { text: 'NEW ZEALAND ↔ SPAIN', screen: [90, 1272], at: US, cls: 'dark xl', rot: 1.5, show: [26.2, 27.8] },
    tagAt('JAKARTA', anti([106.85, -6.21]), [28.5, 29.7]),
    { text: 'INDONESIA ↔ COLOMBIA', screen: [90, 1272], at: US, cls: 'dark xl', rot: 1.5, show: [28.2, 29.7] },
    tagAt('MANILA', anti([120.98, 14.6]), [30.4, 31.5]),
    { text: 'PHILIPPINES ↔ BRAZIL', screen: [90, 1272], at: US, cls: 'dark xl', rot: 1.5, show: [30.1, 31.5] },
    { text: t => panel(P2(t), 'ARGENTINA', t < 33.9 ? '. . .' : red('CHINA')), html: true, screen: [56, 420], at: US, cls: 'bare', rot: 0.001, show: [31.7, 36.4] },
    { text: 'HELLO, CHINA', screen: [90, 1272], at: US, cls: 'red huge', rot: -4, show: [33.9, 36.4] },
    { text: 'START IN ARGENTINA', screen: [90, 1150], at: US, cls: 'dark xl', rot: 1.5, show: [34.4, 36.4] },
    { text: twins, html: true, screen: [56, 470], at: US, cls: 'bare', rot: 0.001, show: [36.7, E] },
    { text: 'WHERE WOULD YOU COME OUT?', screen: [90, 1290], at: US, cls: 'red xl', rot: -3, show: [36.6, E] },
  ],
  charts: [],
  cards: [
    { fig: 'FIG. 02', text: 'Flip the planet.', sub: 'Every place, moved to its opposite side', show: [8.4, 11.65] },
    { fig: 'FIG. 03', text: '4%.', sub: 'Of the Earth has land on both sides', show: [11.75, 15.85] },
    { fig: 'FIG. 04', text: 'Open ocean.', sub: 'Where three cities come out', show: [16.0, 19.6] },
    { fig: 'FIG. 05', text: 'China.', sub: 'Flipped onto South America', show: [19.75, 25.7] },
    { fig: 'FIG. 06', text: 'More pairs.', sub: 'Dotted line: the country on the other side', show: [25.85, 31.55] },
  ],
  stamps: [],
  cues: [
    [0.2, 'card'], [0.4, 'riser'], [0.5, 'counter'], [2.4, 'counter'], [3.2, 'stamp'], [4.6, 'whoosh'], [5.9, 'hit'], [6.5, 'tape'],
    [8.4, 'card'], [8.9, 'whoosh'], [9.5, 'tape'],
    [11.75, 'card'], [12.0, 'pen'], [12.3, 'tape'], [14.0, 'tape'],
    [16.0, 'card'], [16.05, 'whoosh_s'], [16.2, 'click'], [16.9, 'click'], [17.6, 'click'], [18.4, 'hit'],
    [19.75, 'card'], [19.8, 'whoosh'], [20.7, 'pen'], [21.6, 'stamp'], [21.8, 'click'], [22.0, 'click'], [22.2, 'click'], [22.4, 'click'], [22.6, 'click'],
    [25.85, 'card'], [25.9, 'whoosh_s'], [26.2, 'tape'], [27.7, 'whoosh_s'], [28.2, 'tape'], [29.7, 'whoosh_s'], [30.1, 'tape'],
    [31.7, 'card'], [31.75, 'whoosh_s'], [32.0, 'counter'], [32.6, 'whoosh'], [33.9, 'hit'], [33.95, 'stamp'], [34.4, 'tape'],
    [36.6, 'whoosh'], [36.7, 'card'], [36.9, 'click'], [37.12, 'click'], [37.34, 'click'], [37.56, 'click'], [37.78, 'click'], [38.0, 'swell'],
  ],
};
