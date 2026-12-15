// Template for the "<Country>, measured" series: five computed numbers about one country.
// A story's scene.js loads its config.json and timing.json and calls build(cfg, timing); every beat is anchored
// to the start of its voice line, so a new episode needs only a config (numbers from calc/country.py) and a script.
// Voice lines: 0 hook, 1 true size, 2 most remote point, 3 people near the capital, 4 mean distance, 5 antipode, 6 CTA.
const COLORS = ['#e2b23a', '#c9772b', '#b23b2b', '#5a2a22', '#2a2620'];
const RAYS = [[-0.13, 51.51], [37.62, 55.75], [31.24, 30.04], [3.38, 6.52], [106.85, -6.2], [151.21, -33.87], [139.69, 35.68], [116.4, 39.9], [-74.01, 40.71], [-46.63, -23.55], [77.21, 28.61]];
const km = v => (Math.round(v / 10) * 10).toLocaleString('en-US');
const r2 = x => +x.toFixed(2);

export function build(c, timing) {
  const L = timing.lines.map(l => l.start), E = timing.lines.map(l => l.end), D = timing.duration;
  const [s0, s1, s2, s3, s4, s5, s6] = L, G = c.geo, CAP = c.capital.at, REM = c.remote.at, ANTI = c.anti.at, O = c.overlay;
  const end = i => L[i + 1] - .12;                       // a beat's visuals leave just before the next line starts
  const tag = (o, a, b) => ({ rot: -3, ...o, show: [r2(a), r2(b)] });
  return {
    duration: D, fps: 60, focusY: 900, rivers: false, clipMax: 150,
    camera: [
      [0, c.center[0], c.center[1], c.sc * .43],
      [1.7, c.center[0], c.center[1], c.sc * .98, 'io'],
      [s1 + .7, c.center[0], c.center[1], c.sc, 'lin'],
      [s1 + 2.7, ...O.cam, 'fly'],
      [end(1), O.cam[0], O.cam[1], O.cam[2] * 1.04, 'lin'],
      [s2 + 1.1, ...c.remote.cam, 'fly'],
      [end(2), c.remote.cam[0], c.remote.cam[1], c.remote.cam[2] * 1.04, 'lin'],
      [s3 + 1.1, ...c.people.cam, 'fly'],
      [end(3), c.people.cam[0], c.people.cam[1], c.people.cam[2] * 1.03, 'lin'],
      [s4 + 1.0, CAP[0], CAP[1] * .8, 310, 'fly'],
      [end(4), CAP[0] - 7, CAP[1] * .8, 316, 'lin'],
      [s5 + 1.1, ...c.anti.via, 300, 'fly'],
      [s5 + 2.4, ...c.anti.cam, 'fly'],
      [end(5), c.anti.cam[0] - 1.2, c.anti.cam[1], c.anti.cam[2] * 1.07, 'lin'],
      [s6 + 1.0, c.center[0], c.center[1], c.sc * .47, 'fly'],
      [D, c.center[0], c.center[1], c.sc * .5, 'lin'],
    ].map(k => [r2(k[0]), ...k.slice(1)]),
    shakes: [[1.8, 7], [s1 + 2.8, 5], [s2 + 2.8, 6], [s5 + 2.5, 8]].map(([t, a]) => [r2(t), a]),
    heat: [
      { data: 'avg', show: [s4 + .5, end(4) + .9], scale: [5180, 14835], colors: COLORS, r: [.2, .47], invert: true, sweep: { from: CAP, t: [s4 + .5, s4 + 1.9], max: Math.PI }, opacity: .7 },
      { data: 'avg', show: [s5 + 1.7, end(5)], scale: [5180, 14835], colors: COLORS, r: [.2, .47], invert: true, opacity: .5 },
    ],
    highlights: [
      { geo: G, style: 'gold', show: [0.3, s1 + .85], reveal: { from: c.center, dur: 1.0 }, edgeWidth: 2.6 },
      { geo: G, style: 'goldhatch', show: [s1 + .6, end(1)], edgeWidth: 2 },
      { geo: G, style: 'gold', noclip: true, opacity: c.overlay.opacity || .8, fly: { to: O.to, t: [s1 + .7, s1 + 2.7] }, show: [s1 + .55, end(1)], edgeWidth: 3 },
      { geo: G, style: 'goldhatch', show: [s2 + .1, end(3)], edgeWidth: 2.6 },
      { geo: G, style: 'gold', show: [s6 + .4, D], edgeWidth: 2.6 },
    ],
    outlines: [
      { circle: { center: REM, km: c.remote.km, grow: [s2 + 1.9, s2 + 3.1] }, show: [s2 + 1.9, end(2)], color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(178,59,43,.10)' },
      { circle: { center: CAP, km: 2000, grow: [s3 + 1.2, s3 + 2.6] }, show: [s3 + 1.2, end(3)], color: '#b23b2b', width: 7, dash: '18 9', fill: 'rgba(220,169,51,.18)' },
    ],
    routes: RAYS.filter(p => Math.hypot(p[0] - CAP[0], p[1] - CAP[1]) > 5).slice(0, 10).map((to, i) => ({ from: CAP, to, show: [s4 + 1.2, end(4)], draw: [s4 + 1.2 + i * .07, s4 + 2.5 + i * .07], width: 3.4, color: '#2a2620', headR: 6 })),
    marks: [
      { at: REM, kind: 'pulse', show: [s2 + 1.4, end(2)] }, { at: REM, kind: 'xred', show: [s2 + 1.5, end(2)], size: 14 },
      { at: CAP, kind: 'xred', show: [s3 + 1.0, end(4)], size: 13 }, { at: CAP, kind: 'pulse', show: [s4 + .8, end(4)] },
      { at: ANTI, kind: 'pulse', show: [s5 + 2.3, end(5)] }, { at: ANTI, kind: 'xred', show: [s5 + 2.4, end(5)], size: 15 },
      ...(c.anti.marks || []).map(m => ({ at: m, kind: 'x', show: [s5 + 3.1, end(5)], size: 10 })),
    ],
    labels: [
      { text: c.label.text, at: c.label.at, size: c.label.size || 56, cls: 'big', show: [0.9, s1 + .5] },
      ...(c.anti.labels || []).map(l => ({ size: 40, cls: 'sea', ...l, show: [s5 + 2.6, end(5)] })),
    ],
    tags: [
      tag({ text: '5 NUMBERS', at: c.center, dx: -210, dy: 250, cls: 'red huge', rot: -5 }, 2.0, s1 - .25),
      tag({ text: 'NOBODY CALCULATED', at: c.center, dx: -190, dy: 370, cls: 'dark xl', rot: 2 }, 2.6, s1 - .25),
      tag({ cls: 'dark xl', at: O.to, ...O.tag }, s1 + 2.8, end(1)),
      ...O.labels.map((l, i) => tag({ cls: 'paper xl', leader: true, rot: i % 2 ? 2 : -2, ...l }, s1 + 3.2 + i * .75, end(1))),
      tag({ text: km(c.remote.km).replace(/0$/, String(c.remote.km % 10)) + ' KM', at: REM, dx: -160, dy: -110, cls: 'red huge', rot: -5, ...c.remote.kmTag }, s2 + 2.8, end(2)),
      tag({ text: 'FROM ANY BORDER OR COAST', at: REM, dx: -250, dy: 330, cls: 'dark xl', rot: 2 }, s2 + 3.9, end(2)),
      tag({ text: c.remote.where, at: REM, dx: 30, dy: 80, cls: 'paper', rot: -2, leader: true }, s2 + 1.8, end(2)),
      tag({ text: c.capital.name, at: CAP, dx: 30, dy: -44, cls: 'dark' }, s3 + 1.1, end(3)),
      tag({ text: c.people.tag, at: CAP, dx: -330, dy: 170, cls: 'red xl', rot: -4, ...c.people.tagPos }, s3 + 3.2, end(3)),
      tag({ text: c.people.ratio, screen: [100, 1262], at: CAP, cls: 'xl', rot: 2 }, Math.max(s3 + 4.4, E[3] - 2.3), end(3)),
      tag({ text: c.capital.name, at: CAP, dx: 30, dy: -44, cls: 'dark' }, s4 + 1.0, end(4)),
      tag({ text: c.avg.tag, screen: [100, 1262], at: CAP, cls: 'red xl' }, s4 + 2.6, end(4)),
      tag({ text: 'STRAIGHT THROUGH THE EARTH', screen: [90, 1262], at: CAP, cls: 'dark xl', rot: -2 }, s5 + .1, s5 + 2.3),
      ...c.anti.tags.map((t, i) => tag({ at: ANTI, cls: i ? 'paper xl' : 'red xl', rot: i % 2 ? 2 : -4, ...t }, s5 + 2.6 + i * .9, end(5))),
      tag({ text: 'WHICH COUNTRY NEXT?', screen: [100, 1255], at: c.center, cls: 'red xl' }, s6 + .25, D),
    ],
    charts: [
      { type: 'dots', show: [s3 + 2.4, end(3)], x: 60, y: 236, w: 880, n: 100, cols: 25, title: '3 / 5 · Of every 100 people on Earth', fill: 1.5,
        items: [{ value: c.people.pct, cls: 'gold', label: `within 2,000 km of ${c.capital.short || c.capital.name[0] + c.capital.name.slice(1).toLowerCase()}`, t: s3 + 3.0 }, { value: 100 - c.people.pct, cls: 'ink', label: 'everyone else', t: s3 + 4.2 }] },
      { type: 'bars', show: [s4 + .7, end(4)], x: 60, y: 236, w: 880, rowH: 82, barW: 400, title: '4 / 5 · Average distance to a human, km', sort: false, max: 11500, fmt: km, grow: .7,
        items: c.avg.bars.map((b, i) => ({ ...b, t: s4 + .9 + i * .55 })) },
    ],
    cards: [
      { fig: `MEASURED · № ${c.no}`, text: c.title, sub: 'Five numbers you have never seen', show: [0.25, s1 - .15] },
      { fig: '1 / 5', text: 'True size.', sub: O.sub, show: [s1 - .05, end(1)] },
      { fig: '2 / 5', text: 'Most remote.', sub: 'Farthest from border and coast', show: [s2 - .05, end(2)] },
      { fig: '3 / 5', text: 'Neighbours.', sub: 'People within 2,000 km', show: [s3 - .05, s3 + 2.3] },
      { fig: '5 / 5', text: 'Dig down.', sub: 'The exact other side', show: [s5 - .05, end(5)] },
      { fig: 'NEXT', text: 'Your country?', show: [s6 - .05, D] },
    ].map(k => ({ ...k, show: k.show.map(r2) })),
    stamps: [],
    cues: [
      [0.25, 'card'], [0.3, 'riser'], [0.4, 'reveal'], [2.0, 'stamp'], [2.6, 'tape'],
      [s1 - .05, 'card'], [s1 + .7, 'whoosh'], [s1 + 2.7, 'hit'], [s1 + 2.8, 'tape'], [s1 + 3.2, 'tape'], [s1 + 3.95, 'tape'],
      [s2 - .05, 'card'], [s2 + .1, 'whoosh'], [s2 + 1.9, 'pen_long'], [s2 + 2.8, 'stamp'], [s2 + 3.9, 'tape'],
      [s3 - .05, 'card'], [s3 + .1, 'whoosh_s'], [s3 + 1.2, 'pen_long'], [s3 + 3.0, 'counter'], [Math.max(s3 + 4.4, E[3] - 2.3), 'hit'],
      [s4 + .1, 'whoosh'], [s4 + .9, 'click'], [s4 + 1.2, 'pen_long'], [s4 + 1.45, 'click'], [s4 + 2.0, 'click'], [s4 + 2.55, 'click'], [s4 + 2.6, 'tape'],
      [s5 - .05, 'card'], [s5 + .1, 'riser'], [s5 + .4, 'whoosh'], [s5 + 2.5, 'drum'], [s5 + 2.6, 'stamp'], [s5 + 3.5, 'tape'],
      [s6 - .05, 'card'], [s6 + .1, 'whoosh'], [s6 + .25, 'tape'], [s6 + .8, 'swell'],
    ].map(([t, k]) => [r2(t), k]),
  };
}
