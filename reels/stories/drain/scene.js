// How much ocean do you have to drain to walk from London to New York? Own calculation (reels/calc/drain.py, drain_direct.py,
// drain_route.py, drain_check15.py) on ETOPO 2022 (NOAA NCEI): two places connect at the highest sea level at which an unbroken
// strip of ground at or above that level joins them (8-connected cells, 60 arc-seconds, wrapping at 180 degrees).
// - England-France -35 m (15" tiles; the coarser 60" grid says -30).
// - Chukotka-Alaska -45 m in ETOPO; papers put the Bering sill at 50-53 m, so the reel says "around fifty". That joins London and New York.
// - 50 m is 1.33% of the ocean's volume (1,337.6 million km3 here); the walk is about 15,600-16,000 km.
// - With the Bering way shut, London-New York needs -829 m (Faroe Bank Channel); then Faroe-Iceland -497, Iceland-Greenland -609, Greenland-Canada -225.
// - Australia-Asia -1,344 m; Antarctica -3,346 m (77% of the water gone); Hawaii -5,196 m (98.5% gone). Gibraltar -283.
// Not modelled: the seabed rising without the water's weight, water trapped in basins. Heights are drawn as sign(h)*|h|^0.6.
const D = await fetch('/stories/drain/routes.json').then(r => r.json());
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, sine = k => .5 - .5 * Math.cos(Math.PI * k), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), out = k => 1 - Math.pow(1 - k, 3);
const END = 51.4, fmt = v => Math.round(v).toLocaleString('en-US');
const LON = [-0.13, 51.51], NYC = [-73.95, 40.75], PAR = [2.35, 48.86], PLUG = [-41, 38];

// sea level, eased in the drawn (compressed) scale so the shoreline moves evenly
const LV = [[7.95, 0], [9.2, 8], [11.0, 35], [13.6, 35], [14.9, 50], [28.9, 50], [31.1, 829], [34.3, 829], [36.2, 1344], [36.7, 1344], [38.9, 3346], [44.0, 3346], [46.5, 5196], [48.1, 5196], [50.9, 0], [60, 0]];
const level = t => { let i = 0; while (i < LV.length - 1 && t > LV[i + 1][0]) i++; if (t <= LV[0][0]) return 0; const a = LV[i], b = LV[i + 1]; return -Math.pow(lerp(a[1] ** .6, b[1] ** .6, sine(pr(t, a[0], b[0]))), 1 / .6); };
const gone = L => { const c = D.curve; let i = 1; while (i < c.length - 1 && c[i][0] > L) i++; return lerp(c[i - 1][1], c[i][1], cl((L - c[i - 1][0]) / (c[i][0] - c[i - 1][0]))); };

const kLong = t => (t < 22.2 ? .40 * pr(t, 17.0, 22.2) : t < 26.2 ? .40 + .40 * pr(t, 22.2, 26.2) : .80 + .20 * sine(pr(t, 26.2, 27.4)));
const kDirect = t => sine(pr(t, 30.9, 33.9));
const walkPar = [LON, [0.5, 51.35], [1.1, 51.15], [1.55, 50.98], [1.85, 50.75], [2.0, 50.2], [2.2, 49.5], PAR];

let G = null;   // overlay widgets
const FS = 5600 ** .6, gy = m => 30 + 690 * (Math.pow(m, .6) / FS);
const STOPS = [[35, 'PARIS'], [50, 'NEW YORK'], [829, 'STRAIGHT ACROSS'], [1344, 'AUSTRALIA'], [3346, 'ANTARCTICA'], [5196, 'HAWAII']];
const init = ({ div }) => {
  G = { level: div('level', '<div class="fig">SEA LEVEL</div><div class="n"></div><div class="s"></div><div class="bar"><i></i></div>') };
  G.n = G.level.querySelector('.n'); G.s = G.level.querySelector('.s'); G.bar = G.level.querySelector('.bar i');
  // the sounding tube on the right
  G.tube = div('', `<svg width="250" height="760" viewBox="-190 0 250 760" style="overflow:visible;filter:drop-shadow(0 6px 10px rgba(30,24,12,.35))">
    <rect x="-6" y="16" width="52" height="720" rx="26" fill="#f4f0e6" stroke="#2a2620" stroke-width="4"/><clipPath id="tb"><rect x="0" y="22" width="40" height="708" rx="20"/></clipPath>
    <g clip-path="url(#tb)"><rect x="0" y="22" width="40" height="720" fill="#dca933"/><rect class="w" x="0" y="30" width="40" height="720" fill="#1f5474"/><path class="wv" fill="#8fbcc0"/></g>
    ${[0, 100, 500, 1000, 2000, 3000, 4000, 5000].map(m => `<path d="M30,${gy(m)}h16" stroke="#2a2620" stroke-width="3"/>`).join('')}
    ${STOPS.map(([m, n], i) => { const y = gy(m) + [-17, 18, 0, 0, 0, 0][i]; return `<g class="st" opacity="0"><path d="M-10,${y}L4,${gy(m)}" stroke="#2a2620" stroke-width="3"/><rect x="${-22 - n.length * 15.6}" y="${y - 17}" width="${n.length * 15.6 + 14}" height="33" fill="${i === 1 ? '#b23b2b' : '#f4f0e6'}"/><text x="-15" y="${y + 8}" text-anchor="end" font-family="Special Elite" font-size="25" fill="${i === 1 ? '#f6efe2' : '#2a2620'}">${n}</text></g>`; }).join('')}</svg>`);
  G.tube.style.cssText = 'position:absolute;left:762px;top:236px'; G.w = G.tube.querySelector('.w'); G.wv = G.tube.querySelector('.wv'); G.st = [...G.tube.querySelectorAll('.st')];
  // the plug, on its chain
  let links = ''; for (let i = 0; i < 44; i++) links += i % 2 ? `<rect x="-4" y="${-70 - i * 26}" width="8" height="30" rx="4" fill="#8b8578" stroke="#2a2620" stroke-width="3"/>` : `<ellipse cx="0" cy="${-55 - i * 26}" rx="12" ry="17" fill="none" stroke="#2a2620" stroke-width="10"/><ellipse cx="0" cy="${-55 - i * 26}" rx="12" ry="17" fill="none" stroke="#b5ae9e" stroke-width="5"/>`;
  G.plug = div('', `<svg width="10" height="10" style="overflow:visible;filter:drop-shadow(0 16px 12px rgba(10,20,30,.45))">${links}<circle cx="0" cy="-34" r="15" fill="none" stroke="#2a2620" stroke-width="12"/><circle cx="0" cy="-34" r="15" fill="none" stroke="#b5ae9e" stroke-width="6"/>
    <path d="M-86,0C-86,-26 86,-26 86,0L62,70C62,88 -62,88 -62,70Z" fill="#2f2b26" stroke="#1b1814" stroke-width="4"/><ellipse cx="0" cy="-2" rx="86" ry="25" fill="#b23b2b" stroke="#2a2620" stroke-width="4"/><ellipse cx="0" cy="-6" rx="56" ry="14" fill="#cf5a45"/></svg>`); G.plug.style.cssText = 'position:absolute;width:0;height:0';
  // cross-section of the walk straight over the Atlantic
  const P = D.profile, n = P.length - 1, X = i => 30 + i / n * 770, Y = h => 92 - (h > 0 ? Math.min(h, 2600) * .021 : h * .125), pts = P.map((h, i) => `${X(i).toFixed(1)},${Y(h).toFixed(1)}`).join('L');
  G.X = X; G.Y = Y; G.prof = div('panel', `<svg width="830" height="236" viewBox="0 0 830 236"><clipPath id="pc"><rect x="30" y="20" width="770" height="190"/></clipPath><g clip-path="url(#pc)"><rect class="sea" x="30" width="770" height="220" fill="#2b6078"/><path d="M30,240L${pts}L800,240Z" fill="#dca933"/><path d="M${pts}" fill="none" stroke="#2a2620" stroke-width="3"/></g>
    <path d="M30,92H800" stroke="#2a2620" stroke-width="2" stroke-dasharray="4 7" opacity=".6"/><path class="done" fill="none" stroke="#b23b2b" stroke-width="7" stroke-linejoin="round"/><circle class="dot" r="10" fill="#b23b2b" stroke="#f6efe2" stroke-width="4"/>
    <g font-family="Special Elite" font-size="22" fill="#2a2620"><text x="34" y="226">LONDON</text><text x="257" y="226" text-anchor="middle">ICELAND</text><text x="376" y="226" text-anchor="middle">GREENLAND</text><text x="796" y="226" text-anchor="end">NEW YORK</text></g></svg>`); G.prof.style.cssText = 'left:56px;top:1086px;width:830px;height:236px';
  G.psea = G.prof.querySelector('.sea'); G.pd = G.prof.querySelector('.done'); G.pdot = G.prof.querySelector('.dot');
  // closing ladder
  G.lad = div('panel', `<div style="font:28px 'Special Elite',monospace;letter-spacing:.08em;color:rgba(42,38,32,.6);margin-bottom:16px">DRAIN THIS MUCH, WALK THERE</div>` + [['PARIS', '35 m'], ['NEW YORK', '50 m'], ['STRAIGHT ACROSS', '829 m'], ['AUSTRALIA', '1,344 m'], ['ANTARCTICA', '3,346 m'], ['HAWAII', '5,196 m']].map(([a, b], i) => `<div class="r" style="display:flex;align-items:baseline;height:76px;font:600 46px 'IBM Plex Mono',monospace;letter-spacing:-.02em;color:${i === 1 ? '#b23b2b' : '#2a2620'}"><span>${a}</span><span style="flex:1;margin:0 14px;border-bottom:4px dotted rgba(42,38,32,.35)"></span><span>${b}</span></div>`).join(''));
  G.lad.style.cssText = 'left:90px;top:250px;width:800px;padding:38px 44px 18px'; G.rows = [...G.lad.querySelectorAll('.r')];
};

const pin = (text, at, show, o = {}) => ({ text, at, show, ...o });
export default {
  engine: 'relief', duration: END, fps: 60, focusY: 860, level,
  tex: [[0, 'atlantic'], [9.0, 'channel'], [13.2, 'bering'], [17.6, 'world'], [28.3, 'atlantic'], [34.5, 'world'], [41.9, 'hawaii'], [47.9, 'atlantic']],
  camera: [
    [0, -35, 46.5, 7000, 44, -10, 1.9],
    [4.1, -35, 47, 6700, 48, -14, 1.9, 'lin'],
    [6.6, -38, 40, 4300, 54, -6, 2.6],
    [9.0, -39, 39, 4000, 52, 2, 2.6, 'lin'],
    [10.5, 1.2, 50.7, 800, 38, -16, 1.0, 'fly'],
    [12.75, 1.3, 50.45, 720, 42, -24, 1.0, 'lin'],
    [14.15, -169.3, 65.7, 1500, 46, 6, 1.15, 'fly'],
    [16.3, -169.3, 65.6, 1380, 50, 14, 1.15, 'lin'],
    [18.2, -36, 77, 13300, 0, 0, 2.6, 'fly'],
    [27.5, -36, 71, 12900, 8, 0, 2.6, 'lin'],
    [29.3, -33, 53.5, 7000, 44, -4, 1.9, 'fly'],
    [34.1, -35, 53.5, 6700, 47, -8, 1.9, 'lin'],
    [35.6, 127, -13, 7600, 28, 0, 2.2, 'fly'],
    [36.8, 126, -14, 7300, 30, 4, 2.2, 'lin'],
    [39.0, 292, -58, 9000, 24, 0, 2.4],
    [39.6, 290, -54, 9400, 24, 0, 2.4, 'lin'],
    [41.6, 215, 12, 14500, 0, 0, 2.6],
    [43.1, 202.9, 20.1, 1500, 44, -24, .85],
    [47.4, 203.0, 20.2, 1250, 50, -50, .85, 'lin'],
    [49.4, -35, 40, 13500, 10, -10, 2.4, 'fly'],
    [END, -35, 46.5, 7000, 44, -10, 1.9],
  ],
  cameraFn(t, c, { routeAt, routes }) {   // walk behind the traveller through Siberia and Alaska
    const w = sine(pr(t, 21.8, 23.4)) * (1 - sine(pr(t, 25.9, 27.3))); if (w <= 0) return null;
    const r = routes[0], k = kLong(t), p = routeAt(r, k), a = routeAt(r, cl(k - .05)), b = routeAt(r, cl(k + .05)), R = Math.PI / 180;
    const br = Math.atan2(Math.sin((b[0] - a[0]) * R) * Math.cos(b[1] * R), Math.cos(a[1] * R) * Math.sin(b[1] * R) - Math.sin(a[1] * R) * Math.cos(b[1] * R) * Math.cos((b[0] - a[0]) * R)) / R * (1 - sine(pr(t, 24.5, 26.9)));   // swings back to north-up before pulling out
    const v = ([lo, la]) => [Math.cos(la * R) * Math.cos(lo * R), Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R)], A = v([c.lon, c.lat]), B = v(p), q = A.map((x, i) => lerp(x, B[i], w));
    // heading is blended as a direction in space, not as an angle: north swings round fast this close to the pole
    const lon = Math.atan2(q[1], q[0]) / R, lat = Math.atan2(q[2], Math.hypot(q[0], q[1])) / R, dl = (lon - p[0]) * R;
    const N = [-Math.sin(p[1] * R) * Math.cos(p[0] * R), -Math.sin(p[1] * R) * Math.sin(p[0] * R), Math.cos(p[1] * R)], Ea = [-Math.sin(p[0] * R), Math.cos(p[0] * R), 0], dir = N.map((x, i) => x * Math.cos(br * R) + Ea[i] * Math.sin(br * R));
    const N0 = [-Math.sin(c.lat * R) * Math.cos(c.lon * R), -Math.sin(c.lat * R) * Math.sin(c.lon * R), Math.cos(c.lat * R)], m = N0.map((x, i) => lerp(x, dir[i], w));
    const n2 = [-Math.sin(lat * R) * Math.cos(lon * R), -Math.sin(lat * R) * Math.sin(lon * R), Math.cos(lat * R)], e2 = [-Math.sin(lon * R), Math.cos(lon * R), 0], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
    return { lon, lat, w: Math.exp(lerp(Math.log(c.w), Math.log(4600), w)), pitch: lerp(c.pitch, 50, w), head: Math.atan2(dot(m, e2), dot(m, n2)) / R, rel: lerp(c.rel, 1.9, w) };
  },
  shakes: [[8.0, 9], [14.95, 8], [31.15, 6], [38.95, 7], [46.5, 8]],
  glow: t => .9 * pr(t, 39.2, 39.8) * (1 - pr(t, 41.0, 41.9)) + .8 * Math.max(0, 1 - Math.abs(t - 15.1) / .5),
  routes: [
    { pts: D.long.pts, show: [16.9, 28.3], k: kLong, planTo: t => 0 },
    { pts: D.direct.pts, show: [29.9, 34.4], k: kDirect },
    { pts: walkPar, show: [10.9, 13.1], k: t => sine(pr(t, 11.1, 12.3)), planTo: t => 0, width: 10 },
    { pts: D.direct.pts, show: [-1, 4.6], k: () => 0, planTo: t => 1 },
    { pts: D.direct.pts, show: [50.3, 60], k: () => 0, planTo: t => 1 },
  ],
  labels: [
    { text: 'ATLANTIC OCEAN', at: [-38, 33], cls: 'sea', size: 44, show: [-1, 4.4] }, { text: 'ATLANTIC OCEAN', at: [-38, 33], cls: 'sea', size: 44, show: [50.5, 60] },
    { text: 'FRANCE', at: [4.6, 48.6], size: 38, show: [10.2, 12.9] }, { text: 'NEW LAND', at: [3.0, 52.05], size: 28, show: [11.0, 12.9] },
    { text: 'SIBERIA', at: [105, 60], size: 34, show: [18.6, 26.0] }, { text: 'CANADA', at: [-105, 60], size: 34, show: [18.6, 28.0] }, { text: 'GREENLAND', at: [-42, 73], size: 26, show: [18.6, 22.4] },
    { text: 'ASIA', at: [104, 16], size: 34, show: [35.4, 37.4] },
  ],
  pins: [
    pin('LONDON', LON, [-1, 4.7], { len: 130, shift: -70 }), pin('NEW YORK', NYC, [-1, 4.7], { len: 130, shift: -20 }),
    pin('LONDON', LON, [50.4, 60], { len: 130, shift: -70 }), pin('NEW YORK', NYC, [50.4, 60], { len: 130, shift: -20 }),
    pin('LONDON', LON, [10.3, 13.0], { len: 120, shift: -60 }), pin('PARIS', PAR, [11.9, 13.0], { len: 120, cls: 'red' }),
    pin('ASIA', [-171.2, 66.3], [14.3, 16.8], { len: 150, shift: -60 }), pin('AMERICA', [-165.2, 65.3], [14.6, 16.8], { len: 150, shift: -10 }),
    pin('LONDON', LON, [17.0, 28.1], { len: 80, shift: -10, rot: 2 }), pin('NEW YORK', NYC, [17.5, 28.1], { len: 80, shift: -60, cls: 'red' }),
    pin(t => fmt(D.long.km * kLong(t)) + ' KM', (t, { routeAt, routes }) => routeAt(routes[0], kLong(t)), [17.2, 28.1], { len: 120, cls: 'dark', shift: -50 }),
    pin('LONDON', LON, [29.0, 34.4], { len: 80, shift: -85 }), pin('ICELAND', [-18.8, 64.9], [31.8, 34.4], { len: 130, cls: 'gold', shift: -30 }), pin('GREENLAND', [-40, 69], [32.9, 34.4], { len: 110, cls: 'gold', shift: -60 }), pin('NEW YORK', NYC, [33.5, 34.5], { len: 120, cls: 'red', shift: -10 }),
    pin('AUSTRALIA', [134, -24], [35.0, 37.6], { len: 140, cls: 'red' }), pin('ANTARCTICA', [-35, -80], [37.7, 40.2], { len: 170, cls: 'red', shift: -50 }),
    pin('HAWAII', [-155.5, 19.7], [42.4, 47.4], { len: 190, cls: 'red', shift: -30 }),
  ],
  tags: [
    { text: 'NEW YORK: UNLOCKED', screen: [90, 1262], cls: 'red xl', rot: -3, show: [16.9, 19.6] },
    { text: 'THE LONG WAY ROUND', screen: [90, 1262], cls: 'dark xl', rot: 1.5, show: [21.1, 24.4] },
    { text: 'TOUCH DOWN', screen: [90, 1262], cls: 'red xl', rot: -3, show: [15.0, 16.7] },
    { text: 'ALL CONTINENTS CONNECTED', screen: [90, 1262], cls: 'red xl', rot: -2, show: [39.3, 41.7] },
    { text: 'STILL AN ISLAND', screen: [90, 1262], cls: 'dark xl', rot: 1.5, show: [42.7, 45.9] },
    { text: 'FINALLY.', screen: [90, 1262], cls: 'red xl', rot: -3, show: [46.5, 47.6] },
    { text: 'WHERE FIRST?', screen: [90, 1262], cls: 'red xl', rot: -3, show: [48.2, 50.6] },
  ],
  cards: [{ fig: 'FIG. 01', text: 'London to<span class="l2">New York.</span>', sub: 'On foot?', show: [-1, 6.3] }, { fig: 'FIG. 01', text: 'London to<span class="l2">New York.</span>', sub: 'On foot?', show: [50.7, 60] }],
  pre(t, { vec, U }) { const P = vec(...PLUG); U.uVort.value.set(P.x, P.y, P.z, out(pr(t, 7.85, 8.4)) * (1 - pr(t, 9.6, 10.2))); },
  focus: t => 860 + 90 * sine(pr(t, 16.8, 18.2)) * (1 - sine(pr(t, 27.6, 29.0))) + 80 * sine(pr(t, 47.6, 49.2)) * (1 - sine(pr(t, 49.6, 51.3))),
  update(t, ctx) {
    if (!G) init(ctx); const { vis, project, surf, vec, U } = ctx, L = level(t), v = vis(t, [7.9, 47.7], .3, .3);
    G.level.style.display = G.tube.style.display = v ? '' : 'none'; G.level.style.opacity = G.tube.style.opacity = v;
    G.level.style.transform = `translateY(${(1 - out(pr(t, 7.9, 8.25))) * -40}px) rotate(-1.2deg)`; G.tube.style.transform = `translateX(${(1 - out(pr(t, 7.9, 8.4))) * 120}px)`;
    G.n.innerHTML = `${L < -.5 ? '−' : ''}${fmt(Math.abs(L))}<small>m</small>`; const g = gone(L); G.s.textContent = `${g < 10 ? g.toFixed(1) : Math.round(g)}% of the ocean gone`; G.bar.style.width = Math.max(.6, g) + '%';
    const y = gy(-L) + 0; G.w.setAttribute('y', y); G.wv.setAttribute('d', `M0,${y}Q10,${y - 7 * Math.sin(t * 6)} 20,${y}T40,${y}V${y + 9}H0Z`);
    STOPS.forEach(([m], i) => { const t0 = [11.0, 14.95, 31.1, 36.2, 38.9, 46.5][i], k = out(pr(t, t0, t0 + .3)); G.st[i].setAttribute('opacity', k); G.st[i].setAttribute('transform', `translate(${(1 - k) * 30},0)`); });
    // plug and whirlpool
    const pv = t > 5.6 && t < 9.6, q = project(surf(PLUG[0], PLUG[1], 0)), up = Math.pow(pr(t, 7.85, 9.2), 1.8) * 1500, drop = (1 - out(pr(t, 6.2, 6.9))) * -900, tug = t > 7.3 && t < 7.85 ? Math.sin(t * 42) * 5 : 0;
    G.plug.style.display = pv && t > 6.2 ? '' : 'none'; if (pv) { G.plug.style.left = q[0] + tug + 'px'; G.plug.style.top = q[1] - 20 - up + drop + 'px'; }
        // cross-section
    const c = vis(t, [29.0, 34.3], .35, .3); G.prof.style.display = c ? '' : 'none'; if (c) { G.prof.style.opacity = c; G.prof.style.transform = `translateY(${(1 - out(pr(t, 29.0, 29.4))) * 60}px) rotate(-.6deg)`; G.psea.setAttribute('y', G.Y(L));
      const k = kDirect(t), n = D.profile.length - 1, m = Math.floor(k * n); const at = i => [G.X(i), G.Y(D.profile[i])]; G.pd.setAttribute('d', m > 0 ? 'M' + D.profile.slice(0, m + 1).map((h, i) => at(i).map(x => x.toFixed(1)).join(',')).join('L') : ''); const p = at(m); G.pdot.setAttribute('cx', p[0]); G.pdot.setAttribute('cy', p[1]); }
    // ladder
    const l = vis(t, [47.75, 50.7], .3, .3); G.lad.style.display = l ? '' : 'none'; if (l) { G.lad.style.opacity = l; G.lad.style.transform = `translateY(${(1 - out(pr(t, 47.75, 48.1))) * -50}px) rotate(-.8deg)`; G.rows.forEach((r, i) => { r.style.opacity = pr(t, 47.95 + i * .16, 48.1 + i * .16); }); }
  },
  cues: [
    [0.1, 'riser'], [2.4, 'pen'], [4.5, 'whoosh_s'], [6.2, 'whoosh_s'], [6.85, 'stamp'], [7.9, 'hit'], [8.0, 'water'], [9.1, 'whoosh'], [9.6, 'counter'], [11.1, 'pen'], [11.9, 'tape'],
    [12.8, 'whoosh'], [13.8, 'water'], [14.3, 'tape'], [14.6, 'tape'], [14.95, 'hit'], [15.0, 'stamp'], [16.5, 'whoosh'], [16.9, 'stamp'], [17.2, 'pen_long'], [21.1, 'tape'], [22.0, 'whoosh_s'], [26.2, 'whoosh_s'], [27.4, 'stamp'],
    [27.8, 'whoosh'], [29.0, 'water'], [29.4, 'counter'], [31.15, 'hit'], [31.8, 'tape'], [32.9, 'tape'], [33.5, 'stamp'], [34.2, 'whoosh'], [34.6, 'counter'], [36.2, 'stamp'], [37.1, 'whoosh'], [37.3, 'water'], [38.9, 'hit'], [39.3, 'stamp'],
    [40.0, 'whoosh_s'], [42.0, 'whoosh'], [42.7, 'tape'], [44.1, 'counter'], [44.2, 'water'], [46.5, 'hit'], [47.5, 'whoosh'], [47.95, 'click'], [48.11, 'click'], [48.27, 'click'], [48.43, 'click'], [48.59, 'click'], [48.75, 'click'], [48.9, 'water'], [50.7, 'card'],
  ],
};
