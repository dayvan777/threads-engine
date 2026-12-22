// The summit that sees the most countries. Own calculation: calc/view.c, calc/viewmask.c, stories/summit/build_geo.py, see facts.md.
import { cta } from '/engine/cta.js';
const J = u => fetch(u).then(r => r.json()), G = await J('/stories/summit/geo.json'), TM = await J('/stories/summit/timing.json');
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, sine = k => .5 - .5 * Math.cos(Math.PI * k), out = k => 1 - Math.pow(1 - k, 3), back = k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const END = 41.9, D = Math.PI / 180, W = {}; for (const l of TM.lines) for (const w of l.words) W[w.w.replace(/[^\w]/g, '')] ??= w.s;
const mono = K => { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; };
const HO = G.hoch.at, EV = G.ever.at, H7 = ['Slovenia', 'Croatia', 'Hungary', 'Slovakia', 'Czechia', 'Germany', 'Austria'], E5 = ['China', 'India', 'Nepal', 'Bangladesh', 'Bhutan'];
const COL = { Austria: '#c2432f', Slovenia: '#2f7d74', Croatia: '#d0702c', Hungary: '#7d8b36', Slovakia: '#36648b', Czechia: '#7a4a63', Germany: '#e0a52c', China: '#c2432f', India: '#d0702c', Nepal: '#36648b', Bangladesh: '#2f7d74', Bhutan: '#e0a52c' };
// the moment each country is named; bearing of the turning beam: from south, through east and north, to the west
const SAY = { Slovenia: W.Slovenia, Croatia: W.Croatia, Hungary: W.Hungary, Slovakia: W.Slovakia, Czechia: W.Czechia, Germany: W.Germany, Austria: W.Austria + 14.99 };
SAY.Austria = TM.lines[6].words[1].s; const SEVEN = TM.lines[6].words[3].s, FIVE = TM.lines[7].words.at(-1).s;
const az = n => G.hoch.far[n].az, B0 = 205, bear = mono([[12.0, B0], [14.1, 186], [W.Slovenia + .1, az('Slovenia') + 4], [W.Croatia + .3, az('Croatia') - 6], [18.4, 146], [W.Hungary + .2, az('Hungary') - 2], [W.Slovakia + .2, az('Slovakia') - 2], [22.3, 30], [W.Czechia + .3, az('Czechia') - 4], [W.Germany + .2, az('Germany') - 362], [26.0, -64], [27.6, B0 - 360]]);
const hook = t => B0 - 360 * cl((t + .25) / 3.0), hs = n => { const f = G.hoch.far[n].az, d = ((B0 - f) % 360 + 360) % 360; return -.25 + d / 120; };
const HS = Object.fromEntries(H7.map(n => [n, n === 'Austria' ? -1 : hs(n)])), EVS = [29.7, 32.5], es = n => EVS[0] + ((G.ever.far[n].az - 20 + 360) % 360) / 360 * (EVS[1] - EVS[0]);
const ES = Object.fromEntries(E5.map(n => [n, es(n)]));
const dest = ([lo, la], b, km) => { const q = km / 6371, a = b * D, s = Math.sin(la * D) * Math.cos(q) + Math.cos(la * D) * Math.sin(q) * Math.cos(a), y = Math.asin(s); return [lo + Math.atan2(Math.sin(a) * Math.sin(q) * Math.cos(la * D), Math.cos(q) - Math.sin(la * D) * s) / D, y / D]; };
let S_ = {}, card, pan, cmp, ask, pts, cta_, beams = [];
const inLook = t => sine(pr(t, 11.9, 13.6)) * (1 - sine(pr(t, 26.0, 27.5)));
const smoothB = t => { let s = 0; for (let i = -8; i <= 8; i++) s += Math.max(-66, bear(t + i * .07)); return s / 17; };
const LINES = [...H7.filter(n => n !== 'Austria').map(n => ({ from: HO, to: G.hoch.far[n].at, n, show: [SAY[n], 28.3] })), ...E5.map(n => ({ from: EV, to: G.ever.far[n].at, n, show: [ES[n], 33.6] }))];
const CP = { '#c2432f': 0, '#e0a52c': 1, '#2f7d74': 2, '#36648b': 3, '#d0702c': 4, '#7d8b36': 5, '#7a4a63': 6 };

export default {
  engine: 'relief', duration: END, fps: 60, focusY: 880, ids: true, ss: 1.5, sat: .55, outlines: '/stories/summit/outlines.json', wallTex: () => 'alp',
  level: () => 0, tex: [[0, 'alp'], [4.7, 'world'], [8.2, 'him'], [10.1, 'alp'], [28.9, 'him'], [33.9, 'alp']],
  camera: [[0, 15.0, 47.45, 900, 42, -22, .55], [3.55, 15.0, 47.55, 840, 44, 6, .55, 'lin'], [5.35, 40, 34, 14600, 4, 0, 2.2], [7.6, 60, 32, 14600, 4, 0, 2.2, 'lin'], [9.1, 87.3, 27.9, 1350, 48, -16, .62], [9.75, 87.2, 27.9, 1300, 48, -24, .62, 'lin'],
    [11.6, 15.14, 47.6, 560, 50, -95, .32, 'fly'], [12.9, 15.14, 47.6, 520, 50, -120, .32, 'lin'], [25.9, 15.0, 47.6, 1150, 36, -12, .66], [28.3, 15.0, 47.7, 1080, 38, 2, .66, 'lin'], [29.7, 87.6, 27.6, 1240, 46, -8, .6, 'fly'], [33.5, 87.6, 27.3, 1160, 46, 10, .6, 'lin'], [35.0, 14.6, 48.3, 1500, 36, -10, .8, 'fly'], [END, 14.6, 48.5, 1380, 38, 14, .8, 'lin']],
  cameraFn(t, c) {
    const w = inLook(t); if (w <= 0) return null; const b = smoothB(t), hd = b > 180 ? b - 360 : b, wd = lerp(440, 400, pr(t, 13, 18)), p = dest(HO, b, 82), v = ([lo, la]) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)], A = v([c.lon, c.lat]), Q = v(p), q = A.map((x, i) => lerp(x, Q[i], w));
    // the picture turns the short way round when it leaves and comes back to the plain camera
    const from = t < 20 ? c.head + 360 * Math.round((b - c.head) / 360) : c.head + 360 * Math.round((b - c.head) / 360);
    return { lon: Math.atan2(q[1], q[0]) / D, lat: Math.atan2(q[2], Math.hypot(q[0], q[1])) / D, w: Math.exp(lerp(Math.log(c.w), Math.log(wd), w)), pitch: lerp(c.pitch, 53, w), head: lerp(from, b, w), rel: lerp(c.rel, .25, w) };
  },
  shakes: [[SEVEN, 7], [FIVE, 6]],
  focus: t => 880 + 60 * inLook(t) + 110 * sine(pr(t, 33.6, 35)) - 60 * sine(pr(t, 37.1, 37.8)),
  liftKm: (t, c) => c.w * .020,
  paint(t, set) {
    for (const n of H7) {
      if (t < 4.8) { const k = back(pr(t, HS[n], HS[n] + .4)) * (1 - pr(t, 4.2, 4.7)); if (k > 0) set(n, COL[n], .84 * cl(k * 1.5), Math.min(1, k)); }
      else if (t > 11.5 && t < 28.9) { const a = n === 'Austria' ? pr(t, SAY[n], SAY[n] + .3) : pr(t, SAY[n], SAY[n] + .35), i = H7.indexOf(n), u = back(pr(t, 26.35 + i * .10, 26.8 + i * .10)); if (a > 0) set(n, COL[n], (.62 + .22 * cl(u)) * a, Math.min(1, u)); }
      else if (t > 33.4) { const i = H7.indexOf(n), u = back(pr(t, W.Small - .2 + i * .09, W.Small + .25 + i * .09)); set(n, COL[n], .84 * cl(pr(t, 33.9, 34.6)), Math.min(1, u)); }
    }
    if (t > 28.5 && t < 34.6) for (const n of E5) { const a = pr(t, ES[n], ES[n] + .35); if (a > 0) set(n, COL[n], .6 * a, 0); }
  },
  routes: [], labels: [],
  pins: [
    { text: 'THIS MOUNTAIN', at: HO, cls: 'dark', len: 150, shift: -50, show: [.05, 3.9] },
    { text: 'EVEREST', at: EV, cls: 'dark', len: 130, shift: -50, show: [9.1, 10.0] },
    { text: 'HOCHSCHWAB', at: HO, cls: 'dark', len: 170, shift: -50, show: [W.Hochschwab + .35, 13.4] },
    { text: '', at: HO, len: 0, show: [13.2, 28.4] },
    { text: 'EVEREST', at: EV, cls: 'dark', len: 120, shift: -50, show: [29.3, 33.5] },
    { text: 'HOCHSCHWAB', at: HO, cls: 'dark', len: 120, shift: -50, show: [35.0, 39.3] },
    ...H7.filter(n => n !== 'Austria').map((n, i, a) => ({ text: `${n.toUpperCase()} <em>${G.hoch.far[n].km} km</em>`, at: G.hoch.far[n].at, cls: 'c' + CP[COL[n]], len: n === 'Slovakia' ? 34 : 100, shift: -50, rot: i % 2 ? 2 : -2, show: [SAY[n], a[i + 1] ? SAY[a[i + 1]] - .12 : 26.0] })),
    ...H7.map((n, i) => ({ text: n.toUpperCase(), at: { Austria: [13.6, 47.35], Slovenia: [14.8, 46.1], Croatia: [16.0, 45.3], Hungary: [19.2, 47.1], Slovakia: [19.4, 48.7], Czechia: [15.3, 49.8], Germany: [11.6, 49.6] }[n], raised: true, cls: 'sm c' + CP[COL[n]], len: 44, shift: -50, rot: i % 2 ? 1.5 : -1.5, show: [26.7 + i * .1, 28.35] })),
    ...E5.map((n, i) => ({ text: `${n.toUpperCase()} <em>${G.ever.far[n].km} km</em>`, at: G.ever.far[n].at, cls: 'c' + CP[COL[n]], len: n === 'Bhutan' ? 40 : 90, shift: -50, rot: i % 2 ? 2 : -2, show: [ES[n], 33.5] })),
  ],
  tags: [
    { text: '7 COUNTRIES', screen: [90, 1250], cls: 'red xl', rot: -3, show: [2.8, 4.0] },
    { text: 'NOTHING BEATS IT', screen: [90, 1262], cls: 'dark xl', rot: 1.5, show: [W.Nothing, 8.0] },
    { text: 'NOT HERE', screen: [90, 1250], cls: 'red xl', rot: -3, show: [W.Himalayas - .1, 10.05] },
    { text: 'ONLY 5', screen: [90, 1250], cls: 'red xl', rot: -3, show: [FIVE, 33.75] },
  ],
  cards: [],
  async init3(ctx) {
    const { THREE, scene, U, vec, div } = ctx;
    const P = [], K = []; G.peaks.forEach(([lo, la], i) => { const v = vec(lo, la); P.push(v.x, v.y, v.z); K.push((i * .618034) % 1); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1));
    pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 }, uO: { value: 1 }, uSS: U.uSS, uEye: U.uEye },
      vertexShader: 'attribute float k; uniform float uK, uSS; uniform vec3 uEye; varying float vA; void main() { float n = clamp((uK - k) * 14., 0., 1.); vec3 p = position * 1.022; vA = n * smoothstep(.02, .12, dot(position, normalize(uEye - position))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = (5.5 + 9. * (1. - n)) * uSS; }',
      fragmentShader: 'uniform float uO; varying float vA; void main() { float r = length(gl_PointCoord - .5); if (r > .5 || vA < .01) discard; gl_FragColor = vec4(mix(vec3(.76, .19, .12), vec3(1., .95, .86), smoothstep(.30, .36, r)), vA * uO * smoothstep(.5, .45, r)); }' })); pts.frustumCulled = false; pts.renderOrder = 8; pts.visible = false; scene.add(pts);
    for (const l of LINES) { const mk = (c, w) => { const m = new ctx.Line2(new ctx.LineGeometry(), new ctx.LineMaterial({ color: c, linewidth: w, transparent: true, depthTest: false, depthWrite: false })); m.material.resolution.set(1080, 1920); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m); return m; }; beams.push({ ...l, a: mk('#fbf3e4', 10), b: mk(COL[l.n], 5) }); }
    card = div('level', '<div class="fig"></div><div class="n"></div><div class="s"></div><div class="bar"><i></i></div>'); S_.f = card.querySelector('.fig'); S_.n = card.querySelector('.n'); S_.s = card.querySelector('.s'); S_.b = card.querySelector('.bar i');
    // the real skyline: highest visible point in every direction, coloured by the country it belongs to
    const sk = G.hoch.sky, N = sk.length, PX = 11, X = i => i / N * 360 * PX, Y = a => 148 - 98 * Math.pow(Math.max(0, a + 1.42) / 1.42, .62), top = sk.map(r => Object.entries(r).reduce((a, b) => (b[1] > a[1] ? b : a))); let body = '';
    for (let c = -1; c < 2; c++) { let i = 0; const o = c * 360 * PX; while (i < N) { let j = i; while (j < N && top[j][0] === top[i][0]) j++; if (top[i][0] !== 'Austria') body += `<path d="M${(o + X(i)).toFixed(1)},150L${Array.from({ length: j - i + 1 }, (_, q) => `${(o + X(i + q)).toFixed(1)},${Y(top[(i + q) % N][1]).toFixed(1)}`).join('L')}L${(o + X(j)).toFixed(1)},150Z" fill="${COL[top[i][0]]}"/>`; i = j; }
      body += `<path d="M${o},150L${sk.map((r, q) => `${(o + X(q)).toFixed(1)},${Y(Math.max(-1.42, r.Austria ?? -1.42)).toFixed(1)}`).join('L')}L${o + 360 * PX},150Z" fill="#8d8069"/><path d="M${sk.map((r, q) => `${(o + X(q)).toFixed(1)},${Y(top[q][1]).toFixed(1)}`).join('L')}" fill="none" stroke="#2a2620" stroke-width="2.4"/>`;
      for (const [q, l] of [[0, 'NORTH'], [45, 'NE'], [90, 'EAST'], [135, 'SE'], [180, 'SOUTH'], [225, 'SW'], [270, 'WEST'], [315, 'NW']]) body += `<path d="M${o + q * PX},150v10" stroke="#2a2620" stroke-width="3"/><text x="${o + q * PX}" y="182" text-anchor="middle">${l}</text>`; }
    pan = div('panel', `<svg width="840" height="196" viewBox="0 0 840 196"><defs><clipPath id="cp"><rect x="18" y="0" width="804" height="196"/></clipPath></defs><text x="20" y="33" font-family="Special Elite" font-size="23" fill="#2a2620" opacity=".68">THE REAL SKYLINE FROM THE TOP</text><text class="who" x="820" y="34" text-anchor="end" font-family="IBM Plex Mono" font-weight="600" font-size="26"></text><g clip-path="url(#cp)"><g class="mv" font-family="Special Elite" font-size="21" fill="#2a2620">${body}</g></g><path d="M420,46V150" stroke="#b23b2b" stroke-width="4" stroke-dasharray="7 6"/><path d="M411,40h18l-9,13Z" fill="#b23b2b"/></svg>`);
    pan.style.cssText = 'left:50px;top:1128px;width:840px;height:196px'; S_.mv = pan.querySelector('.mv'); S_.who = pan.querySelector('.who'); S_.top = top;
    // height against countries
    const mt = (x, h, w, s) => { const p = [[-1, 0], [-.72, .24], [-.6, .22], [-.34, .62], [-.22, .58], [0, 1], [.16, .74], [.3, .7], [.52, .36], [.66, .33], [1, 0]]; return `<path d="M${p.map(([a, b]) => `${(x + a * w).toFixed(1)},${(372 - b * h).toFixed(1)}`).join('L')}Z" fill="${s}" stroke="#2a2620" stroke-width="4" stroke-linejoin="round"/>`; };
    cmp = div('panel', `<svg width="860" height="452" viewBox="0 0 860 452"><g font-family="Special Elite" font-size="27" fill="#2a2620"><g class="m1">${mt(215, 72, 120, '#c2432f')}</g><g class="m2">${mt(630, 280, 190, '#8d8069')}<path d="M630,92L${630 - .22 * 190 * .62},${372 - 280 * .83}L${630 - 8},${372 - 280 * .80}L${630 + 14},${372 - 280 * .84}L${630 + .16 * 190},${372 - 280 * .74}Z" fill="#fbf6ea"/></g><path d="M40,372H820" stroke="#2a2620" stroke-width="4"/><text x="215" y="408" text-anchor="middle">HOCHSCHWAB</text><text x="215" y="438" text-anchor="middle" opacity=".65" font-size="24">2,277 m</text><text x="630" y="408" text-anchor="middle">EVEREST</text><text x="630" y="438" text-anchor="middle" opacity=".65" font-size="24">8,849 m</text></g>
      <g font-family="EB Garamond" font-weight="600" fill="#b23b2b" text-anchor="middle"><text class="a7" x="215" y="268" font-size="190">7</text><text x="215" y="128" font-family="Special Elite" font-weight="400" font-size="25" fill="#2a2620" opacity=".7">COUNTRIES IN VIEW</text><text class="a5" x="452" y="268" font-size="190" fill="#2a2620">5</text></g><text class="l7" x="215" y="292" text-anchor="middle" font-family="Special Elite" font-size="0"></text></svg>`);
    cmp.style.cssText = 'left:56px;top:236px;width:860px;height:452px'; S_.m1 = cmp.querySelector('.m1'); S_.m2 = cmp.querySelector('.m2'); S_.a7 = cmp.querySelector('.a7'); S_.a5 = cmp.querySelector('.a5');
    ask = div('panel', `<div style="font:600 62px/1.02 'EB Garamond',serif;color:#2a2620">How many countries have you<br>seen from one spot?</div><div style="display:flex;gap:12px;margin-top:26px">${[1, 2, 3, 4, 5, 6, 7].map(i => `<div class="q" style="width:100px;height:112px;display:flex;align-items:center;justify-content:center;font:600 78px/1 'EB Garamond',serif;font-variant-numeric:lining-nums;border:4px solid #2a2620;box-sizing:border-box">${i}</div>`).join('')}</div><div style="display:flex;justify-content:space-between;margin-top:14px;font:26px 'Special Elite',monospace;color:rgba(42,38,32,.7)"><span>&nbsp;</span><span class="r7" style="color:#b23b2b">Hochschwab</span></div>`);
    ask.style.cssText = 'left:56px;top:236px;width:860px;padding:34px 40px 26px;box-sizing:border-box'; S_.q = [...ask.querySelectorAll('.q')];
    cta_ = cta(ctx, { t0: 39.35, like: W.Like + .1, follow: W.follow + .15, y: 1130 });
  },
  pre(t, ctx) {
    const U = ctx.U, k = pr(t, 4.3, 6.75), sv = pr(t, 4.3, 4.6) * (1 - pr(t, 7.6, 8.1)); pts.visible = sv > 0; pts.material.uniforms.uK.value = k * 1.08; pts.material.uniforms.uO.value = sv;
    let x = 0, p = HO, a = B0, d = -1, sw = 0, bm = 0;
    if (t < 4.3) { x = .5 * (1 - pr(t, 3.7, 4.2)); sw = B0 - hook(t); bm = 1.6 * (1 - pr(t, 2.75, 3.1)); }
    else if (t > 11.6 && t < 29) { x = .52 * sine(pr(t, 11.8, 12.8)) * (1 - pr(t, 26.1, 26.8)); sw = B0 - bear(t); bm = 1.5 * pr(t, 12, 12.6) * (1 - pr(t, 26, 26.6)); }
    else if (t > 29.2 && t < 34) { x = .62 * pr(t, 29.4, 29.9) * (1 - pr(t, 33.4, 33.9)); p = EV; a = 20; d = 1; sw = 360 * pr(t, EVS[0], EVS[1]); bm = 1.6 * pr(t, 29.5, 29.8) * (1 - pr(t, 32.4, 32.8)); }
    U.uSee.value.set(x, Math.min(sw * D, 6.2831), bm, (p === EV ? 470 : 300) / 6371); U.uSeeP.value.copy(ctx.vec(...p)); U.uSeeA.value.set(a * D, d);
    for (const l of beams) { const v = pr(t, l.show[0], l.show[0] + .1) * (1 - pr(t, l.show[1] - .3, l.show[1])), k = out(pr(t, l.show[0], l.show[0] + .45)); for (const m of [l.a, l.b]) m.visible = v > 0; if (!v) continue;
      const A = ctx.surf(l.from[0], l.from[1], 0, .0006), B = ctx.surf(l.to[0], l.to[1], 0, .0006), dim = t > l.show[0] + 2.2 && t < 26 && l.from === HO ? .45 : 1, E = A.clone().lerp(B, k); for (const m of [l.a, l.b]) { m.geometry.setPositions([A.x, A.y, A.z, E.x, E.y, E.z]); m.material.opacity = v * dim; } }
  },
  update(t, ctx) {
    const v = Math.max(ctx.vis(t, [-1, 8.0], .3, .3), ctx.vis(t, [12.6, 33.65], .3, .2)); card.style.display = v ? '' : 'none'; card.style.opacity = v;
    if (v) { let f = 'COUNTRIES IN VIEW', n, s, b, pt = -9;
      if (t < 4.1) { const c = H7.filter(q => t >= HS[q]); n = c.length; s = 'from one summit'; b = n / 7; pt = Math.max(...c.map(q => HS[q])); }
      else if (t < 8.2) { const k = out(pr(t, 4.2, 6.7)); f = 'PEAKS TESTED'; n = Math.round(59763 * k).toLocaleString('en-US'); s = 'best one: 7 countries'; b = k; }
      else if (t < 29.2) { const c = H7.filter(q => t >= SAY[q]).sort((a, q) => SAY[a] - SAY[q]), l = c.at(-1); n = c.length; s = l ? (l === 'Austria' ? 'Austria' : `${l} · ${G.hoch.far[l].km} km`) : 'turning south'; b = n / 7; pt = l ? SAY[l] : -9; }
      else { const c = E5.filter(q => t >= ES[q]).sort((a, q) => ES[a] - ES[q]), l = c.at(-1); f = 'EVEREST, 8,849 M'; n = c.length; s = l ? `${l} · ${G.ever.far[l].km} km` : 'looking around'; b = n / 7; pt = l ? ES[l] : -9; }
      S_.f.textContent = f; S_.n.textContent = n; S_.s.textContent = s; S_.b.style.width = b * 100 + '%'; S_.n.style.transformOrigin = '0 60%'; S_.n.style.transform = `scale(${1 + .14 * Math.sin(pr(t, pt, pt + .25) * Math.PI)})`; card.style.transform = `translateY(${(1 - out(Math.max(pr(t, -.4, .1) * (t < 9), pr(t, 12.6, 13)))) * -40}px) rotate(-1.2deg)`; }
    const s = ctx.vis(t, [12.7, 26.2], .35, .3); pan.style.display = s ? '' : 'none'; if (s) { const b = bear(t), q = ((b % 360) + 360) % 360, last = H7.filter(n => t >= SAY[n] - .1).sort((a, b) => SAY[a] - SAY[b]).at(-1), near = i => S_.top[(Math.round(q * 4) + i + 1440) % 1440][0], w = last && last !== 'Austria' && Array.from({ length: 97 }, (_, i) => near(i - 48)).includes(last) ? last : near(0); pan.style.opacity = s; pan.style.transform = `translateY(${(1 - out(pr(t, 12.7, 13.1))) * 60}px) rotate(.5deg)`; S_.mv.setAttribute('transform', `translate(${(420 - q * 11).toFixed(2)},0)`); S_.who.textContent = w.toUpperCase(); S_.who.setAttribute('fill', w === 'Austria' ? '#6d6350' : COL[w]); }
    const c = ctx.vis(t, [33.55, 37.45], .3, .25); cmp.style.display = c ? '' : 'none'; if (c) { cmp.style.opacity = c; cmp.style.transform = `translateY(${(1 - out(pr(t, 33.55, 33.95))) * -50}px) rotate(-.8deg)`; const g = (e, a, y) => { const k = back(pr(t, a, a + .5)); e.setAttribute('transform', `translate(0,${372 * (1 - k)}) scale(1,${Math.max(.001, k)})`); }; g(S_.m2, 33.7); g(S_.m1, 34.1); S_.a5.setAttribute('opacity', pr(t, 34.3, 34.5)); S_.a7.setAttribute('opacity', pr(t, W.Small - .05, W.Small + .15)); }
    const a = pr(t, 37.35, 37.75); ask.style.display = a ? '' : 'none'; if (a) { ask.style.opacity = a; ask.style.transform = `translateY(${(1 - out(a)) * -50}px) rotate(-.7deg)`; S_.q.forEach((e, i) => { const k = pr(t, 37.7 + i * .17, 37.95 + i * .17); e.style.background = k ? (i === 6 ? '#b23b2b' : ['#e9dcb8', '#e8d194', '#e6c670', '#e3ba4e', '#e0a52c', '#d0702c'][i]) : 'transparent'; e.style.color = k && i > 4 ? '#fbf3e4' : '#2a2620'; e.style.transform = `scale(${1 + .16 * Math.sin(k * Math.PI)})`; }); }
    cta_(t);
  },
  cues: [[.05, 'riser'], ...H7.slice(0, 6).map(n => [+HS[n].toFixed(2), 'click']), [2.8, 'stamp'], [4.1, 'whoosh'], [4.4, 'counter'], [W.Nothing, 'stamp'], [8.0, 'whoosh_s'], [W.Himalayas - .1, 'stamp'], [9.9, 'whoosh'], [W.Hochschwab + .35, 'hit'], [12.7, 'card'], ...['Slovenia', 'Croatia', 'Hungary', 'Slovakia', 'Czechia', 'Germany'].map(n => [+SAY[n].toFixed(2), 'reveal']), [18.9, 'whoosh_s'], [22.2, 'whoosh_s'], [24.3, 'whoosh_s'], [26.35, 'swell'], [SEVEN, 'hit'], [28.4, 'whoosh'], ...E5.map(n => [+ES[n].toFixed(2), 'click']), [FIVE, 'stamp'], [33.6, 'card'], [33.95, 'whoosh_s'], [W.Small, 'reveal'], [37.35, 'card'], [37.7, 'counter'], [W.Like + .1, 'click'], [W.follow + .15, 'click']].sort((a, b) => a[0] - b[0]),
};
