// The straight line (great circle) that crosses the most countries. Own calculation: calc/slice.c + calc/slice_refine.py, see facts.md.
import { cta } from '/engine/cta.js';
const J = u => fetch(u).then(r => r.json()), G = await J('/stories/slice/geo.json'), TM = await J('/stories/slice/timing.json');
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, sine = k => .5 - .5 * Math.cos(Math.PI * k), out = k => 1 - Math.pow(1 - k, 3), back = k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const END = 51.4, D = Math.PI / 180, NM = { 'Bosnia and Herz.': 'BOSNIA', 'New Zealand': 'NEW ZEALAND', 'Timor-Leste': 'TIMOR-LESTE' }, nm = n => NM[n] || n.toUpperCase();
const W = {}; for (const l of TM.lines) for (const w of l.words) W[w.w.replace(/[^\w]/g, '')] ??= w.s;      // first time each word is said
const seg = G.seg, f0 = n => seg[n][0][0];
// where the head of the line is at a given moment: pinned to the word that names each country
const KEY = [[8.2, 0], [9.3, .012], [10.2, .030], [W.Portugal, f0('Portugal') + .001], [W.Spain, f0('Spain') + .001], [W.Andorra + .1, f0('Andorra') + .0004], [W.France + .1, f0('France') + .0012], [W.Italy + .1, f0('Italy') + .0008], [W.Croatia, f0('Croatia') + .0006], [W.Bosnia, f0('Bosnia and Herz.') + .0004], [W.Serbia, f0('Serbia') + .0006],
  [W.Romania, f0('Romania') + .0006], [W.Moldova, f0('Moldova') + .0004], [W.Ukraine, f0('Ukraine') + .0004], [23.6, .2524], [26.8, .2585], [W.Russia, f0('Russia') + .001], [W.Kazakhstan + .2, f0('Kazakhstan') + .001], [W.Afghanistan, f0('Afghanistan') + .001], [31.5, .372], [32.5, .394], [W.Thailand, f0('Thailand') + .002], [W.Vietnam, f0('Vietnam') + .001], [W.Indonesia, f0('Indonesia') + .001], [36.7, .5325], [W.kilometres + .4, .556], [38.9, .625], [W.Zealand, f0('New Zealand') + .001], [40.4, .73], [W.Peru, f0('Peru') + .001], [42.6, .9626], [43.8, 1]];
const mono = K => { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; };
const head = mono(KEY), RISE = {}; for (const n of G.order) { let t = 8.2; if (f0(n) > 0) while (head(t) < f0(n) && t < 44) t += 1 / 120; RISE[n] = t; }
RISE.Brazil = W.Brazil;
const count = t => G.order.filter(n => t >= RISE[n]).length, SORT = [...G.order].sort((a, b) => RISE[a] - RISE[b]);
// colours: neighbours along the line never share one
const PAL = ['#c2432f', '#e0a52c', '#2f7d74', '#36648b', '#d0702c', '#7d8b36'], COL = {}; G.order.forEach((n, i) => { COL[n] = PAL[(i * 5 + (i / 6 | 0)) % 6]; }); Object.assign(COL, { Brazil: '#7d8b36', India: '#e0a52c', China: '#c2432f', Russia: '#c2432f', Kazakhstan: '#e0a52c', Uzbekistan: '#2f7d74', Turkmenistan: '#d0702c', Tajikistan: '#c2432f', Afghanistan: '#36648b', Pakistan: '#7d8b36', Nepal: '#36648b', Bhutan: '#2f7d74', Bangladesh: '#d0702c', Peru: '#c2432f' });
const hookUp = t => (t < 4.2 ? 1 : 1 - pr(t, 4.2, 4.7));
// the circle itself
const [pla, plo] = G.pole.map(x => x * D), e1 = [-Math.sin(plo), Math.cos(plo), 0], e2 = [-Math.sin(pla) * Math.cos(plo), -Math.sin(pla) * Math.sin(plo), Math.cos(pla)];
const at = k => { const q = k * 2 * Math.PI, v = e1.map((x, i) => x * Math.cos(q) + e2[i] * Math.sin(q)); return [Math.atan2(v[1], v[0]) / D, Math.asin(v[2]) / D]; };
const bearing = k => { const [lo, la] = at(k), q = k * 2 * Math.PI, T = e1.map((x, i) => -x * Math.sin(q) + e2[i] * Math.cos(q)), E = [-Math.sin(lo * D), Math.cos(lo * D), 0], N = [-Math.sin(la * D) * Math.cos(lo * D), -Math.sin(la * D) * Math.sin(lo * D), Math.cos(la * D)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return Math.atan2(dot(T, E), dot(T, N)) / D; };
// follow camera: [t, look-ahead, width km, pitch, how far the heading turns from north towards the line, relief]
const FOL = [[8.0, .012, 7200, 26, .30, 2.2], [9.6, .02, 6400, 38, .62, 2.1], [11.0, .012, 5600, 42, .60, 2.0], [12.4, .012, 2500, 46, .55, 1.5], [15.5, .008, 2150, 48, .55, 1.4], [19.5, .006, 2150, 48, .5, 1.4], [23.2, .001, 2500, 46, .42, 1.5], [24.9, -.036, 5200, 30, .15, 2.0], [26.5, -.034, 5400, 30, .15, 2.0], [28.4, .012, 3900, 46, .55, 1.8], [30.6, .008, 3000, 50, .6, 1.5], [32.3, .006, 2700, 50, .6, 1.4], [34.3, .012, 3800, 44, .5, 1.8], [36.3, .012, 4600, 42, .5, 2.0], [38.2, .0, 5800, 38, .42, 2.2], [39.8, .0, 7000, 34, .4, 2.2], [40.9, .02, 10500, 20, .3, 2.3], [42.0, .0, 6400, 34, .3, 2.1], [43.6, .0, 9000, 18, .1, 2.2]];
const F = [1, 2, 3, 4, 5].map(c => mono2(FOL.map(r => [r[0], r[c]]))); function mono2(K) { return mono(K.map(([a, b]) => [a, b])); }
// the wire over the ground: heights smoothed so that a straight line looks straight
const HH = (() => { const n = G.pts.length, h = G.pts.map((_, i) => G.prof[Math.min(G.prof.length - 1, Math.round(i / n * G.prof.length))]), w = (i, r, f) => { const a = []; for (let j = -r; j <= r; j++) a.push(f[(i + j + n) % n]); return a; }, m = h.map((_, i) => Math.max(...w(i, 7, h))); let q = m; for (let k = 0; k < 3; k++) q = q.map((_, i) => { const a = w(i, 13, q); return a.reduce((x, y) => x + y) / a.length; }); return q; })();
let U_, CT, card, strip, S_ = {}, many = [], cta_, rows;
const names = G.order.map(nm);

export default {
  engine: 'relief', duration: END, fps: 60, focusY: 900, ids: true, ss: 1.5, sat: .55, outlines: '/stories/slice/outlines.json',
  wallTex: ([lo, la]) => (lo > -84 && lo < -5 && la > -24 && la < 43 ? 'sa' : lo > -19 && lo < 46 && la > 19 && la < 61 ? 'eu' : lo > 47 && lo < 127 && la > -13 && la < 56 ? 'as' : lo > 109 && lo < 179 && la > -49 && la < 5 ? 'oz' : 'world'),
  level: () => 0, tex: [[0, 'world'], [8.0, 'sa'], [12.0, 'eu'], [27.6, 'as'], [37.0, 'oz'], [40.6, 'world'], [41.2, 'sa'], [43.9, 'world']],
  camera: [[0, -8, 34, 14500, 6, -14, 2.3], [3.6, 22, 32, 13600, 10, -8, 2.3, 'lin'], [7.7, 60, 26, 14800, 4, 0, 2.3, 'lin'], [8.2, 60, 26, 14800, 4, 0, 2.3], [43.4, -20, 18, 13800, 4, 0, 2.3], [END, 60, 26, 13800, 4, -8, 2.3, 'lin']],
  cameraFn(t, c) {
    const w = sine(pr(t, 7.5, 9.2)) * (1 - sine(pr(t, 42.7, 44.6))); if (w <= 0) return null;
    const k = head(t) + F[0](t), p = at(k), B = bearing(k) * 1, br = B * F[3](t), v = ([lo, la]) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)], A = v([c.lon, c.lat]), Q = v(p), q = A.map((x, i) => lerp(x, Q[i], w));
    return { lon: Math.atan2(q[1], q[0]) / D, lat: Math.atan2(q[2], Math.hypot(q[0], q[1])) / D, w: Math.exp(lerp(Math.log(c.w), Math.log(F[1](t)), w)), pitch: lerp(c.pitch, F[2](t), w), head: lerp(c.head, br, w), rel: lerp(c.rel, F[4](t), w) };
  },
  shakes: [[.42, 6], [W['14'] + .05, 8]],
  focus: t => 900 - 40 * sine(pr(t, 8, 9.5)) * (1 - sine(pr(t, 42.6, 44))) + 130 * sine(pr(t, 44, 45.4)),
  liftKm: (t, c) => Math.min(c.w * .017, 150),
  paint(t, set) {
    for (const n of G.order) {
      const h = hookUp(t), g0 = .1 + .5 * (f0(n) > .5 ? 3 : f0(n) > .255 ? 2 : f0(n) > .1 ? 1 : 0), up = t < 8 ? (t < 4.2 ? back(pr(t, g0, g0 + .45)) : h) : back(pr(t, RISE[n], RISE[n] + .45)); if (up <= 0) continue;
      set(n, COL[n], .86 * cl(up * 1.6), Math.min(1, up));
    }
  },
  routes: [
    { pts: G.pts, hh: HH, noGhost: true, show: [-1, 4.9], raised: true, k: t => pr(t, -.55, 2.2), planTo: () => 0, width: 9 },
    { pts: G.pts, hh: HH, noGhost: true, show: [8.1, 60], raised: true, k: head, planTo: () => 0, width: 9 },
  ],
  labels: [{ text: 'ATLANTIC OCEAN', at: [-34, 16], cls: 'sea', size: 40, show: [9.7, 11.7] }, { text: 'PACIFIC OCEAN', at: [-122, -12], cls: 'sea', size: 40, show: [40.1, 41.5] }],
  pins: SORT.map((n, i) => { const s = seg[n][n === 'Australia' ? 2 : n === 'Italy' || n === 'France' ? (n === 'France' ? 0 : 1) : 0], mid = (s[0] + s[1]) / 2, nx = RISE[SORT[i + 1]] ?? 99, quiet = ['Uzbekistan', 'Turkmenistan', 'Tajikistan', 'Bangladesh', 'Laos', 'Cambodia', 'Malaysia', 'Brunei', 'Guyana'].includes(n); return { text: nm(n), at: at(mid), h: HH[Math.round(mid * (HH.length - 1))], raised: true, cls: 'c' + PAL.indexOf(COL[n]), len: 90 + (i % 2) * 62, shift: -50, rot: i % 2 ? 2 : -2, show: [RISE[n] + .02, Math.max(RISE[n] + .34, Math.min(RISE[n] + (quiet ? .75 : n === 'New Zealand' ? .95 : 1.7), nx + .10))] }; }),
  tags: [
    { text: 'ONE STRAIGHT LINE', screen: [90, 1262], cls: 'red xl', rot: -3, show: [.45, 3.7] },
    { text: 'NOTHING BEATS IT', screen: [90, 1262], cls: 'dark xl', rot: 1.5, show: [W.Nothing, 8.0] },
    { text: '14 COUNTRIES', screen: [90, 1000], cls: 'red xl', rot: -3, show: [W['14'], 27.0] },
  ],
  cards: [],
  async init3(ctx) {
    const { THREE, scene, U, vec, div } = ctx; const P = [], A = [], I = [], n = 1440; for (let i = 0; i <= n; i++) for (const s of [0, 1]) { const v = vec(...at(i / n)); P.push(v.x, v.y, v.z); A.push(i / n, s, Math.pow(HH[Math.round(i / n * (HH.length - 1))], .6)); if (i < n && !s) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
    CT = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uTail: { value: 9 }, uH: { value: .1 }, uX: U.uX, uEye: U.uEye, uO: { value: 1 } },
      vertexShader: 'attribute vec3 a; uniform float uH, uX; varying vec2 vA; varying vec3 vQ; void main() { vA = a.xy; vQ = position * (1. + a.y * (uX * a.z + uH)); gl_Position = projectionMatrix * viewMatrix * vec4(position * (1. + a.y * (uX * a.z + uH)), 1.); }',
      fragmentShader: 'uniform vec3 uEye; uniform float uK, uTail, uO; varying vec2 vA; varying vec3 vQ; void main() { if (vA.x > uK) discard; vec3 d = vQ - uEye; float a = dot(d, d), b = dot(uEye, d), c = dot(uEye, uEye) - .9985, q = b * b - a * c, s = -b - sqrt(max(q, 0.)); if (q > 0. && s > 0. && s < a * .9995) discard; float e = smoothstep(.90, .97, vA.y), f = exp(-(uK - vA.x) * 90.); gl_FragColor = vec4(mix(vec3(.78, .20, .14), vec3(1., .62, .40), f * .7), (mix(.34, .10, vA.y) + e * .55 + f * .25) * uO * smoothstep(uTail, 0., uK - vA.x)); }' })); CT.frustumCulled = false; CT.renderOrder = 6; scene.add(CT);
    // "half a million lines": a fan of thin great circles
    for (let j = 0; j < 46; j++) { const a = j * 2.399963, z = 1 - (j + .5) / 23, r = Math.sqrt(1 - z * z), N = new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a)), X = new THREE.Vector3(-N.z, 0, N.x).normalize(), Y = new THREE.Vector3().crossVectors(N, X), Q = []; for (let i = 0; i <= 180; i++) { const q = i / 90 * Math.PI, v = X.clone().multiplyScalar(Math.cos(q)).add(Y.clone().multiplyScalar(Math.sin(q))).multiplyScalar(1.012); Q.push(v.x, v.y, v.z); }
      const l = new ctx.Line2(new ctx.LineGeometry(), new ctx.LineMaterial({ color: '#f6efe2', linewidth: 3, transparent: true, opacity: .8, depthWrite: false })); l.geometry.setPositions(Q); l.material.resolution.set(1080, 1920); l.frustumCulled = false; l.renderOrder = 5; l.visible = false; scene.add(l); many.push(l); }
    // counter card
    card = div('level', '<div class="fig">COUNTRIES ON THE LINE</div><div class="n"></div><div class="s"></div><div class="bar"><i></i></div>'); S_.n = card.querySelector('.n'); S_.s = card.querySelector('.s'); S_.b = card.querySelector('.bar i'); S_.f = card.querySelector('.fig');
    // the line unrolled: 40,000 km of ground heights, countries as colour bands
    const w = 800, X = k => 20 + k * w, pf = G.prof, d = pf.map((h, i) => `${X(i / pf.length).toFixed(1)},${(118 - h * .0135).toFixed(1)}`).join('L');
    strip = div('panel', `<svg width="840" height="190" viewBox="0 0 840 190"><defs><clipPath id="ck"><rect class="ck" x="20" y="0" width="0" height="190"/></clipPath></defs>
      <text x="20" y="34" font-family="Special Elite" font-size="23" fill="#2a2620" opacity=".68">THE LINE, UNROLLED</text><text x="820" y="34" text-anchor="end" font-family="IBM Plex Mono" font-weight="600" font-size="25" fill="#b23b2b" class="km"></text>
      <rect x="20" y="122" width="800" height="26" fill="#bfd0d0"/><g clip-path="url(#ck)">${G.order.flatMap(n => seg[n].map(([a, b]) => `<rect x="${X(a).toFixed(2)}" y="122" width="${Math.max(1.6, (b - a) * w).toFixed(2)}" height="26" fill="${COL[n]}"/>`)).join('')}<path d="M20,120L${d}L820,120Z" fill="#8d8069"/><path d="M${d}" fill="none" stroke="#2a2620" stroke-width="2"/></g>
      <path d="M20,122H820" stroke="#2a2620" stroke-width="2"/><g font-family="Special Elite" font-size="20" fill="#2a2620" opacity=".75"><text x="${X(.0)}" y="173">BRAZIL</text><text x="${X(.2)}" y="173" text-anchor="middle">EUROPE</text><text x="${X(.37)}" y="173" text-anchor="middle">HIMALAYAS</text><text x="${X(.583)}" y="173" text-anchor="middle">AUSTRALIA</text><text x="${X(.955)}" y="173" text-anchor="end">PERU</text></g><path class="hd" stroke="#b23b2b" stroke-width="5"/></svg>`);
    strip.style.cssText = 'left:50px;top:1132px;width:840px;height:190px'; S_.ck = strip.querySelector('.ck'); S_.hd = strip.querySelector('.hd'); S_.km = strip.querySelector('.km');
    // closing list: every country on the line
    rows = div('panel', `<div style="font:600 58px/1 'EB Garamond',serif;color:#2a2620;margin-bottom:18px">Is your country on the line?</div><div style="columns:3;column-gap:14px">${[...names].sort().map(n => `<div class="r" style="font:600 24px/40px 'IBM Plex Mono',monospace;letter-spacing:-.045em;color:#2a2620;white-space:nowrap"><i style="display:inline-block;width:17px;height:17px;margin-right:9px;background:${COL[G.order[names.indexOf(n)]]}"></i>${n}</div>`).join('')}</div>`);
    rows.style.cssText = 'left:56px;top:236px;width:860px;padding:34px 34px 24px;box-sizing:border-box'; S_.r = [...rows.querySelectorAll('.r')];
    cta_ = cta(ctx, { t0: 45.7, like: W.like + .12, follow: W.follow + .15, y: 1130 });
  },
  pre(t, ctx) {
    const U = ctx.U, a = t < 7.9, k = a ? pr(t, -.55, 2.2) : head(t), u = CT.material.uniforms, end = pr(t, 43.6, 44.6), spin = t > 3.9 && t < 8;
    u.uK.value = k; u.uH.value = a ? .15 * (1 - .75 * pr(t, 3.6, 4.4)) : U.uLH.value * 1.04 + .10 * end; u.uO.value = a ? 1 - pr(t, 4.2, 4.9) + pr(t, W.Nothing, W.Nothing + .4) * (1 - pr(t, 7.6, 8)) : pr(t, 8.1, 8.5); u.uTail.value = a || end > 0 ? 9 : .9;
    many.forEach((l, j) => { const v = pr(t, 4.0 + j * .045, 4.3 + j * .045) * (1 - pr(t, W.Nothing - .25, W.Nothing + .25)); l.visible = v > 0; l.material.opacity = .62 * v; l.rotation.y = (t - 4) * (j % 2 ? .5 : -.4); });
  },
  update(t, ctx) {
    const v = ctx.vis(t, [-1, 43.7], .3, .3), a = t < 8; card.style.display = v ? '' : 'none'; card.style.opacity = v; card.style.transform = `translateY(${(1 - out(pr(t, -.4, .1))) * -40}px) rotate(-1.2deg)`;
    if (a) { const c = t < 3.9; S_.f.textContent = c ? 'COUNTRIES ON THE LINE' : 'LINES CHECKED'; S_.n.innerHTML = c ? `${Math.round(38 * pr(t, -.3, 2.52))}` : `${Math.round(465000 * out(pr(t, 3.95, 6.7)) / 1000).toLocaleString('en-US')}<small>,000</small>`; S_.s.textContent = c ? '1 in 5 on the planet' : 'best one: 38 countries'; S_.b.style.width = (c ? 100 * pr(t, -.3, 2.52) : 100 * pr(t, 3.95, 6.7)) + '%'; }
    else { const n = count(t); S_.f.textContent = 'COUNTRIES ON THE LINE'; S_.n.innerHTML = `${n}<small>/ 38</small>`; const p = pr(t, RISE[SORT[n - 1]] ?? 0, (RISE[SORT[n - 1]] ?? 0) + .25); S_.n.style.transform = `scale(${1 + .12 * Math.sin(p * Math.PI)})`; S_.n.style.transformOrigin = '0 60%'; S_.s.textContent = n ? nm(SORT[n - 1]) : 'START'; S_.b.style.width = n / .38 + '%'; }
    const s = ctx.vis(t, [8.5, 43.6], .35, .3); strip.style.display = s ? '' : 'none'; if (s) { const k = head(t); strip.style.opacity = s; strip.style.transform = `translateY(${(1 - out(pr(t, 8.5, 8.9))) * 60}px) rotate(.5deg)`; S_.ck.setAttribute('width', k * 800); S_.hd.setAttribute('d', `M${20 + k * 800},52V152`); S_.km.textContent = fmt(k * 40030) + ' km'; }
    const r = pr(t, 44.0, 44.4); rows.style.display = r ? '' : 'none'; if (r) { rows.style.opacity = r; rows.style.transform = `translateY(${(1 - out(r)) * -50}px) rotate(-.7deg)`; S_.r.forEach((x, i) => { x.style.opacity = pr(t, 44.2 + i * .035, 44.35 + i * .035); }); }
    cta_(t);
  },
  cues: [[.2, 'riser'], [.45, 'whoosh'], [2.6, 'stamp'], [3.95, 'counter'], [4.2, 'whoosh_s'], [W.Nothing, 'stamp'], [7.7, 'whoosh'], [8.3, 'pen_long'], ...G.order.slice(3).map(n => [+(RISE[n]).toFixed(2), ['Spain', 'France', 'Croatia', 'Serbia', 'Moldova', 'Russia', 'Afghanistan', 'China', 'Thailand', 'Indonesia', 'New Zealand'].includes(n) ? 'click' : 'tape']).filter((c, i, a) => !i || c[0] - a[i - 1][0] > .18), [10.1, 'whoosh'], [W['14'], 'hit'], [27.1, 'whoosh_s'], [W.Himalayas, 'swell'], [40.4, 'whoosh'], [43.3, 'hit'], [44.0, 'card'], [W.like + .12, 'click'], [W.like + .16, 'reveal'], [W.follow + .15, 'click']].sort((a, b) => a[0] - b[0]),
};
const fmt = v => Math.round(v).toLocaleString('en-US');
