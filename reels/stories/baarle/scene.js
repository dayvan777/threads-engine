// Baarle: 22 pieces of Belgium inside the Netherlands, and 7 pieces of the Netherlands inside those.
// Geometry: OpenStreetMap (ODbL), relations 53137 Baarle-Hertog and 47798 Baarle-Nassau, plus streets and
// building footprints. Own calculation in reels/calc/baarle.py and stories/baarle/build_geo.py:
// - 22 Belgian enclaves (H1..H22, 233.9 ha together; H1 is 153.6 ha, H7 0.25 ha), 7 Dutch counter-enclaves
//   (N1..N6 inside H1, N7 inside H8) and one more Dutch enclave, N8, inside Belgium proper: 30 in all.
// - The outlines of those pieces add up to 35.2 km of border.
// - 98 building footprints are cut by that border with at least 10 m² on each side (140 with at least 1 m²).
// - Streets cross it 210 times (Tommel 22, Gierlestraat 18, Visweg 16).
// - Loveren 2 (Baarle-Hertog) and Loveren 19 (Baarle-Nassau) are one house: 161 m², 80 m² of it in Belgium.
// - The Zeeman shop footprint: 202 m², 141 m² in Belgium.
// History as told by the two municipalities and Wikipedia: around 1198 Duke Henry I of Brabant gave the land
// to Godfrey of Schoten, Lord of Breda, and kept the parcels that paid him rent. The last piece (H22) was
// only settled in 1995. March 2020: Zeeman taped off the Belgian half of the shop (DutchNews, Brussels Times).
const T = await fetch('/stories/baarle/town.json').then(r => r.json());
const cl = x => Math.max(0, Math.min(1, x)), io = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), pr = (t, a, b) => cl((t - a) / (b - a));
const out = k => 1 - Math.pow(1 - k, 3), back = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const E = 42.74, INK = '#2a2620', RED = '#b23b2b', BLUE = '#2f5a80', NLG = '#d9dad4', PAPER = '#f8f5ec';
const ALL = [4.893, 51.425], CL = [4.934, 51.4435], STREET = [4.9335, 51.4462], DOORS = [4.9393, 51.443];
const LOV19 = T.poi.loveren19[0].at, LOV2 = T.poi.loveren2[0].at, DOOR = [(LOV19[0] + LOV2[0]) / 2, (LOV19[1] + LOV2[1]) / 2];
const HOUSE = T.split.find(s => s.id === '273189217'), SHOP = T.split.find(s => s.id === '468657822');
const mid = rings => { const p = rings.flat(); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
const LOVC = [4.91822, 51.44397], ZEEC = [4.92771, 51.44354];

// when each piece appears
const num = e => +e.id.slice(1);
// the six western pieces first (wide shot), then the centre while the camera moves in; H1, the biggest, lands last
const tIn = e => e.c === 'BE' ? (num(e) >= 17 ? 2.36 + (22 - num(e)) * .06 : 3.0 + (16 - num(e)) * .05) : e.counter ? 6.14 + (num(e) - 1) * .115 : 0;
const nBE = t => T.encl.filter(e => e.c === 'BE' && t >= tIn(e)).length, nNL = t => T.encl.filter(e => e.counter && t >= tIn(e)).length;
// split buildings are counted outwards from the middle of the street shot
const KX = Math.cos(51.44 * Math.PI / 180);
const SPL = T.split.map(s => ({ ...s, d: Math.hypot((s.at[0] - STREET[0]) * KX, s.at[1] - STREET[1]) })).sort((a, b) => a.d - b.d);
SPL.forEach((s, i) => { s.t = 21.5 + i / SPL.length * 1.45; });
const nCut = t => SPL.filter(s => t >= s.t).length;

const bbox = r => { let a = 180, b = 90, c = -180, d = -90; for (const [x, y] of r) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
for (const r of T.roads) r.bb = bbox(r.p);
for (const b of T.blds) b.bb = bbox(b.r);
for (const s of SPL) s.bb = bbox([...s.be.flat(), ...s.nl.flat()]);
const WIDTHS = [...new Set(T.roads.map(r => r.w))].sort((a, b) => a - b);

// ---------- panels ----------
const small = "font:26px 'Special Elite',monospace;letter-spacing:.1em;color:rgba(42,38,32,.6)", big = "font:600 56px/1.05 'IBM Plex Mono',monospace;letter-spacing:-.02em";
const paper = 'background:url(/assets/card_paper.png) center/cover;box-shadow:0 14px 34px rgba(30,24,12,.32),0 1px 2px rgba(30,24,12,.3)';
const chip = (n, txt, bg, fg = '#f6efe2') => `<div style="display:inline-flex;align-items:baseline;gap:18px;background:${bg};color:${fg};padding:14px 24px 4px;font:46px/1 'Special Elite',monospace;letter-spacing:.04em;white-space:nowrap;box-shadow:0 6px 16px rgba(30,24,12,.3)"><span style="font-size:104px;letter-spacing:0">${n}</span><span>${txt}</span></div>`;
const legend = `<div style="display:flex;gap:14px;font:30px/1 'Special Elite',monospace;letter-spacing:.05em;white-space:nowrap">
  <span style="background:#dca933;color:${INK};padding:9px 14px 5px">GOLD = BELGIUM</span><span style="background:${BLUE};color:#f6efe2;padding:9px 14px 5px">BLUE = NETHERLANDS</span></div>`;
const cBE = '#a5761b', country = be => `<span style="color:${be ? cBE : BLUE}">${be ? 'BELGIUM' : 'NETHERLANDS'}</span>`;
const doorPanel = t => {
  const k = io(pr(t, 25.45, 26.15)), x = -78 + 150 * k, be = k > .5;
  return `<div style="width:930px;box-sizing:border-box;padding:28px 36px;display:flex;gap:38px;align-items:center;${paper}">
  <svg width="330" height="300" viewBox="-165 -150 330 300" style="flex:none">
    <rect x="-130" y="-95" width="260" height="170" fill="#c3cfda"/><polygon points="10,-95 130,-95 130,75 -28,75" fill="#ecd391"/>
    <rect x="-130" y="-95" width="260" height="170" fill="none" stroke="${INK}" stroke-width="8"/>
    <line x1="22" y1="-148" x2="-42" y2="140" stroke="${RED}" stroke-width="7" stroke-dasharray="15 9"/>
    <text x="-80" y="0" text-anchor="middle" style="font:600 34px 'IBM Plex Mono',monospace;fill:${BLUE}">NL</text>
    <text x="72" y="0" text-anchor="middle" style="font:600 34px 'IBM Plex Mono',monospace;fill:${cBE}">BE</text>
    <rect x="${x - 26}" y="69" width="52" height="13" fill="#f4f0e6"/>
    <path d="M${x - 26},75 L${x - 26},127 A52,52 0 0 0 ${x + 26},75" fill="rgba(178,59,43,.18)" stroke="${RED}" stroke-width="3" stroke-dasharray="5 5"/>
    <line x1="${x - 26}" y1="75" x2="${x - 26}" y2="127" stroke="${RED}" stroke-width="8" stroke-linecap="round"/>
  </svg>
  <div style="white-space:nowrap"><div style="${small}">THE FRONT DOOR IS IN</div><div style="${big}">${country(be)}</div>
    <div style="${small};margin-top:22px">SO THE WHOLE HOUSE IS IN</div><div style="${big}">${country(be)}</div></div></div>`;
};
const flagBE = '<svg width="60" height="40" style="flex:none;box-shadow:0 0 0 2px #2a2620"><rect width="20" height="40" fill="#1d1d1b"/><rect x="20" width="20" height="40" fill="#f2c230"/><rect x="40" width="20" height="40" fill="#c8312b"/></svg>';
const flagNL = '<svg width="60" height="40" style="flex:none;box-shadow:0 0 0 2px #2a2620"><rect width="60" height="14" fill="#b23b2b"/><rect y="13.3" width="60" height="13.4" fill="#fff"/><rect y="26.7" width="60" height="13.3" fill="#2f5a80"/></svg>';
const bell = k => `<svg width="46" height="46" viewBox="-23 -23 46 46" style="flex:none;transform:scale(${k ? .6 + .4 * back(k) : 0})"><circle r="19" fill="#f4f0e6" stroke="${INK}" stroke-width="4"/><circle r="8" fill="${RED}"/></svg>`;
const plate = (flag, no, town, col, a, b) => `<div style="flex:1;border:5px solid ${col};background:#f8f5ec;padding:14px 18px 10px;opacity:${a};transform:translateY(${(1 - a) * 24}px)">
  <div style="display:flex;align-items:center;gap:16px">${flag}<span style="font:600 76px/1 'IBM Plex Mono',monospace;color:${INK};letter-spacing:-.03em">${no}</span><span style="flex:1"></span>${bell(b)}</div>
  <div style="${small};margin-top:10px;color:${col}">LOVEREN · ${town}</div></div>`;
const housePanel = t => {
  const a = out(pr(t, 30.9, 31.25)), a2 = out(pr(t, 31.5, 31.85)), b1 = pr(t, 32.75, 33.05), b2 = pr(t, 33.05, 33.35), g = io(pr(t, 27.9, 28.9));
  return `<div style="width:930px;box-sizing:border-box;padding:26px 34px 30px;${paper}">
  <div style="${small}">ONE HOUSE · 161 M² · TWO COUNTRIES</div>
  <div style="display:flex;height:66px;margin-top:14px;font:600 34px/66px 'IBM Plex Mono',monospace;white-space:nowrap;overflow:hidden;border:4px solid ${INK}">
    <div style="width:${50 * g}%;background:#dca933;color:${INK};padding-left:${16 * g}px;overflow:hidden">BELGIUM 80 m²</div>
    <div style="flex:1;background:${BLUE};color:#f6efe2;text-align:right;padding-right:16px;overflow:hidden">NETHERLANDS 81 m²</div></div>
  <div style="display:flex;gap:22px;margin-top:20px">${plate(flagBE, '2', 'BAARLE-HERTOG', cBE, a, b1)}${plate(flagNL, '19', 'BAARLE-NASSAU', BLUE, a2, b2)}</div></div>`;
};

// ---------- map layers drawn every frame ----------
let L = null;
function init({ svg, el }) {
  const top = svg.lastElementChild, g = el('g'); svg.insertBefore(g, top);
  L = { g };
  L.wash = el('rect', { width: 1080, height: 1920, fill: BLUE }, g);
  L.main = el('path', { fill: 'url(#goldhatch)', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '10 5 2 5' }, g);
  L.enc = T.encl.map(e => { const gg = el('g', {}, g); return { e, gg, base: el('path', { fill: e.c === 'BE' ? '#ecd391' : NLG }, gg), pat: el('path', { fill: `url(#${e.c === 'BE' ? 'gold' : 'blue'})` }, gg) }; });
  L.thin = el('path', { fill: 'none', stroke: 'rgba(42,38,32,.42)', 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  L.rc = WIDTHS.map(() => el('path', { fill: 'none', stroke: 'rgba(42,38,32,.62)', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g));
  L.rf = WIDTHS.map(() => el('path', { fill: 'none', stroke: PAPER, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g));
  L.bld = el('g', {}, g);
  const bp = fill => el('path', { fill, stroke: INK, 'stroke-linejoin': 'round' }, L.bld);
  L.bNL = bp('#7e91a5'); L.bBE = bp('#b28c2e'); L.sNL = bp('#7e91a5'); L.sBE = bp('#b28c2e');
  L.zee = el('path', { fill: 'url(#redhatch)', stroke: RED, 'stroke-width': 4 }, L.bld);
  L.sHi = el('path', { fill: 'none', stroke: RED, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }, L.bld);
  L.border = T.encl.map(() => ({ ink: el('path', { fill: 'none', stroke: INK, 'stroke-width': 2.6, 'stroke-dasharray': '10 5 2 5' }, g),
    under: el('path', { fill: 'none', stroke: '#f4f0e6', 'stroke-linejoin': 'round' }, g),
    red: el('path', { fill: 'none', stroke: RED, pathLength: 1, 'stroke-linejoin': 'round' }, g) }));
  L.fx = el('g', {}, g);
  L.poi = el('g', {}, g);
  L.door = el('circle', { r: 13, fill: RED, stroke: '#f4f0e6', 'stroke-width': 5 }, L.poi);
  L.ring = el('circle', { fill: 'none', stroke: RED, 'stroke-width': 4 }, L.poi);
  const m = d3.geoArea({ type: 'Polygon', coordinates: [T.be_main[0]] }) > 2 * Math.PI ? T.be_main[0].slice().reverse() : T.be_main[0];
  L.mainGeo = { type: 'Polygon', coordinates: [m] };
}
function update(t, ctx) {
  if (!L) init(ctx);
  const { projection: P, path, cam } = ctx, sc = cam.sc, mpp = sc / 6371000;
  const D = (r, close) => { let s = ''; for (let i = 0; i < r.length; i++) { const q = P(r[i]); s += (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); } return close ? s + 'Z' : s; };
  const cs = [[-120, -120], [1200, -120], [1200, 2040], [-120, 2040]].map(p => P.invert(p));
  const x0 = Math.min(...cs.map(c => c[0])), x1 = Math.max(...cs.map(c => c[0])), y0 = Math.min(...cs.map(c => c[1])), y1 = Math.max(...cs.map(c => c[1]));
  const seen = bb => bb[2] >= x0 && bb[0] <= x1 && bb[3] >= y0 && bb[1] <= y1;

  L.wash.setAttribute('opacity', .13 + .2 * Math.sin(Math.PI * pr(t, 11.98, 13.3)));
  L.main.setAttribute('d', path(L.mainGeo) || '');
  const kpat = 1 - cl((sc - 2.6e6) / 3e6), bump = 1 + .1 * Math.sin(Math.PI * pr(t, 13.72, 14.5));
  let fx = '';
  T.encl.forEach((e, i) => {
    const o = L.enc[i], B = L.border[i], ta = tIn(e), k = pr(t, ta, ta + .32);
    const show = t >= ta; o.gg.style.display = show ? '' : 'none'; B.ink.style.display = show ? '' : 'none';
    if (!show) { B.red.style.display = B.under.style.display = 'none'; return; }
    const d = D(e.ring, true), c = P(e.at), s = (.25 + .75 * back(k)) * (e.c === 'BE' ? bump : 1);
    o.base.setAttribute('d', d); o.pat.setAttribute('d', d); o.pat.style.opacity = e.c === 'BE' ? kpat : Math.max(kpat, .0) * (e.counter ? 1 : 0);
    o.gg.setAttribute('transform', `translate(${c[0]},${c[1]}) scale(${s}) translate(${-c[0]},${-c[1]})`);
    B.ink.setAttribute('d', d); B.ink.setAttribute('transform', o.gg.getAttribute('transform'));
    if (ta > 0 && t < ta + .7) { const kk = pr(t, ta, ta + .7); fx += `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(10 + 80 * out(kk)).toFixed(1)}" fill="none" stroke="${e.c === 'BE' ? RED : BLUE}" stroke-width="5" opacity="${(1 - kk).toFixed(2)}"/>`; }
    // the border, traced in red from 17.4 s
    const kr = io(pr(t, 17.4, 19.4)), wr = sc > 4e7 ? 9 : sc > 4e6 ? 6 : 5;
    B.red.style.display = B.under.style.display = kr > 0 ? '' : 'none';
    if (kr > 0) { B.red.setAttribute('d', d); B.under.setAttribute('d', kr >= 1 ? d : ''); B.red.setAttribute('stroke-width', wr); B.under.setAttribute('stroke-width', wr + 5);
      B.red.setAttribute('stroke-dasharray', kr >= 1 ? 'none' : `${kr} 1`); B.ink.style.display = kr >= 1 ? 'none' : ''; }
  });
  // split buildings flash as they are counted
  for (const s of SPL) if (t >= s.t && t < s.t + .5 && seen(s.bb)) { const c = P(s.at), kk = pr(t, s.t, s.t + .5);
    fx += `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(8 + 46 * out(kk)).toFixed(1)}" fill="none" stroke="${RED}" stroke-width="4" opacity="${(1 - kk).toFixed(2)}"/>`; }
  L.fx.innerHTML = fx;

  // streets
  const wide = mpp < .4;
  let thin = ''; const dc = WIDTHS.map(() => '');
  for (const r of T.roads) { if (!seen(r.bb)) continue;
    if (wide) { if (r.w >= 5) thin += D(r.p); } else if (r.w >= 3 || mpp > .8) dc[WIDTHS.indexOf(r.w)] += D(r.p); }
  L.thin.setAttribute('d', thin);
  WIDTHS.forEach((w, i) => { const px = Math.max(1.2, w * mpp); L.rc[i].setAttribute('d', dc[i]); L.rf[i].setAttribute('d', dc[i]);
    L.rc[i].setAttribute('stroke-width', px + Math.min(4, 1.6 + px * .12)); L.rf[i].setAttribute('stroke-width', px); });

  // buildings
  const kb = cl((mpp - .42) / .4); L.bld.style.display = kb ? '' : 'none'; L.bld.style.opacity = kb;
  if (kb) {
    let a = '', b = '', sa = '', sb = '', hi = '';
    for (const q of T.blds) if (seen(q.bb)) { if (q.s) b += D(q.r, true); else a += D(q.r, true); }
    for (const s of SPL) if (seen(s.bb)) { const dn = s.nl.map(r => D(r, true)).join(''), db = s.be.map(r => D(r, true)).join(''); sa += dn; sb += db; if (t >= s.t) hi += dn + db; }
    L.bNL.setAttribute('d', a); L.bBE.setAttribute('d', b); L.sNL.setAttribute('d', sa); L.sBE.setAttribute('d', sb); L.sHi.setAttribute('d', hi);
    const sw = Math.min(2.2, mpp * .45); for (const n of [L.bNL, L.bBE, L.sNL, L.sBE]) n.setAttribute('stroke-width', sw);
    L.sHi.setAttribute('stroke-width', sc > 4e7 ? 6 : 3.4);
    const kz = pr(t, 36.1, 36.5); L.zee.style.opacity = kz; L.zee.setAttribute('d', kz ? SHOP.be.map(r => D(r, true)).join('') : '');
  }
  // the front door of Loveren 2 / 19 and its two doorbells
  const kd = pr(t, 28.9, 29.2) * (1 - pr(t, 33.8, 34.1)), dp = P(DOOR);
  L.door.style.opacity = L.ring.style.opacity = kd;
  L.door.setAttribute('cx', dp[0]); L.door.setAttribute('cy', dp[1]); L.ring.setAttribute('cx', dp[0]); L.ring.setAttribute('cy', dp[1]);
  const ph = ((t - 28.9) % 1.3) / 1.3; L.ring.setAttribute('r', 16 + ph * 70); L.ring.setAttribute('stroke-opacity', (1 - ph) * .9);
}

const at = (text, ll, show, o = {}) => ({ text, at: ll, dx: o.dx ?? 26, dy: o.dy ?? -34, cls: o.cls || 'paper', rot: o.rot ?? -2, show, ...(o.leader ? { leader: true } : {}) });
const scr = (text, y, show, o = {}) => ({ text, html: true, screen: [o.x ?? 80, y], at: CL, cls: 'bare', rot: o.rot ?? -2.5, show });

export default {
  duration: E,
  fps: 60,
  focusY: 880,
  maxSc: 4e8,
  rivers: false, lakes: false,
  detail: { from: 1, land: 'local_land', borders: false },
  update,
  camera: [
    [0, 4.9, 51.428, 4.3e5],
    [2.3, ALL[0], ALL[1], 7.0e5, 'out'],
    [2.6, ALL[0] + .0003, ALL[1], 7.1e5, 'lin'],
    [3.75, CL[0], CL[1], 1.75e6, 'io'],
    [4.8, CL[0], CL[1], 1.8e6, 'lin'],
    [6.0, CL[0], CL[1] - .0012, 2.1e6, 'io'],
    [8.6, CL[0], CL[1] - .0016, 2.25e6, 'lin'],
    [9.8, CL[0] - .001, CL[1] - .0005, 1.72e6, 'io'],
    [16.1, CL[0] + .001, CL[1] + .0005, 1.86e6, 'lin'],
    [17.3, CL[0], CL[1], 2.0e6, 'io'],
    [19.6, CL[0], CL[1] + .0004, 2.15e6, 'lin'],
    [21.3, STREET[0], STREET[1] - .0006, 7.2e6, 'io'],
    [23.6, STREET[0] + .0004, STREET[1], 8.0e6, 'lin'],
    [24.9, DOORS[0], DOORS[1], 2.2e7, 'fly'],
    [27.1, DOORS[0] + .0002, DOORS[1] + .0001, 2.45e7, 'lin'],
    [28.5, LOVC[0], LOVC[1], 1.25e8, 'fly'],
    [33.9, LOVC[0], LOVC[1], 1.5e8, 'lin'],
    [35.3, ZEEC[0], ZEEC[1], 1.8e8, 'fly'],
    [40.1, ZEEC[0], ZEEC[1], 2.0e8, 'lin'],
    [41.5, CL[0], CL[1], 1.8e6, 'io'],
    [E, CL[0], CL[1], 1.9e6, 'lin'],
  ],
  shakes: [[3.75, 6], [6.95, 6], [19.45, 6], [23.0, 7], [29.1, 6], [36.2, 7]],
  labels: [
    { text: 'N E T H E R L A N D S', at: [4.868, 51.4535], size: 44, cls: 'big', show: [0.15, 3.3] },
    { text: 'B E L G I U M', at: [4.9, 51.4035], size: 44, cls: 'big', show: [0.15, 3.3] },
  ],
  marks: [
    { at: [4.9309, 51.4426], kind: 'pulse', show: [0.1, 2.3] },
  ],
  tags: [
    at('BAARLE', [4.9309, 51.4426], [0.15, 2.3], { dx: 30, dy: -50, cls: 'dark xl', rot: -3, leader: true }),
    { text: "THE WORLD'S MESSIEST BORDER", screen: [80, 1272], at: CL, cls: 'red xl', rot: -2.5, show: [0.1, 2.25] },
    scr(t => chip(nBE(t), 'PIECES OF BELGIUM', '#dca933', INK), 1265, [2.3, 5.95]),
    scr(t => chip(nNL(t), 'PIECES OF THE NETHERLANDS', BLUE), 1265, [6.05, 8.6]),
    scr(() => legend, 1150, [3.9, 8.6], { rot: 1.2 }),
    { text: 'GIVEN AWAY → NETHERLANDS', screen: [80, 1150], at: CL, cls: 'blue xl', rot: 1.5, show: [11.98, 15.95] },
    { text: 'KEPT FOR RENT → BELGIUM', screen: [80, 1272], at: CL, cls: 'xl', rot: -2.5, show: [13.72, 15.95] },
    at('HERTOG = DUKE', [4.9455, 51.452], [14.3, 15.95], { dx: -330, dy: -80, cls: 'paper xl', rot: 2 }),
    scr(t => chip((35.2 * io(pr(t, 17.4, 19.4))).toFixed(t < 19.4 ? 1 : 0), 'KM OF BORDER', RED), 1265, [17.35, 21.35]),
    scr(t => chip(nCut(t), 'BUILDINGS CUT IN TWO', RED), 1265, [21.45, 23.6]),
    scr(doorPanel, 420, [23.75, 27.1], { x: 56, rot: 0.001 }),
    { text: 'RED LINE = THE BORDER', screen: [80, 1150], at: CL, cls: 'paper xl', rot: 1.5, show: [24.2, 27.1] },
    { text: 'YOUR FRONT DOOR DECIDES', screen: [80, 1272], at: CL, cls: 'dark xl', rot: -2.5, show: [25.45, 27.1] },
    scr(housePanel, 420, [27.3, 33.95], { x: 56, rot: 0.001 }),
    at('BELGIUM', mid(HOUSE.be), [28.6, 33.9], { dx: -90, dy: 30, cls: 'xl', rot: 2 }),
    at('NETHERLANDS', mid(HOUSE.nl), [28.6, 33.9], { dx: -330, dy: 130, cls: 'blue xl', rot: -2 }),
    at('FRONT DOOR', DOOR, [29.07, 33.9], { dx: 60, dy: -120, cls: 'red xl', rot: -3, leader: true }),
    { text: '2 ADDRESSES', screen: [80, 1160], at: CL, cls: 'dark xl', rot: 1.5, show: [30.94, 33.9] },
    { text: '2 DOORBELLS', screen: [80, 1272], at: CL, cls: 'red xl', rot: -2.5, show: [32.77, 33.9] },
    at('ZEEMAN · CLOTHES SHOP', ZEEC, [35.0, 40.1], { dx: -300, dy: -330, cls: 'paper xl', rot: -2, leader: true }),
    at('CLOSED', mid(SHOP.be), [36.2, 40.1], { dx: -120, dy: 0, cls: 'red xl', rot: -6 }),
    at('OPEN', mid(SHOP.nl), [38.41, 40.1], { dx: -70, dy: 0, cls: 'blue xl', rot: 3 }),
    { text: 'BELGIAN HALF', screen: [80, 1160], at: CL, cls: 'xl', rot: 1.5, show: [36.2, 38.3] },
    { text: 'DUTCH HALF', screen: [80, 1160], at: CL, cls: 'blue xl', rot: 1.5, show: [38.41, 40.1] },
    { text: 'WHICH SIDE WOULD YOU LIVE ON?', screen: [80, 1272], at: CL, cls: 'red xl', rot: -2.5, show: [40.35, E] },
    scr(() => legend, 1160, [40.6, E], { rot: 1.2 }),
  ],
  cards: [
    { fig: 'FIG. 01', text: 'Baarle.', sub: 'One town, two countries', show: [0.15, 8.6] },
    { fig: 'FIG. 02', text: 'c. 1198.', sub: 'The Duke of Brabant splits the land', show: [8.85, 16.0] },
    { fig: 'FIG. 03', text: 'The border.', sub: 'Measured on OpenStreetMap', show: [16.3, 23.6] },
    { fig: 'FIG. 05', text: 'March 2020.', sub: 'Belgium shuts its shops. The Netherlands does not', show: [34.15, 40.1] },
    { fig: 'FIG. 06', text: '30 pieces.', sub: '22 Belgian + 8 Dutch, one town', show: [40.4, E] },
  ],
  stamps: [],
  cues: [
    [0.15, 'card'], [0.3, 'riser'], [2.36, 'counter'], [2.36, 'click'], [2.58, 'click'], [2.8, 'click'], [3.02, 'click'], [3.24, 'click'], [3.46, 'click'], [3.75, 'hit'], [3.8, 'tape'],
    [4.6, 'whoosh'], [6.05, 'tape'], [6.14, 'click'], [6.26, 'click'], [6.37, 'click'], [6.49, 'click'], [6.6, 'click'], [6.72, 'click'], [6.83, 'click'], [6.95, 'stamp'],
    [8.85, 'card'], [8.9, 'whoosh_s'], [11.98, 'tape'], [13.72, 'tape'], [13.75, 'hit'], [14.3, 'click'],
    [16.3, 'card'], [16.35, 'whoosh_s'], [17.4, 'pen'], [17.4, 'counter'], [19.4, 'stamp'], [19.7, 'whoosh'], [21.45, 'tape'], [21.5, 'counter'], [23.0, 'hit'],
    [23.7, 'whoosh'], [23.8, 'card'], [24.2, 'tape'], [25.45, 'tape'], [25.8, 'click'], [26.1, 'stamp'],
    [27.2, 'whoosh'], [27.35, 'card'], [29.07, 'hit'], [30.94, 'tape'], [31.0, 'click'], [31.55, 'click'], [32.77, 'tape'], [32.85, 'click'], [33.15, 'click'],
    [34.0, 'whoosh'], [34.15, 'card'], [35.0, 'tape'], [36.2, 'stamp'], [38.41, 'tape'],
    [40.2, 'whoosh'], [40.4, 'card'], [40.6, 'swell'],
  ],
};
