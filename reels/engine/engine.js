/* Vox-style vintage map reel engine.
 * Deterministic: window.renderFrame(t) draws the frame at time t (seconds).
 * Story content lives in /stories/<name>/scene.js which sets window.SCENE. */
(async function () {
  const W = 1080, H = 1920;
  const qs = new URLSearchParams(location.search);
  const story = qs.get('story') || 'louisiana';
  const SAFE = qs.has('safe');

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('map');
  const overlay = document.getElementById('overlay');
  const el = (tag, attrs = {}, parent = svg) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n); return n;
  };
  const div = (cls, html = '', parent = overlay) => {
    const n = document.createElement('div'); n.className = cls; n.innerHTML = html; parent.appendChild(n); return n;
  };

  // ---------- timing helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    out: k => 1 - Math.pow(1 - k, 3),
    in: k => k * k * k,
    lin: k => k,
    back: k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  };
  // visibility for a [t0, t1] window with fades
  const vis = (t, w, fin = .3, fout = .25) => !w ? 1 : Math.min(E.out(prog(t, w[0], w[0] + fin)), 1 - E.in(prog(t, w[1] - fout, w[1])));

  // ---------- data ----------
  const [land50, land110t, countries50, states10, geo, S, timing] = await Promise.all([
    fetch('/node_modules/world-atlas/land-50m.json').then(r => r.json()),
    fetch('/node_modules/world-atlas/land-110m.json').then(r => r.json()),
    fetch('/node_modules/world-atlas/countries-50m.json').then(r => r.json()),
    fetch('/node_modules/us-atlas/states-10m.json').then(r => r.json()),
    fetch('/data/geo.json').then(r => r.json()),
    import(`/stories/${story}/scene.js`).then(m => m.default),
    fetch(`/stories/${story}/timing.json`).then(r => r.json()),
  ]);
  // optional time map: scene.js / score were authored against timing_authored.json; the voice now follows timing.json
  const TA = await fetch(`/stories/${story}/timing_authored.json`).then(r => r.ok ? r.json() : null).catch(() => null);
  const anchors = (tm, end) => [0, ...tm.lines.flatMap(l => [l.start, l.end]), end];
  const AUTH_DUR = S.duration || (TA || timing).duration;
  const NEW_DUR = TA ? AUTH_DUR + (timing.lines.at(-1).end - TA.lines.at(-1).end) : AUTH_DUR;
  const XA = TA ? anchors(TA, AUTH_DUR) : null, XN = TA ? anchors(timing, NEW_DUR) : null;
  const pw = (x, from, to) => { let i = 1; while (i < from.length - 1 && x > from[i]) i++;
    const k = (x - from[i - 1]) / ((from[i] - from[i - 1]) || 1); return to[i - 1] + k * (to[i] - to[i - 1]); };
  const toScene = (tv) => TA ? pw(tv, XN, XA) : tv, toVoice = (ts) => TA ? pw(ts, XA, XN) : ts;
  const SG = await fetch(`/stories/${story}/geo.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  // high-zoom detail (10m land/borders or a story-supplied land layer)
  let land10 = null, borders10 = null, countries10 = [];
  if (S.detail) {
    const [l10, c10] = await Promise.all([fetch('/node_modules/world-atlas/land-10m.json').then(r => r.json()),
      fetch('/node_modules/world-atlas/countries-10m.json').then(r => r.json())]);
    land10 = topojson.feature(l10, l10.objects.land);
    // drop degenerate slivers whose inverted winding makes them cover the whole globe
    for (const f of land10.features) if (f.geometry.type === 'MultiPolygon')
      f.geometry.coordinates = f.geometry.coordinates.filter(p => d3.geoArea({ type: 'Polygon', coordinates: p }) < 2 * Math.PI);
    countries10 = topojson.feature(c10, c10.objects.countries).features;
    borders10 = topojson.mesh(c10, c10.objects.countries, (a, b) => a !== b);
  }
  const land = topojson.feature(land50, land50.objects.land);
  // ring LOD: wide strokes on detailed coastlines are the main raster cost, so rings use coarser,
  // island-filtered geometry when zoomed out
  const dropSmall = (f, minArea) => ({ type: 'MultiPolygon', coordinates: (f.type === 'FeatureCollection' ? f.features[0].geometry : f.geometry || f).coordinates.filter(p => d3.geoArea({ type: 'Polygon', coordinates: p }) > minArea) });
  const land110 = topojson.feature(land110t, land110t.objects.land);
  const ringLOD = [[2000, dropSmall(land110, 2e-5)], [3600, dropSmall(land, 2e-5)], [Infinity, dropSmall(land, 1e-6)]];
  const countries = topojson.feature(countries50, countries50.objects.countries).features;
  const borders = topojson.mesh(countries50, countries50.objects.countries, (a, b) => a !== b);
  const states = topojson.feature(states10, states10.objects.states).features;
  const fixWinding = g => (d3.geoArea(g) > 2 * Math.PI ? { ...g, coordinates: g.coordinates.map(r => r.slice().reverse()) } : g);
  const GEO = {
    land,
    purchase: fixWinding(geo.purchase),
    mississippi: geo.mississippi, ohio: geo.ohio, rivers: geo.rivers, lakes: geo.lakes,
    country: id => countries.find(c => c.id === id),
    states: names => ({ type: 'FeatureCollection', features: states.filter(s => names.includes(s.properties.name)) }),
    state: name => states.find(s => s.properties.name === name),
  };
  // move a shape across the globe without distorting it (equal-area projection keeps its true size)
  const moveGeo = (f, to, spin = 0) => {
    const from = d3.geoCentroid(f), rA = d3.geoRotation([-from[0], -from[1], spin]), rB = d3.geoRotation([-to[0], -to[1]]);
    const mv = c => typeof c[0] === 'number' ? rB.invert(rA(c)) : c.map(mv);
    const g = f.geometry || f; return { type: g.type, coordinates: mv(g.coordinates) };
  };
  const resolve = g => {
    if (typeof g === 'string') return GEO[g] || SG[g];
    let f = g.country ? GEO.country(g.country) : g.country10 ? countries10.find(c => c.id === g.country10) : g.states ? GEO.states(g.states)
      : g.state ? GEO.state(g.state) : g.story ? SG[g.story] : g.geo ? resolve(g.geo) : g;
    if (g.moveTo) f = moveGeo(f, g.moveTo, g.spin || 0);
    return f;
  };

  // ---------- projection / camera ----------
  const projection = d3.geoAzimuthalEqualArea().clipExtent([[-320, -320], [W + 320, H + 320]]);
  const path = d3.geoPath(projection);
  const graticule = d3.geoGraticule().step([10, 10])();
  // van Wijk & Nuij optimal zoom path: zooms out on long moves, so a flight never smears across the map
  const zoomPath = (w0, w1, d) => {
    const rho = 1.25, r2 = rho * rho, r4 = r2 * r2;
    if (d < 1e-9) { const S_ = Math.log(w1 / w0) / rho; return k => [k, w0 * Math.exp(rho * k * S_)]; }
    const b0 = (w1 * w1 - w0 * w0 + r4 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r4 * d * d) / (2 * w1 * r2 * d);
    const z0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), z1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S_ = (z1 - z0) / rho;
    return k => { const s_ = k * S_, c0 = Math.cosh(z0);
      return [w0 / (r2 * d) * (c0 * Math.tanh(rho * s_ + z0) - Math.sinh(z0)), w0 * c0 / Math.cosh(rho * s_ + z0)]; };
  };
  const flights = new Map();
  function camera(t) {
    const K = S.camera;
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1];
    let lon, lat, sc;
    if (b[4] === 'fly') {
      if (!flights.has(i)) {
        const gi = d3.geoInterpolate([a[1], a[2]], [b[1], b[2]]), d = d3.geoDistance([a[1], a[2]], [b[1], b[2]]);
        flights.set(i, { gi, zp: zoomPath(W / a[3], W / b[3], d), d });
      }
      const f = flights.get(i), k = E.io(prog(t, a[0], b[0])), [u, w] = f.zp(k);
      [lon, lat] = f.gi(f.d < 1e-9 ? k : clamp(u)); sc = Math.min(W / w, 1e6);
      if (Math.abs(lon - a[1]) > 180) lon += lon < a[1] ? 360 : -360;
    } else {
      const k = (E[b[4] || 'io'])(prog(t, a[0], b[0]));
      lon = lerp(a[1], b[1], k); lat = lerp(a[2], b[2], k);
      sc = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), k));
    }
    let shake = 0;
    for (const s of S.shakes || []) { const p = prog(t, s[0], s[0] + .35); if (p > 0 && p < 1) shake += Math.sin(p * 40) * (1 - p) * s[1]; }
    projection.rotate([-lon, -lat]).scale(sc * (1 + shake * .004)).translate([W / 2 + shake, S.focusY || 1000]);
    // spherical clip just beyond the frame: avoids fill artifacts from far-away polygons at extreme zoom
    projection.clipAngle(Math.min(179.9, Math.max(.3, 3000 / sc * 180 / Math.PI)));
    return { lon, lat, sc };
  }

  // ---------- defs: patterns, clips, filters ----------
  const defs = el('defs');
  defs.innerHTML = `
    <pattern id="water" width="12" height="9" patternUnits="userSpaceOnUse">
      <rect width="12" height="9" fill="#e6dfcf"/><line x1="0" y1="4.5" x2="12" y2="4.5" stroke="#6d675a" stroke-width="1.15" stroke-opacity=".55"/></pattern>
    <pattern id="gold" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <rect width="9" height="9" fill="#dca933"/><circle cx="4.5" cy="4.5" r="1.7" fill="#a5761b" fill-opacity=".75"/></pattern>
    <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="10" height="10" fill="#e9e2d0"/><line x1="0" y1="0" x2="0" y2="10" stroke="#2a2620" stroke-width="2.2" stroke-opacity=".55"/></pattern>
    <pattern id="redhatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <rect width="9" height="9" fill="#e7c3b5"/><line x1="0" y1="0" x2="0" y2="9" stroke="#b23b2b" stroke-width="3"/></pattern>
    <pattern id="goldhatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="9" height="9" fill="#f0dcae"/><line x1="0" y1="0" x2="0" y2="9" stroke="#a5761b" stroke-width="2.4"/></pattern>
    <pattern id="blue" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <rect width="9" height="9" fill="#2f5a80"/><circle cx="4.5" cy="4.5" r="1.6" fill="#1d3b57" fill-opacity=".8"/></pattern>
    <pattern id="red" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <rect width="9" height="9" fill="#b23b2b"/><circle cx="4.5" cy="4.5" r="1.6" fill="#7e2418" fill-opacity=".8"/></pattern>
    <pattern id="ink" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="10" height="10" fill="#3a352d"/><line x1="0" y1="0" x2="0" y2="10" stroke="#6b6354" stroke-width="2.4"/></pattern>
    <pattern id="moon" width="12" height="12" patternUnits="userSpaceOnUse">
      <rect width="12" height="12" fill="#bdb6a6"/><circle cx="3" cy="4" r="1.4" fill="#8f897b"/><circle cx="9" cy="9" r="2" fill="#a29b8c"/></pattern>
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3"/>
      <feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>
    <filter id="distress" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="11" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.45" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
    <clipPath id="landclip"><path id="landclipPath"/></clipPath>`;
  const landClipPath = document.getElementById('landclipPath');

  // ---------- base layers ----------
  el('rect', { width: W, height: H, fill: 'url(#water)' });
  const base = el('g', qs.has('norough') ? {} : { filter: 'url(#rough)' });
  const RINGS = qs.has('norings') ? [] : [64, 50, 38, 27, 17, 8];
  const rings = RINGS.map((w, i) => {
    const g = el('g', {}, base);
    const o = .2 + .45 * (i / (RINGS.length - 1));
    return [el('path', { fill: 'none', stroke: `rgba(70,64,52,${o})`, 'stroke-width': w + 1.3, 'stroke-linejoin': 'round' }, g),
            el('path', { fill: 'none', stroke: '#e8e1d1', 'stroke-width': w - 1.3, 'stroke-linejoin': 'round' }, g)];
  });
  const landPath = el('path', { fill: '#f2ede1' }, base);
  const lakesPath = el('path', { fill: 'url(#water)', stroke: '#4a4538', 'stroke-width': 1.4 }, base);
  const gratPath = el('path', { fill: 'none', stroke: 'rgba(42,38,32,.32)', 'stroke-width': 1.2, 'stroke-dasharray': '7 6' });
  const fills = el('g', { 'clip-path': 'url(#landclip)' });
  const bordersPath = el('path', { fill: 'none', stroke: 'rgba(42,38,32,.55)', 'stroke-width': 1.6, 'stroke-dasharray': '10 5 2 5' });
  const coastPath = el('path', { fill: 'none', stroke: '#2a2620', 'stroke-width': 2.2, 'stroke-linejoin': 'round', ...(qs.has('norough') ? {} : { filter: 'url(#rough)' }) });
  const riversPath = el('path', { fill: 'none', stroke: 'rgba(52,62,74,.75)', 'stroke-width': 1.8, 'stroke-linecap': 'round' });
  const layerTop = el('g');

  // ---------- scene objects ----------
  let clipN = 0;
  const highlights = (S.highlights || []).map(h => {
    const g = el('g', {}, h.noclip ? layerTop : fills);  // noclip: ghost shapes drawn over sea too
    let clip = null;
    if (h.reveal) {
      const cp = el('clipPath', { id: 'rv' + (++clipN) }, defs);
      clip = el('circle', { r: 0 }, cp); g.setAttribute('clip-path', `url(#rv${clipN})`);
    }
    const p = el('path', { fill: `url(#${h.style || 'gold'})` }, g);
    const edge = h.edge === false ? null : el('path', { fill: 'none', stroke: h.edgeColor || '#2a2620', 'stroke-width': h.edgeWidth || 2.6 }, g);
    const geo0 = resolve(h.geo);
    return { ...h, geo: geo0, geo0, c0: h.fly ? (h.fly.from || d3.geoCentroid(geo0)) : null, g, p, edge, clip };
  });
  const outlines = (S.outlines || []).map(o => ({ ...o, geo: resolve(o.geo),
    p: el('path', { fill: 'none', stroke: o.color || '#2a2620', 'stroke-width': o.width || 3.4, 'stroke-dasharray': o.dash || '14 8', 'stroke-linejoin': 'round' }, layerTop) }));
  const flows = (S.flows || []).map(f => ({ ...f, geo: resolve(f.geo),
    under: el('path', { fill: 'none', stroke: '#f2ede1', 'stroke-width': (f.width || 6) + 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, layerTop),
    p: el('path', { fill: 'none', stroke: f.color || '#24425e', 'stroke-width': f.width || 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '18 12' }, layerTop) }));
  const stateGroup = S.stateBorders ? el('g', { 'clip-path': 'url(#landclip)' }, layerTop) : null;
  const stateObjs = S.stateBorders ? S.stateBorders.names.map(n => ({ f: GEO.state(n),
    p: el('path', { fill: 'none', stroke: '#2a2620', 'stroke-width': 2.4, 'stroke-dasharray': '3 5', 'stroke-linecap': 'round' }, stateGroup) })) : [];
  const ridges = (S.ridges || []).map(r => ({ ...r, g: el('g', {}, layerTop) }));
  const routes = (S.routes || []).map(r => ({ ...r,
    p: el('path', { fill: 'none', stroke: r.color || '#2a2620', 'stroke-width': r.width || 4.5, 'stroke-dasharray': '16 10', 'stroke-linecap': 'round' }, layerTop),
    head: el('circle', { r: 11, fill: r.color || '#2a2620', stroke: '#f2ede1', 'stroke-width': 4 }, layerTop) }));
  const marks = (S.marks || []).map(m => {
    const g = el('g', {}, layerTop);
    const col = m.kind === 'xred' ? '#b23b2b' : '#2a2620';
    const s = m.size || 16;
    const pulse = m.kind === 'pulse' ? el('circle', { fill: 'none', stroke: '#b23b2b', 'stroke-width': 4 }, g) : null;
    const a = el('path', { d: `M${-s},${-s}L${s},${s}`, stroke: col, 'stroke-width': m.kind === 'xred' ? 11 : 6, 'stroke-linecap': 'round' }, g);
    const b = el('path', { d: `M${s},${-s}L${-s},${s}`, stroke: col, 'stroke-width': m.kind === 'xred' ? 11 : 6, 'stroke-linecap': 'round' }, g);
    for (const n of [a, b]) { n.setAttribute('pathLength', 1); n.setAttribute('stroke-dasharray', '1 1'); }
    return { ...m, g, a, b, pulse };
  });
  const labels = (S.labels || []).map(l => {
    const n = el('text', { class: 'lbl ' + (l.cls || '') }, layerTop);
    n.style.fontSize = (l.size || 34) + 'px'; n.textContent = l.text; return { ...l, n };
  });
  const tags = (S.tags || []).map(tg => ({ ...tg, n: div('tag ' + (tg.cls || ''), typeof tg.text === 'string' ? tg.text : '') }));
  const cards = (S.cards || []).map(c => {
    const n = div('card', `<div class="fig">${c.fig}</div><div class="main"></div>${c.sub ? `<div class="sub">${c.sub}</div>` : ''}`);
    return { ...c, n, main: n.querySelector('.main') };
  });
  const quotes = (S.quotes || []).map(q => ({ ...q, n: div('quote', `<div class="q">${q.html}</div><div class="who">${q.who}</div>`) }));
  const stamps = (S.stamps || []).map(s => ({ ...s, n: div('stamp', s.html) }));
  const charts = (S.charts || []).map(c => {
    const n = div('ichart ' + (c.cls || ''), `${c.title ? `<div class="ttl">${c.title}</div>` : ''}${c.year ? '<div class="yr"></div>' : ''}<div class="body"></div>${c.note ? `<div class="note">${c.note}</div>` : ''}`);
    n.style.left = (c.x ?? 60) + 'px'; n.style.top = (c.y ?? 560) + 'px'; n.style.width = (c.w ?? 880) + 'px';
    const body = n.querySelector('.body'), yr = n.querySelector('.yr');
    const rowH = c.rowH || 92;
    if (c.type === 'stack') {
      body.style.height = (c.h || 300) + 'px';
      const track = div('track', '', body), tot = c.total ? div('total', `<span>${c.totalLabel || ''}</span>`, body) : null;
      const segs = c.items.map(it => ({ ...it, seg: div('seg ' + (it.cls || ''), '', track), lab: div('slab ' + (it.cls || ''), '', body) }));
      return { ...c, n, body, track, tot, segs };
    }
    body.style.height = (c.items.length * rowH) + 'px';
    const rows = c.items.map(it => {
      const r = div('row', `<div class="lab">${it.label}</div><div class="bar ${it.cls || ''}"></div><div class="val"></div>`, body);
      return { ...it, r, bar: r.querySelector('.bar'), val: r.querySelector('.val') };
    });
    return { ...c, n, body, yr, rows, rowH };
  });
  const drawChart = (c, t) => {
    const v = vis(t, c.show, .35, .3); c.n.style.opacity = v; c.n.style.display = v ? '' : 'none'; if (!v) return;
    const kin = E.out(prog(t, c.show[0], c.show[0] + .45));
    c.n.style.transform = `translateY(${(1 - kin) * 60}px) rotate(${(c.rot || -.6) - (1 - kin) * 2}deg)`;
    const fmt = c.fmt || (x => x.toFixed(1));
    if (c.type === 'stack') {
      const W_ = c.w - 80; let x = 0;
      for (const sgm of c.segs) {
        const k = E.io(prog(t, sgm.t, sgm.t + (c.grow || .8))), w = sgm.value / c.total * W_ * k;
        sgm.seg.style.left = x + 'px'; sgm.seg.style.width = w + 'px'; sgm.seg.style.opacity = k > 0 ? 1 : 0;
        sgm.lab.style.left = (x + 4) + 'px'; sgm.lab.style.top = (162 + (sgm.row || 0) * 60) + 'px'; sgm.lab.style.opacity = E.out(prog(t, sgm.t + .3, sgm.t + .7));
        sgm.lab.innerHTML = `${sgm.label}<b>${fmt(sgm.value * k)}</b>`; x += w;
      }
      if (c.tot) { const k = E.out(prog(t, c.totalAt ?? c.show[0], (c.totalAt ?? c.show[0]) + .6)); c.tot.style.opacity = k; c.tot.style.width = W_ * k + 'px'; }
      return;
    }
    const m = c.morph ? E.io(prog(t, c.morph[0], c.morph[1])) : 0;
    const val = r => (r.to == null ? r.from ?? r.value : lerp(r.from, r.to, m));
    const rank = key => [...c.rows].sort((a, b) => key(b) - key(a));
    const r0 = rank(r => r.from ?? r.value), r1 = rank(r => r.to ?? r.from ?? r.value);
    const max = c.max || Math.max(...c.rows.map(r => Math.max(r.from ?? r.value, r.to ?? 0)));
    if (c.yr) c.yr.textContent = Math.round(lerp(c.year[0], c.year[1], m));
    for (const r of c.rows) {
      const kin2 = E.out(prog(t, r.t ?? c.show[0], (r.t ?? c.show[0]) + (c.grow || .7)));
      const y = lerp(r0.indexOf(r), r1.indexOf(r), m) * c.rowH;
      r.r.style.transform = `translateY(${y}px)`; r.r.style.opacity = clamp(kin2 * 3);
      const x = val(r) * kin2; r.bar.style.width = Math.max(4, x / max * (c.barW || 500)) + 'px';
      r.val.textContent = fmt(x);
    }
  };
  const capEl = div('cap');
  if (SAFE) {
    div('safe').style.cssText = 'left:0;top:0;width:1080px;height:220px;background:rgba(255,0,80,.12)';
    div('safe').style.cssText = 'left:0;top:1500px;width:1080px;height:420px;background:rgba(255,0,80,.12)';
    div('safe').style.cssText = 'left:940px;top:220px;width:140px;height:1280px;background:rgba(255,0,80,.12)';
  }

  // ---------- captions from timing.json: chunks of <=4 words, word-level highlight ----------
  const capChunks = [];
  for (const line of timing.lines) {
    const words = (line.cap || line.text).split(/\s+/);
    const weight = w => w.replace(/[^\w]/g, '').length + 2 + (/[.,:?!]$/.test(w) ? 3 : 0);
    const total = words.reduce((s, w) => s + weight(w), 0);
    let acc = 0; const ws = words.map(w => { const a = acc; acc += weight(w); return { w, s: line.start + (line.end - line.start) * a / total, e: line.start + (line.end - line.start) * acc / total }; });
    let cur = [];
    const clen = a => a.reduce((s, x) => s + x.w.length + 1, 0);
    ws.forEach((x, i) => { cur.push(x); if (cur.length >= 4 || (i + 1 < ws.length && clen(cur) + ws[i + 1].w.length > 24) || /[.:?!]$/.test(x.w) || /,$/.test(x.w) && cur.length >= 2 || i === ws.length - 1) { capChunks.push(cur); cur = []; } });
  }
  capChunks.forEach((c, i) => { c.start = c[0].s; c.end = i + 1 < capChunks.length && capChunks[i + 1][0].s - c[c.length - 1].e < .5 ? capChunks[i + 1][0].s : c[c.length - 1].e + .25; });
  const fmtCaps = s => s.replace(/eighteen-oh-three/i, '1803');

  // ---------- frame ----------
  function place(n, x, y) { n.style.left = x + 'px'; n.style.top = y + 'px'; }
  const P = ll => projection(ll);

  window.renderFrame = function (tv) {
    const t = toScene(tv);
    const cam = camera(t);
    const det = S.detail && cam.sc >= S.detail.from;
    let landGeo = det ? (S.detail.land === 'land10' ? land10 : SG[S.detail.land]) : land;
    if (det && S.detail.extra) landGeo = { type: 'FeatureCollection', features: [...(landGeo.features || [landGeo]), ...S.detail.extra.map(k => SG[k])] };
    const landD = path(landGeo);
    const ringGeo = det ? null : ringLOD.find(([s]) => cam.sc < s)[1];
    const ringD = det ? landD : path(ringGeo);
    for (const [a, b] of rings) { a.setAttribute('d', ringD); b.setAttribute('d', ringD); }
    landPath.setAttribute('d', landD); landClipPath.setAttribute('d', landD); coastPath.setAttribute('d', landD);
    lakesPath.setAttribute('d', path(GEO.lakes));
    gratPath.setAttribute('d', path(graticule));
    bordersPath.setAttribute('d', det && S.detail.borders === false ? '' : path(det && borders10 ? borders10 : borders));
    riversPath.setAttribute('d', S.rivers === false ? '' : path(GEO.rivers));
    riversPath.style.opacity = clamp((cam.sc - 700) / 500);
    lakesPath.style.display = S.lakes === false ? 'none' : '';

    for (const h of highlights) {
      const v = vis(t, h.show, h.fade || .5);
      h.g.style.opacity = v * (h.noclip ? (h.opacity || .8) : 1); if (!v) continue;
      if (h.fly) { const k = E.io(prog(t, h.fly.t[0], h.fly.t[1]));
        h.geo = moveGeo(h.geo0, d3.geoInterpolate(h.c0, h.fly.to)(k), (h.fly.spin || 0) * k); }
      const d = path(h.geo); h.p.setAttribute('d', d); if (h.edge) h.edge.setAttribute('d', d);
      if (h.clip) {
        const c = P(h.reveal.from) || [W / 2, H / 2];
        const k = E.out(prog(t, h.show[0], h.show[0] + (h.reveal.dur || 1.4)));
        h.clip.setAttribute('cx', c[0]); h.clip.setAttribute('cy', c[1]); h.clip.setAttribute('r', k * 2400);
      }
    }
    for (const o of outlines) {
      const v = vis(t, o.show); o.p.style.opacity = v; if (!v) continue;
      o.p.setAttribute('d', path(o.geo));
      if (o.trace) { const len = o.p.getTotalLength(); const k = E.io(prog(t, o.trace[0], o.trace[1]));
        o.p.setAttribute('stroke-dasharray', `${len * k} ${len + 10}`); }
    }
    for (const f of flows) {
      const v = vis(t, f.show); f.p.style.opacity = f.under.style.opacity = v; if (!v) continue;
      const d = path(f.geo); f.p.setAttribute('d', d); f.under.setAttribute('d', d);
      const len = f.p.getTotalLength(); const k = E.io(prog(t, f.show[0], f.show[0] + (f.grow || 1.8)));
      f.p.setAttribute('stroke-dasharray', k < 1 ? `18 12` : '18 12');
      f.p.setAttribute('stroke-dashoffset', -t * 60);
      f.under.setAttribute('stroke-dasharray', `${len * k} ${len}`);
      f.p.style.clipPath = ''; f.p.setAttribute('mask', ''); f.p.style.strokeOpacity = 1;
      // grow-in: hide the part not yet drawn by reusing dash on a wrapper
      if (k < 1) { f.p.setAttribute('stroke-dasharray', `${len * k} ${len}`); f.p.setAttribute('stroke-dashoffset', 0); }
    }
    if (S.stateBorders) {
      const sb = S.stateBorders;
      stateObjs.forEach((s, i) => {
        const t0 = sb.show[0] + i * (sb.stagger || .12);
        const v = vis(t, [t0, sb.show[1]], .25);
        s.p.style.opacity = v; if (v) s.p.setAttribute('d', path(s.f));
      });
    }
    for (const r of ridges) {
      const v = vis(t, r.show); r.g.style.opacity = v; if (!v) continue;
      r.g.innerHTML = r.points.map(ll => { const p = P(ll); return p ? `<path d="M${p[0] - 13},${p[1] + 7}L${p[0]},${p[1] - 9}L${p[0] + 13},${p[1] + 7}" fill="none" stroke="#2a2620" stroke-width="3" stroke-linejoin="round"/>` : ''; }).join('');
    }
    for (const r of routes) {
      const v = vis(t, r.show); r.p.style.opacity = r.head.style.opacity = v; if (!v) continue;
      const k = E.io(prog(t, r.draw[0], r.draw[1]));
      const interp = d3.geoInterpolate(r.from, r.to);
      const pts = d3.range(0, 61).map(i => interp(i / 60 * k));
      r.p.setAttribute('d', path({ type: 'LineString', coordinates: pts }));
      const hp = P(interp(k)); if (hp) { r.head.setAttribute('cx', hp[0]); r.head.setAttribute('cy', hp[1]); }
    }
    for (const m of marks) {
      const v = vis(t, m.show, .05); m.g.style.opacity = v; if (!v) continue;
      const p = P(m.at); if (!p) { m.g.style.opacity = 0; continue; }
      m.g.setAttribute('transform', `translate(${p[0]},${p[1]})`);
      const k1 = E.out(prog(t, m.show[0], m.show[0] + .18)), k2 = E.out(prog(t, m.show[0] + .14, m.show[0] + .32));
      m.a.setAttribute('stroke-dashoffset', 1 - k1); m.b.setAttribute('stroke-dashoffset', 1 - k2);
      if (m.pulse) { const ph = ((t - m.show[0]) % 1.4) / 1.4; m.pulse.setAttribute('r', 14 + ph * 60); m.pulse.setAttribute('stroke-opacity', (1 - ph) * .9); }
    }
    for (const l of labels) {
      let v = vis(t, l.show, .5, .4);
      if (l.minSc) v *= clamp((cam.sc - l.minSc) / (l.minSc * .25));
      if (l.maxSc) v *= clamp((l.maxSc - cam.sc) / (l.maxSc * .2));
      l.n.style.opacity = v; if (!v) continue;
      const p = P(typeof l.at === 'function' ? l.at(t) : l.at); if (!p) { l.n.style.opacity = 0; continue; }
      l.n.setAttribute('transform', `translate(${p[0]},${p[1]}) rotate(${l.rotate || 0})`);
    }
    for (const tg of tags) {
      const v = vis(t, tg.show, .2); tg.n.style.opacity = v; if (!v) { tg.n.style.display = 'none'; continue; }
      tg.n.style.display = '';
      const p = tg.screen ? tg.screen : P(typeof tg.at === 'function' ? tg.at(t) : tg.at); if (!p) { tg.n.style.display = 'none'; continue; }
      if (typeof tg.text === 'function') tg.n.textContent = tg.text(t);
      if (tg.strike) tg.n.style.setProperty('--s', E.out(prog(t, tg.strike[0], tg.strike[1])));
      const k = E.back(prog(t, tg.show[0], tg.show[0] + .3));
      place(tg.n, p[0] + (tg.dx || 0), p[1] + (tg.dy || 0));
      tg.n.style.transform = `translateY(-50%) rotate(${tg.rot || -2}deg) scaleX(${.2 + .8 * k})`;
    }
    for (const c of cards) {
      const v = vis(t, c.show, .28, .22); c.n.style.opacity = v; c.n.style.display = v ? '' : 'none'; if (!v) continue;
      c.main.innerHTML = typeof c.main_ === 'function' ? c.main_(t) : (typeof c.text === 'function' ? c.text(t) : c.text);
      const k = E.out(prog(t, c.show[0], c.show[0] + .35));
      c.n.style.transform = `translateY(${(1 - k) * -40}px) rotate(${-1.2 + (1 - k) * -3}deg)`;
    }
    for (const q of quotes) {
      const v = vis(t, q.show, .3, .25); q.n.style.opacity = v; q.n.style.display = v ? '' : 'none'; if (!v) continue;
      const k = E.out(prog(t, q.show[0], q.show[0] + .4));
      q.n.style.transform = `translateY(${(1 - k) * 40}px) rotate(${.8 - (1 - k) * 2}deg)`;
    }
    for (const s of stamps) {
      const v = vis(t, s.show, .08, .25); s.n.style.opacity = v * .93; s.n.style.display = v ? '' : 'none'; if (!v) continue;
      const k = E.out(prog(t, s.show[0], s.show[0] + .16));
      place(s.n, s.x, s.y); s.n.style.transform = `translate(-50%,-50%) rotate(${s.rot || -12}deg) scale(${2.4 - 1.4 * k})`;
    }
    // captions
    const ch = capChunks.find(c => tv >= c.start && tv < c.end);
    if (!ch || t < (S.captionsFrom || 0)) capEl.innerHTML = '';
    else if (S.kinetic === false) capEl.innerHTML = ch.map(w => `<span class="${tv >= w.s - .05 ? 'on' : ''}">${fmtCaps(w.w)}</span>`).join(' ');
    else {
      const ke = E.out(prog(tv, ch.start, ch.start + .18));
      capEl.style.transform = `translateY(${(1 - ke) * 26}px)`; capEl.style.opacity = ke;
      capEl.innerHTML = ch.map(w => { const k = prog(tv, w.s - .06, w.s + .16), on = tv >= w.s - .06;
        const sc = on ? .86 + .14 * E.back(k) : .94;
        return `<span class="k ${on ? 'on' : ''}" style="transform:scale(${sc.toFixed(3)}) rotate(${on ? (1 - k) * -3 : 0}deg)">${fmtCaps(w.w)}</span>`; }).join(' ');
    }
    for (const c of charts) drawChart(c, t);
    if (S.update) S.update(t, { projection, path, svg, overlay, el, div, E, prog, clamp, lerp, vis, cam });
    return true;
  };

  window.SCENE_META = { duration: NEW_DUR, cues: (S.cues || []).map(([c, k]) => [+toVoice(c).toFixed(3), k]), fps: S.fps || 30 };
  await document.fonts.ready;
  window.renderFrame(+(qs.get('t') || 0));
  window.READY = true;
})();
