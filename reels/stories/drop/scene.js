// Two raindrops on the watershed near Furtwangen, Black Forest. Routes: stories/drop/build_routes.py (OpenStreetMap), heights: build_geo.py, see facts.md.
import { cta } from '/engine/cta.js';
const J = u => fetch(u).then(r => r.json()), G = await J('/stories/drop/geo.json'), RT = await J('/stories/drop/routes.json'), TM = await J('/stories/drop/timing.json');
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, sine = k => .5 - .5 * Math.cos(Math.PI * k), out = k => 1 - Math.pow(1 - k, 3), back = k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const END = 54.5, D = Math.PI / 180, fmt = v => Math.round(v).toLocaleString('en-US');
const w0 = (l, re) => TM.lines[l].words.find(w => re.test(w.w)).s, all = re => TM.lines.flatMap(l => l.words).filter(w => re.test(w.w)).map(w => w.s);
const mono = K => { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; };
const A = G.rhine, B = G.danube, HILL = [8.1575, 48.0985], RED = '#c2432f', BLU = '#1f6d9e';
const ger = all(/^Germany/), T = { A0: 9.4, sea: w0(2, /^North/) };
// kilometres travelled, pinned to the words
const kA = mono([[9.3, 0], [10.7, 48], [ger[1], 80], [12.35, 96], [13.25, 660], [13.7, 745], [15.2, 847]]);
const kB = mono([[16.7, 0], [17.9, 90], [19.6, 300], [21.4, 520], [22.3, 588], [23.15, 936], [24.1, 966], [24.85, 1376], [25.7, 1384], [26.6, 1420], [32.1, 1628], [33.3, 1735], [34.0, 1966], [35.15, 2664.5], [39.7, 2666], [41.2, 2700], [43.2, 2809]]);
const hA = t => A.km * sine(pr(t, 4.15, 5.35)), hB = t => B.km * sine(pr(t, 5.75, 7.5));
const RA = {}, RB = {}, HA = {}, HB = {}, find = (f, km, a, b) => { let t = a; while (f(t) < km && t < b) t += 1 / 120; return t; };
for (const [n, v] of Object.entries(A.first)) { RA[n] = Math.max(find(kA, v, 9, 16), n === 'Germany' ? 9.5 : 0); HA[n] = Math.max(4.2, find(hA, v, 4, 6)); }
for (const [n, v] of Object.entries(B.first)) { RB[n] = n === 'Germany' ? 17.0 : n === 'Ukraine' ? w0(7, /^Ukraine/) : find(kB, v, 16, 44); HB[n] = Math.max(5.8, find(hB, v, 5.7, 8)); } HB.Moldova = HB.Ukraine - .1;
const COL = { Germany: '#e0a52c', France: '#36648b', Netherlands: '#d0702c', Austria: '#c2432f', Slovakia: '#2f7d74', Hungary: '#7d8b36', Croatia: '#d0702c', Serbia: '#36648b', Romania: '#e0a52c', Bulgaria: '#2f7d74', Moldova: '#c2432f', Ukraine: '#7d8b36' }, CP = { '#c2432f': 0, '#e0a52c': 1, '#2f7d74': 2, '#36648b': 3, '#d0702c': 4, '#7d8b36': 5 };
const AN = Object.keys(A.first), BN = Object.keys(B.first).sort((a, b) => RB[a] - RB[b]);
const P = { A: RT.rhine.pts, B: RT.danube.pts }, len = q => { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot((q[i][0] - q[i - 1][0]) * Math.cos(q[i][1] * D), q[i][1] - q[i - 1][1])); return L.map(x => x / L.at(-1)); }, LN = { A: len(P.A), B: len(P.B) };
const at = (r, k) => { const L = LN[r], q = P[r]; let i = 1; while (i < L.length - 1 && L[i] < k) i++; const u = cl((k - L[i - 1]) / (L[i] - L[i - 1] || 1)); return [lerp(q[i - 1][0], q[i][0], u), lerp(q[i - 1][1], q[i][1], u)]; };
const atS = (r, k, s) => { let x = 0, y = 0; for (let i = -6; i <= 6; i++) { const p = at(r, cl(k + i / 6 * s)); x += p[0]; y += p[1]; } return [x / 13, y / 13]; };   // a path without the bends, for the camera
const S_ = {}; let bars, prof, pick, cta_, drops, rain;
const wFol = t => sine(pr(t, 16.9, 19.0)) * (1 - sine(pr(t, 44.65, 46.1))), CAMW = mono([[16.9, 420], [19, 700], [21.5, 860], [24, 1000], [27, 1180], [32.2, 1230], [34.6, 1050], [36.4, 330], [39.6, 340], [41.4, 520], [43.2, 760]]), AHEAD = mono([[16.9, .006], [21, .02], [26, .0], [27.6, -.10], [32.2, -.13], [34.2, .01], [35.6, .004], [40, .004], [43, .0]]);
const dropSvg = (c, l) => `<svg width="92" height="116" viewBox="0 0 92 116" style="position:absolute;left:-46px;top:-112px;overflow:visible"><path d="M46 4C58 30 82 48 82 74A36 36 0 0 1 10 74C10 48 34 30 46 4Z" fill="${c}" stroke="#fbf3e4" stroke-width="7" stroke-linejoin="round"/><path d="M26 74A20 20 0 0 0 38 93" fill="none" stroke="#fbf3e4" stroke-width="7" stroke-linecap="round" opacity=".85"/></svg>`;

export default {
  engine: 'relief', duration: END, fps: 60, focusY: 880, ids: true, ss: 1.5, sat: .55, outlines: '/stories/drop/outlines.json', wallTex: () => 'dan',
  level: () => 0, tex: [[0, 'dan']],
  camera: [[0, 8.25, 48.12, 400, 54, -14, .36], [3.6, 8.22, 48.12, 340, 56, 4, .33, 'lin'], [5.3, 13.0, 48.6, 2050, 36, -4, .95], [7.7, 17.6, 47.4, 2320, 38, 4, 1.02, 'lin'], [9.1, 8.1, 48.2, 380, 54, -20, .36], [9.8, 8.0, 48.3, 400, 53, -24, .36, 'lin'], [12.0, 7.6, 50.1, 860, 44, -12, .6], [15.5, 7.0, 50.5, 900, 42, 4, .62, 'lin'],
    [16.8, 8.3, 48.12, 400, 54, 14, .36], [17.4, 8.4, 48.12, 410, 54, 16, .36, 'lin'], [46.0, 8.2, 48.12, 360, 56, -8, .34], [47.0, 8.2, 48.12, 340, 57, 4, .33, 'lin'], [49.3, 17.0, 47.8, 2420, 36, -4, 1.05], [END, 17.6, 47.6, 2340, 38, 6, 1.05, 'lin']],
  cameraFn(t, c) {
    const w = wFol(t); if (w <= 0) return null; const p = atS('B', cl(kB(t) / B.km + AHEAD(t)), .05), W = CAMW(t);
    return { lon: lerp(c.lon, p[0], w), lat: lerp(c.lat, p[1], w), w: Math.exp(lerp(Math.log(c.w), Math.log(W), w)), pitch: lerp(c.pitch, 50 - 8 * cl((W - 500) / 600), w), head: lerp(c.head, 10 + 9 * Math.sin((t - 17) * .23), w), rel: lerp(c.rel, W * .00078, w) };
  },
  shakes: [[1.02, 5], [1.32, 5], [w0(3, /^more/), 5]],
  focus: t => 880 - 60 * sine(pr(t, 4, 5.2)) * (1 - sine(pr(t, 8, 9))) + 90 * sine(pr(t, 47.6, 49.2)),
  liftKm: (t, c) => c.w * .017,
  paint(t, set) {
    const put = (R, N, a, b) => { for (const n of N) { const k = back(pr(t, R[n], R[n] + .4)) * (1 - pr(t, a, b)); if (k > (n === 'Germany' ? .55 : 0)) set(n, COL[n], .82 * cl(k * 1.5), Math.min(1, k)); } };
    // the hill before anything moves: Germany in colour, flat
    const calm = Math.max(1 - pr(t, 4.0, 4.3), pr(t, 8.2, 8.7) * (1 - pr(t, 9.5, 9.9)), pr(t, 15.9, 16.4) * (1 - pr(t, 17.0, 17.4)), pr(t, 45.1, 45.6) * (1 - pr(t, 47.7, 48.1)));
    if (calm > 0) set('Germany', COL.Germany, .62 * calm, 0);
    if (t < 8.6) put({ ...HB, ...HA }, [...new Set([...AN, ...BN])], 7.8, 8.4);
    else if (t < 16.6) put(RA, AN, 15.6, 16.2);
    else if (t < 45.45) put(RB, BN, 44.9, 45.4);
    else { const L = [...new Set([...AN, ...BN])]; put(Object.fromEntries(L.map((n, i) => [n, 47.75 + i * .07])), L, 90, 91); }
  },
  routes: [
    { pts: P.A, show: [4.1, 8.5], raised: true, k: t => hA(t) / A.km, planTo: () => 0, width: 9, color: RED }, { pts: P.B, show: [5.7, 8.5], raised: true, k: t => hB(t) / B.km, planTo: () => 0, width: 9, color: BLU },
    { pts: P.A, show: [9.2, 16.4], raised: true, k: t => kA(t) / A.km, planTo: () => 0, width: 10, color: RED }, { pts: P.B, show: [16.6, 45.1], raised: true, k: t => kB(t) / B.km, planTo: () => 0, width: 10, color: BLU },
    { pts: P.A, show: [47.3, 90], raised: true, k: t => sine(pr(t, 47.4, 49.0)), planTo: () => 0, width: 9, color: RED }, { pts: P.B, show: [47.3, 90], raised: true, k: t => sine(pr(t, 47.4, 49.2)), planTo: () => 0, width: 9, color: BLU },
  ],
  labels: [{ text: 'NORTH SEA', at: [3.6, 53.2], cls: 'sea', size: 36, show: [13.6, 15.9] }, { text: 'BLACK SEA', at: [31.2, 44.3], cls: 'sea', size: 42, show: [41.8, 45.0] }],
  pins: [
    ...AN.map((n, i) => ({ text: n === 'Netherlands' ? 'NETHERLANDS' : n.toUpperCase(), at: { Germany: [9.6, 50.6], France: [6.4, 48.6], Netherlands: [5.6, 52.3] }[n], raised: true, cls: 'c' + CP[COL[n]], len: 60, shift: -50, show: [n === 'Germany' ? ger[1] : RA[n], 15.7] })),
    ...BN.map((n, i) => ({ text: n.toUpperCase(), at: { Germany: [11.3, 49.0], Austria: [14.6, 47.6], Slovakia: [18.9, 48.6], Hungary: [19.6, 47.0], Croatia: [17.6, 45.6], Serbia: [20.6, 44.2], Romania: [24.6, 45.2], Bulgaria: [25.2, 43.1], Moldova: [28.25, 45.62], Ukraine: [29.1, 45.75] }[n], raised: true, cls: 'c' + CP[COL[n]], len: n === 'Moldova' ? 120 : 64, shift: -50, rot: i % 2 ? 2 : -2, show: [n === 'Germany' ? ger[2] : RB[n], ({ Moldova: 39.5, Ukraine: 43.4, Serbia: 27.4, Romania: 34.9, Bulgaria: 35.3 })[n] ?? Math.min((n === 'Germany' ? ger[2] : RB[n]) + 2.4, 27.4)] })),
    ...Object.entries(G.cap).map(([n, c], i) => ({ text: n.toUpperCase(), at: c.at, raised: true, cls: 'dark', len: [64, 120, 64, 64][i], shift: [-85, -25, -50, -50][i], rot: i % 2 ? 2 : -2, show: [w0(5, new RegExp('^' + n)), 33.2] })),
  ],
  tags: [
    { text: 'ONE HILL. TWO DROPS.', screen: [90, 1262], cls: 'dark xl', rot: -2, show: [1.4, 3.7] },
    { text: 'NORTH SEA, 847 KM', screen: [90, 1050], cls: 'red xl', rot: -3, show: [T.sea, 16.0] },
    { text: 'WORLD RECORD RIVER', screen: [90, 1050], cls: 'dark xl', rot: -2, show: [w0(3, /^more/), 21.3] },
    { text: '4 CAPITALS', screen: [90, 1050], cls: 'red xl', rot: -3, show: [w0(5, /^capitals/) - .35, 29.4] },
    { text: 'UNDER 1 KM OF RIVER', screen: [90, 1050], cls: 'red xl', rot: -3, show: [w0(6, /^less/), 39.0] },
    { text: 'BLACK SEA, 2,809 KM', screen: [90, 1050], cls: 'red xl', rot: -3, show: [w0(7, /^Black/), 45.2] },
    { text: 'SAME HILL', screen: [90, 1160], cls: 'dark xl', rot: -2, show: [w0(8, /^hill/) - .3, 47.6] },
  ],
  cards: [],
  async init3(ctx) {
    const { div } = ctx, W = 640, row = (id, name, c, r, N) => `<div style="display:flex;align-items:center;gap:20px;margin-top:${id === 'a' ? 0 : 20}px"><div style="position:relative;width:62px;height:80px"><div style="position:absolute;left:31px;top:78px;transform:scale(.68)">${dropSvg(c)}</div></div><div><div style="display:flex;justify-content:space-between;align-items:baseline;width:${W}px"><span style="font:600 74px/64px 'EB Garamond',serif;font-variant-numeric:lining-nums tabular-nums;color:#2a2620"><b class="n${id}" style="font-weight:600;display:inline-block">0</b><i style="font:26px 'Special Elite',monospace;margin-left:14px;letter-spacing:.04em;color:rgba(42,38,32,.7)" class="w${id}">COUNTRIES</i></span><span class="k${id}" style="font:600 30px 'IBM Plex Mono',monospace;letter-spacing:-.04em;color:${c}"></span></div>
      <svg width="${W}" height="24" style="display:block;margin-top:8px"><rect width="${W}" height="24" fill="#d6cbb0"/><g>${N.map((n, i) => { const a = r.first[n], b = i + 1 < N.length ? r.first[N[i + 1]] : r.km, X = v => v / B.km * W; return `<rect class="s${id}" x="${X(a)}" y="0" height="24" width="0" data-a="${X(a)}" data-b="${Math.max(X(b), X(a) + (n === 'Moldova' ? 4 : 0))}" fill="${COL[n]}" stroke="#f4f0e6" stroke-width="1.5"/>`; }).join('')}</g></svg></div></div>`;
    const bO = [...BN]; bars = div('panel', row('a', 'RHINE', RED, A, AN) + row('b', 'DANUBE', BLU, B, bO)); bars.style.cssText = 'left:56px;top:236px;width:800px;padding:30px 34px 28px 28px;box-sizing:border-box';
    for (const q of ['na', 'nb', 'wa', 'wb', 'ka', 'kb']) S_[q] = bars.querySelector('.' + q); S_.sa = [...bars.querySelectorAll('.sa')]; S_.sb = [...bars.querySelectorAll('.sb')];
    const mk = (r, c, l) => { const X = i => 20 + i / 280 * 800, Y = z => 150 - Math.pow(z / 1000, .7) * 100, d = r.prof.map((z, i) => `${X(i).toFixed(1)},${Y(z).toFixed(1)}`).join('L'); return `<g class="p${l}"><path d="M20,150L${d}L820,150Z" fill="#cfc09a"/><g clip-path="url(#c${l})"><path d="M20,150L${d}L820,150Z" fill="${c}" opacity=".8"/></g><path d="M${d}" fill="none" stroke="#2a2620" stroke-width="3"/></g>`; };
    prof = div('panel', `<svg width="840" height="190" viewBox="0 0 840 190" style="overflow:visible"><defs><clipPath id="ca"><rect class="ra" x="20" y="0" width="0" height="190"/></clipPath><clipPath id="cb"><rect class="rb" x="20" y="0" width="0" height="190"/></clipPath></defs><text x="20" y="34" font-family="Special Elite" font-size="23" fill="#2a2620" opacity=".68">THE WAY DOWN</text><text class="z" x="820" y="35" text-anchor="end" font-family="IBM Plex Mono" font-weight="600" font-size="27" fill="#2a2620"></text>${mk(A, RED, 'a')}${mk(B, BLU, 'b')}<path d="M20,150H820" stroke="#2a2620" stroke-width="2"/><g font-family="Special Elite" font-size="21" fill="#2a2620" opacity=".75"><text x="20" y="177">BLACK FOREST</text><text class="se" x="820" y="177" text-anchor="end"></text></g><circle class="dt" r="11" stroke="#fbf3e4" stroke-width="5"/></svg>`);
    prof.style.cssText = 'left:50px;top:1132px;width:840px;height:190px'; for (const q of ['ra', 'rb', 'z', 'pa', 'pb', 'se', 'dt']) S_[q] = prof.querySelector('.' + q);
    pick = div('panel', `<div style="font:600 62px/1 'EB Garamond',serif;color:#2a2620;margin-bottom:24px">Which drop would you be?</div><div style="display:flex;gap:22px">${[['a', RED, 3, '847 km', 'North Sea'], ['b', BLU, 10, '2,809 km', 'Black Sea']].map(([i, c, n, k, s]) => `<div class="o${i}" style="position:relative;width:378px;height:236px;background:${c};color:#fbf3e4;box-sizing:border-box;padding:20px 24px"><div style="position:absolute;right:78px;top:158px;transform:scale(1.05)">${dropSvg(c)}</div><div style="padding-bottom:10px;font:600 118px/100px 'EB Garamond',serif;font-variant-numeric:lining-nums">${n}</div><div style="font:26px 'Special Elite',monospace;letter-spacing:.04em">COUNTRIES</div><div style="font:600 27px/1.5 'IBM Plex Mono',monospace;letter-spacing:-.05em">${k}, ${s}</div></div>`).join('')}</div>`);
    pick.style.cssText = 'left:56px;top:236px;width:846px;padding:32px 34px 34px;box-sizing:border-box'; S_.oa = pick.querySelector('.oa'); S_.ob = pick.querySelector('.ob');
    rain = div('', `<svg width="1080" height="1920" style="position:absolute;left:0;top:0">${Array.from({ length: 70 }, () => '<path stroke="#f7fbff" stroke-linecap="round"/>').join('')}</svg>`); rain.style.cssText = 'position:absolute;left:0;top:0'; S_.rn = [...rain.querySelectorAll('path')];
    drops = ['A', 'B'].map((r, i) => { const n = div('', dropSvg(i ? BLU : RED) + `<svg class="rg" width="240" height="120" viewBox="-120 -60 240 120" style="position:absolute;left:-120px;top:-60px;overflow:visible"><ellipse fill="none" stroke="#fbf3e4" stroke-width="6"/></svg>`); n.style.cssText = 'position:absolute;width:0;height:0'; return { n, s: n.querySelector('svg'), e: n.querySelector('ellipse') }; });
    cta_ = cta(ctx, { t0: 50.7, like: w0(TM.lines.length - 1, /^Like/) + .1, follow: w0(TM.lines.length - 1, /^follow/) + .15, y: 1130 });
  },
  update(t, ctx) {
    const show = (e, v, y = -50, r = -1) => { e.style.display = v > 0 ? '' : 'none'; e.style.opacity = v; e.style.transform = `translateY(${(1 - out(v)) * y}px) rotate(${r}deg)`; };
    show(bars, ctx.vis(t, [-1, 49.2], .35, .3));
    const hk = t < 8.6, a = hk ? hA(t) : t > 45 ? A.km : kA(t), b = hk ? hB(t) : t < 16.6 ? 0 : t > 45 ? B.km : kB(t), Ra = hk ? HA : RA, Rb = hk ? HB : RB, ca = AN.filter(n => t >= Ra[n]), cb = BN.filter(n => t >= Rb[n]), W = 640, px = v => v / B.km * W;
    const num = (e, n, R, l) => { e.textContent = n.length; const p = n.length ? Math.max(...n.map(q => R[q])) : -9; e.style.transform = `scale(${1 + .22 * Math.sin(pr(t, p, p + .28) * Math.PI)})`; l.textContent = n.length === 1 ? 'COUNTRY' : 'COUNTRIES'; }; num(S_.na, ca, Ra, S_.wa); num(S_.nb, cb, Rb, S_.wb); if (t < 4.2) S_.na.textContent = '?'; if (t < 5.8) S_.nb.textContent = '?'; if (t < 5.8) S_.wb.textContent = 'COUNTRIES'; if (t < 4.2) S_.wa.textContent = 'COUNTRIES';
    S_.ka.textContent = `${fmt(a)} km`; S_.kb.textContent = `${fmt(b)} km`; const seg = (L, v) => L.forEach(r => { const x = +r.dataset.a, e = +r.dataset.b; r.setAttribute('width', Math.max(0, Math.min(px(v), e) - x)); }); seg(S_.sa, a); seg(S_.sb, b);
    const pa = ctx.vis(t, [9.6, 15.9], .35, .3), pb = ctx.vis(t, [17.0, 45.3], .35, .3); show(prof, Math.max(pa, pb), 60, .5); if (pa || pb) { const r = pb ? B : A, v = pb ? b : a, k = v / r.km, i = k * 280, z = lerp(r.prof[Math.floor(i)], r.prof[Math.min(280, Math.ceil(i))], i % 1); S_.pa.style.display = pb ? 'none' : ''; S_.pb.style.display = pb ? '' : 'none'; S_[pb ? 'rb' : 'ra'].setAttribute('width', k * 800); S_.dt.setAttribute('cx', 20 + k * 800); S_.dt.setAttribute('cy', 150 - Math.pow(z / 1000, .7) * 100); S_.dt.setAttribute('fill', pb ? BLU : RED); S_.z.textContent = `${fmt(z)} m above sea`; S_.se.textContent = pb ? 'BLACK SEA' : 'NORTH SEA'; }
    const rv = Math.max(1 - pr(t, 3.4, 4.1), pr(t, 45.5, 46.1) * (1 - pr(t, 47.2, 47.8))); rain.style.display = rv > 0 ? '' : 'none'; if (rv > 0) S_.rn.forEach((e, i) => { const r = (i * .618034) % 1, z = (i * .754878) % 1, L = 60 + z * 110, sp = 1500 + z * 1500, y = ((r * 2300 + t * sp) % 2300) - 200, x = ((i * .5698) % 1) * 1240 - y * .12; e.setAttribute('d', `M${x.toFixed(1)},${y.toFixed(1)}l${(-L * .12).toFixed(1)},${L.toFixed(1)}`); e.setAttribute('stroke-width', 2 + z * 2.5); e.setAttribute('opacity', (rv * (.25 + z * .4)).toFixed(3)); });
    // the drops: falling on the hill, then riding the head of their river
    drops.forEach((d, i) => { const r = i ? 'B' : 'A', side = i ? 1 : -1, home = [HILL[0] + side * .055, HILL[1] + (i ? -.01 : .012)]; let p = null, fall = 1, v = 1, sc = 1, ring = 0;
      if (t < 4.15 + i * 1.6) { p = home; fall = pr(t, i * .3 - .9, 1.0 + i * .3); ring = pr(t, 1.0 + i * .3, 1.7 + i * .3); sc = 1.25; } else if (t < 8.5) { p = at(r, (i ? hB(t) : hA(t)) / G[i ? 'danube' : 'rhine'].km); sc = .8; v = 1 - pr(t, 8.0, 8.4); }
      else if (t < 45.45) { const [f, s, e] = i ? [kB, 16.7, 45.1] : [kA, 9.3, 16.2]; p = t < s ? home : at(r, f(t) / G[i ? 'danube' : 'rhine'].km); v = pr(t, 8.6, 8.9) * (1 - pr(t, e - .3, e)); sc = t < s ? 1.1 : .85; }
      else if (t < 47.4) { p = home; fall = pr(t, w0(TM.lines.length - 2, /^rain/) - .95 + i * .2, w0(TM.lines.length - 2, /^rain/) - .1 + i * .2); ring = pr(t, w0(TM.lines.length - 2, /^rain/) - .1 + i * .2, w0(TM.lines.length - 2, /^rain/) + .55 + i * .2); sc = 1.25; } else { p = at(r, sine(pr(t, 47.4, i ? 49.2 : 49.0))); sc = .85; }
      const q = ctx.project(ctx.surf(p[0], p[1], 0, ctx.U.uLH.value * (t < 4.15 || (t > 8.6 && t < 9.3) ? 0 : 1))), y = q[1] - Math.pow(1 - fall, 1) * (1 - fall * .35) * 1100, sq = ring > 0 && ring < 1 ? Math.sin(ring * Math.PI * 2) * (1 - ring) * .28 : 0, bob = ring >= 1 || t > 4 ? Math.sin(t * 5 + i * 2) * .03 : 0;
      d.n.style.display = v > .01 && fall > 0 ? '' : 'none'; d.n.style.opacity = v; d.n.style.left = q[0] + side * 46 * (t < 4.15 + i * 1.6 ? 1 - pr(t, 4.0 + i * 1.6, 4.15 + i * 1.6) : t < 8.55 ? 0 : t < 45.45 ? (i ? 1 - pr(t, 16.7, 17.5) : 1 - pr(t, 9.3, 10.1)) : 1 - pr(t, 47.3, 47.9)) + 'px'; d.n.style.top = y + 'px'; d.s.style.transformOrigin = '50% 97%'; d.s.style.transform = `scale(${sc * (1 + sq + bob)},${sc * (1 - sq - bob)})`; d.e.setAttribute('rx', 110 * out(ring)); d.e.setAttribute('ry', 46 * out(ring)); d.e.setAttribute('opacity', ring > 0 && ring < 1 ? 1 - ring : 0); });
    const f = pr(t, 49.35, 49.75); show(pick, f, -50, -.8); if (f) { const g = (e, s) => { const k = back(pr(t, s, s + .4)); e.style.transform = `scale(${k}) rotate(${s > 50 ? 1 : -1}deg)`; e.style.opacity = cl(k * 2); }; g(S_.oa, 49.6); g(S_.ob, 50.0); }
    cta_(t);
  },
  cues: [[.05, 'whoosh_s'], [1.0, 'water'], [1.3, 'hit'], [1.45, 'stamp'], [3.75, 'whoosh'], ...AN.map(n => [+HA[n].toFixed(2), 'click']), [5.75, 'pen'], [6.4, 'counter'], [7.5, 'hit'], [8.0, 'whoosh_s'], [9.3, 'water'], ...AN.map(n => [+RA[n].toFixed(2), 'reveal']), [T.sea, 'stamp'], [15.5, 'whoosh'], [16.75, 'water'], [w0(3, /^more/), 'stamp'], ...BN.map(n => [+RB[n].toFixed(2), n === 'Moldova' || n === 'Ukraine' ? 'hit' : 'reveal']), [w0(5, /^capitals/) - .35, 'stamp'], ...Object.keys(G.cap).map(n => [+w0(5, new RegExp('^' + n)).toFixed(2), 'tape']), [w0(6, /^less/), 'stamp'], [w0(7, /^Black/), 'swell'], [44.7, 'whoosh'], [w0(TM.lines.length - 2, /^rain/), 'water'], [47.5, 'whoosh'], [49.35, 'card'], [49.6, 'tape'], [50.0, 'tape'], [w0(TM.lines.length - 1, /^Like/) + .1, 'click'], [w0(TM.lines.length - 1, /^follow/) + .15, 'click']].sort((a, b) => a[0] - b[0]),
};
