{
  const E = window.RampaEngine;
  const I = window.RampaI18n;
  const PX = 2; // px per minute on the door board
  const VIEWS = ['tower', 'book', 'driver', 'labour', 'insights'];
  const NAV = [['ops', ['tower', 'book', 'driver']], ['plan', ['labour', 'insights']]];

  const store = {
    get(k, d) { try { const v = localStorage.getItem('rampa.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rampa.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  const S = {
    lang: store.get('lang', (navigator.language || 'en').startsWith('de') ? 'de' : 'en'),
    site: store.get('site', 'KS'),
    seed: 5, now: 640, playing: false, speed: 1, view: 'tower',
    sel: null, scen: null, plan: null, flash: [], deltas: {}, zone: 'ambient',
    form: { supplier: 'S04', carrier: 'C03', pallets: 14, mixedPallets: 8, cartons: 450, asn: false, temp: 'ambient', adr: false, side: false, epal: 0 },
    pick: null, booked: null,
    drv: { id: null, lang: null, step: 0, late: null, lateRes: null },
    toast: null
  };
  let day, baseDay;

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = () => (S.lang === 'de' ? 'de-DE' : 'en-GB');
  const hm = (m) => { m = Math.round(m); const h = Math.floor(m / 60) % 24; const mm = ((m % 60) + 60) % 60; return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  const num = (n, d) => new Intl.NumberFormat(loc(), { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }).format(n);
  const eur = (n) => new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const pad = (h) => String(h).padStart(2, '0');
  const t = (k, p) => {
    let s = (I.ui[S.lang] && I.ui[S.lang][k]) || I.ui.en[k] || k;
    if (p) for (const x in p) s = s.split('{' + x + '}').join(p[x]);
    return s;
  };
  const dt = (lang, k, p) => {
    let s = (I.driver[lang] && I.driver[lang][k]) || I.driver.en[k] || k;
    if (p) for (const x in p) s = s.split('{' + x + '}').join(p[x]);
    return s;
  };
  const site = () => E.SITES[S.site];
  const sup = (id) => E.supplierById(id);
  const car = (id) => E.carrierById(id);
  const supModel = (s) => ({ factor: s.factor, dataQuality: s.dq });
  const byId = (id) => day.bookings.find((b) => b.id === id);
  const zoneOf = (b) => E.DOORS[b.door - 1].zone;
  const hazmat = (b) => E.DOORS[b.door - 1].adr;
  const status = (b) => E.statusAt(b, S.now);

  /* icons: 24px stroke paths */
  const P = {
    tower: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    book: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14v5M9.5 16.5h5"/>',
    driver: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    labour: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    insights: '<path d="M3 3v18h18M8 17v-4M13 17V7M18 17v-7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    truck: '<path d="M10 17h4V5H2v12h3M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M21 11.1V12a9 9 0 1 1-5.3-8.2"/><path d="m21 4-9 9-3-3"/>',
    gauge: '<path d="m12 14 4-4M3.3 19a10 10 0 1 1 17.4 0"/>',
    euro: '<path d="M4 10h11M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
    yard: '<path d="M22 8.4V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.4a2 2 0 0 1 1.3-1.9l8-3.2a2 2 0 0 1 1.4 0l8 3.2A2 2 0 0 1 22 8.4Z"/><path d="M6 18h12M6 14h12M6 10h12v12H6z"/>',
    spark: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 3v4M17 5h4"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    gantt: '<path d="M8 6h10M5 12h9M11 18h8"/>',
    snow: '<path d="M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"/>',
    thermo: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    package: '<path d="m7.5 4.3 9 5.2M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7Z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  const ic = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  /* ---------- data ---------- */
  function shiftsWithDeltas() {
    const sh = E.defaultShifts();
    for (const z of E.ZONES) for (let h = 5; h < 22; h++) {
      const d = (S.deltas[z] || {})[h < 13 ? 'early' : 'late'] || { f: 0, h: 0 };
      sh[z][h].forklift = Math.max(0, sh[z][h].forklift + d.f);
      sh[z][h].hand = Math.max(0, sh[z][h].hand + d.h);
    }
    return sh;
  }
  function regenerate() {
    day = E.generateDay(S.seed, S.site);
    baseDay = E.clone(day);
    day.shifts = shiftsWithDeltas();
    E.simulate(day);
    S.sel = null; S.plan = null; S.scen = null; S.booked = null; S.pick = null;
    S.drv = { id: null, lang: null, step: 0, late: null, lateRes: null };
    findScenario();
  }
  function findScenario() {
    S.scen = 'loading';
    setTimeout(() => {
      const s = E.bestDelayScenario(day, S.now, 60);
      S.scen = s ? { id: s.id, delay: 60, at: S.now } : null;
      if (S.view === 'tower') renderRail();
    }, 60);
  }
  function alertItems() {
    const out = [];
    const lab = E.labourPlan(day, day.shifts, S.now).filter((r) => r.short && r.hour * 60 + 60 > S.now && r.hour * 60 < S.now + 120);
    for (const r of lab.slice(0, 2)) {
      const f = Math.max(0, r.forklift.need - r.forklift.have), h = Math.max(0, r.hand.need - r.hand.have);
      out.push(`<li class="warn"><span class="aic">${ic('labour')}</span><b>${t('al.labour', { zone: t('zone.' + r.zone), h: pad(r.hour) })}</b><span>${t('al.labourText', { f: num(f, 1), h: num(h, 1) })}</span><a href="#labour" class="lnk">${t('al.openLabour')} →</a></li>`);
    }
    for (const b of day.bookings.filter((x) => status(x) === 'late' && x.track && x.arr > S.now).slice(0, 3)) {
      out.push(`<li class="bad"><span class="aic">${ic('clock')}</span><b>${t('al.late', { plate: esc(b.plate) })}</b><span>${t('al.lateText', { eta: hm(b.arr), slot: hm(b.start), m: b.arr - b.start })}</span><button class="lnk" data-act="replan" data-id="${b.id}" data-d="0">${t('al.replan')} →</button></li>`);
    }
    for (const b of day.bookings.filter((x) => status(x) === 'noshow' && S.now - x.start < 90).slice(0, 2)) {
      out.push(`<li><span class="aic">${ic('x')}</span><b>${t('al.noshow', { plate: esc(b.plate) })}</b><span>${t('al.noshowText', { slot: hm(b.start), door: b.door })}</span></li>`);
    }
    return out;
  }

  /* ---------- shell ---------- */
  function brandMark(sz) {
    return `<svg viewBox="0 0 32 32" width="${sz || 28}" height="${sz || 28}" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2d5bff"/><path d="M7 23V11l9-4 9 4v12" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 23v-7h10v7" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M11 19.5h10" stroke="#fff" stroke-width="1.6" opacity=".7"/><circle cx="25.5" cy="7" r="3" fill="#34d399" stroke="#0a0f1d" stroke-width="1.5"/></svg>`;
  }
  function renderSide() {
    const n = alertItems().length;
    $('#side').innerHTML = `
      <a class="brand" href="#tower">${brandMark()}<span>RAMPA</span><small>Dock OS</small></a>
      <label class="sitebox"><span>${t('site')}</span><select id="siteSel">${Object.values(E.SITES).map((s) => `<option value="${s.id}" ${s.id === S.site ? 'selected' : ''}>${esc(s.name)} · ${s.country}</option>`).join('')}</select></label>
      <nav class="navs" aria-label="${t('views')}">${NAV.map(([g, vs]) => `<div class="navg"><b>${t('nav.g.' + g)}</b>${vs.map((v) => `<a href="#${v}" class="${S.view === v ? 'on' : ''}" ${S.view === v ? 'aria-current="page"' : ''}>${ic(v)}<span class="lbl">${t('nav.' + v)}</span>${v === 'tower' && n ? `<em>${n}</em>` : ''}</a>`).join('')}</div>`).join('')}</nav>
      <div class="feeds"><b>${t('feeds')}</b><ul>${[['feed.tel', '2 s'], ['feed.asn', '1 min'], ['feed.wms', '30 s']].map(([k, v]) => `<li><i></i>${t(k)}<span>${v}</span></li>`).join('')}</ul></div>
      <div class="user"><span class="av">SL</span><div><b>${t('role')}</b><span>${esc(site().name)}</span></div></div>`;
  }
  function renderTop() {
    document.documentElement.lang = S.lang;
    $('#top').innerHTML = `
      <a class="mbrand" href="#tower">${brandMark(26)}RAMPA</a>
      <div class="crumb"><span>${esc(site().name)}</span><b>${t('nav.' + S.view)}</b></div>
      <div class="search" role="search">${ic('search')}<input id="q" type="search" autocomplete="off" placeholder="${t('search')}" aria-label="${t('search')}"><kbd>/</kbd><div id="sres"></div></div>
      <div class="tright">
        <div class="clock" id="clock"></div>
        <div class="seg2" role="group" aria-label="${t('language')}">${['en', 'de'].map((l) => `<button data-act="lang" data-v="${l}" class="${S.lang === l ? 'on' : ''}" aria-pressed="${S.lang === l}">${l.toUpperCase()}</button>`).join('')}</div>
        <a class="ic bell" href="#tower" aria-label="${t('alerts')}">${ic('bell')}<em id="bellc"></em></a>
      </div>`;
    renderClock();
  }
  function renderClock() {
    const el = $('#clock');
    if (!el) return;
    el.innerHTML = `
      <button class="play" data-act="play" aria-label="${S.playing ? t('pause') : t('play')}" title="${S.playing ? t('pause') : t('play')}"><svg viewBox="0 0 24 24" aria-hidden="true">${S.playing ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>' : '<path d="M7 4.5v15l13-7.5z"/>'}</svg></button>
      <output aria-live="off">${hm(S.now)}</output>
      ${S.playing ? `<span class="live"><i></i>${t('live')}</span>` : ''}
      <div class="seg2" role="group" aria-label="${t('speed')}">${[1, 5, 15].map((s) => `<button data-act="speed" data-v="${s}" class="${S.speed === s ? 'on' : ''}" aria-pressed="${S.speed === s}">${s}×</button>`).join('')}</div>
      <input id="time" type="range" min="${E.OPEN}" max="${E.CLOSE}" step="5" value="${S.now}" aria-label="${t('timeOfDay')}">`;
  }
  function updateBell() {
    const n = alertItems().length;
    const el = $('#bellc');
    if (el) { el.textContent = n || ''; el.style.display = n ? '' : 'none'; }
  }

  function route() {
    const h = location.hash.replace('#', '');
    S.view = VIEWS.includes(h) ? h : 'tower';
    renderTop();
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    const v = $('#view');
    const keep = $('.board-scroll');
    const pos = keep ? [keep.scrollLeft, keep.scrollTop] : null;
    ({ tower: renderTower, book: renderBook, driver: renderDriver, labour: renderLabour, insights: renderInsights })[S.view](v);
    const sc = $('.board-scroll');
    if (sc) {
      if (pos) { sc.scrollLeft = pos[0]; sc.scrollTop = pos[1]; } else sc.scrollLeft = Math.max(0, (S.now - E.OPEN - 120) * PX);
    }
    renderSide();
    updateBell();
    renderToast();
  }
  function toast(msg) {
    S.toast = msg;
    renderToast();
    clearTimeout(toast.h);
    toast.h = setTimeout(() => { S.toast = null; renderToast(); }, 4200);
  }
  function renderToast() {
    $('#toast').innerHTML = S.toast ? `<div class="toast" role="status">${ic('check')}${esc(S.toast)}</div>` : '';
  }
  function pageHead(title, sub, right) {
    return `<div class="ph"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right || ''}</div>`;
  }
  function renderSearch(q) {
    const el = $('#sres');
    if (!el) return;
    q = (q || '').trim().toLowerCase();
    if (q.length < 2) { el.innerHTML = ''; return; }
    const hits = day.bookings.filter((b) => !b.cancelled && [b.plate, b.id, sup(b.supplierId).name, car(b.carrierId).name].some((x) => x.toLowerCase().includes(q))).slice(0, 7);
    el.innerHTML = `<div class="sres" role="listbox">${hits.length ? hits.map((b) => `<button role="option" data-act="selGo" data-id="${b.id}"><span class="pl">${esc(b.plate)}</span><span class="mut">${esc(sup(b.supplierId).name)} · ${t('doorN', { n: b.door })} · ${hm(b.start)}</span><span class="chip ${status(b)}">${t('st.' + status(b))}</span></button>`).join('') : `<p class="mut">${t('search.none')}</p>`}</div>`;
  }

  /* ---------- control tower ---------- */
  function spark(vals, color) {
    if (vals.length < 2) return '';
    const max = Math.max(...vals), min = Math.min(...vals), rng = max - min || 1;
    const pts = vals.map((v, i) => [(100 * i) / (vals.length - 1), 30 - (26 * (v - min)) / rng]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const last = pts[pts.length - 1];
    return `<svg class="spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L100 34 L0 34Z" fill="${color}" opacity=".1"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${last[0]}" cy="${last[1]}" r="2.6" fill="${color}" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function renderTower(v) {
    const k = E.kpis(day, S.now);
    const hrs = [];
    for (let m = 360; m < S.now; m += 30) hrs.push(m);
    hrs.push(S.now);
    const series = hrs.map((m) => E.kpis(day, m));
    const col = { bad: 'var(--bad)', good: 'var(--ok)', warn: 'var(--warn)', '': 'var(--pri)' };
    const waitCls = k.avgWait > 50 ? 'bad' : k.avgWait > 35 ? 'warn' : 'good';
    const otCls = k.onTime < 80 ? 'bad' : k.onTime < 90 ? 'warn' : 'good';
    const kp = [
      ['clock', t('kpi.wait'), num(k.avgWait), t('min'), k.avgWait < 70 ? t('kpi.vsEu', { d: 70 - k.avgWait }) : t('kpi.waitNote'), waitCls, 'avgWait'],
      ['truck', t('kpi.turn'), num(k.avgTurn), t('min'), t('kpi.turnNote'), '', 'avgTurn'],
      ['check', t('kpi.ontime'), num(k.onTime), '%', t('kpi.ontimeNote', { n: k.lateEnroute }), otCls, 'onTime'],
      ['gauge', t('kpi.util'), num(k.util), '%', t('kpi.utilNote'), '', 'util'],
      ['euro', t('kpi.fees'), eur(k.fees), '', t('kpi.feesNote', { law: site().rule.law, free: site().rule.free }), k.fees > 0 ? 'bad' : 'good', 'fees'],
      ['yard', t('kpi.live'), `${k.yard} · ${k.unloading}`, '', t('kpi.liveNote', { done: k.done, ns: k.noShows }), '', 'yard']
    ];
    v.innerHTML = `<div class="page tower">
      ${pageHead(t('tower.title', { site: esc(site().name) }), t('tower.sub', { n: num(k.trucks), doors: 36 }), `<span class="sample">${ic('doc')}${t('sample')}</span>`)}
      <div class="kpis">${kp.map(([i, l, val, u, note, cls, key]) => `<div class="card kpi ${cls}"><div class="kh"><span class="ci">${ic(i)}</span>${l}</div><div class="kv">${val}<small>${u}</small></div><div class="kn" title="${esc(note)}">${note}</div>${spark(series.map((s) => s[key]), col[cls])}</div>`).join('')}</div>
      <div id="scen"></div>
      <section class="card">
        <div class="ch"><h2>${ic('map')}${t('map.title')}</h2>${mapStats()}</div>
        <div class="mapwrap">${yardMap()}</div>
        <p class="mut small" style="margin:10px 0 0">${t('map.hint')}</p>
      </section>
      <div class="tg">
        <div class="colm">
          <section class="card">
            <div class="ch"><div><h2>${ic('gantt')}${t('board')}</h2><p class="mut small" style="margin:4px 0 0">${t('board.sub')}</p></div></div>
            <div class="legend">${['planned', 'enroute', 'late', 'yard', 'unloading', 'done', 'noshow'].map((s) => `<span class="lg ${s}"><i></i>${t('st.' + s)}</span>`).join('')}</div>
            <div class="board-scroll" tabindex="0" aria-label="${t('board')}">${board()}</div>
          </section>
        </div>
        <aside class="rail" id="rail"></aside>
      </div>
    </div>
    ${S.sel ? drawer() : ''}`;
    renderRail();
  }

  /* live yard and dock map */
  const ZCOL = { ambient: '#8fa0bb', chilled: '#1ea7d8', frozen: '#7b8cff', hazmat: '#f97316' };
  const STCOL = { unloading: 'var(--s-unl)', yard: '#f5a524', late: 'var(--bad)', enroute: 'var(--pri)', over: 'var(--bad)' };
  const doorX = (d) => 44 + (d - 1) * 25.5 + 12;
  function mapData() {
    const live = day.bookings.filter((b) => !b.cancelled);
    const docked = {};
    for (const b of live) if (status(b) === 'unloading') docked[b.door] = b;
    const yard = live.filter((b) => status(b) === 'yard').sort((a, b) => a.arr - b.arr);
    const gate = live.filter((b) => !b.noShow && b.track && b.arr > S.now && b.arr <= S.now + 15).sort((a, b) => a.arr - b.arr);
    return { docked, yard, gate };
  }
  function mapStats() {
    const m = mapData();
    const nd = Object.keys(m.docked).length;
    return `<div class="mstat"><span><i style="background:var(--s-unl)"></i><b>${nd}</b>${t('map.atDoors')}</span><span><i style="background:#f5a524"></i><b>${m.yard.length}</b>${t('map.inYard')}</span><span><i style="background:var(--pri)"></i><b>${m.gate.length}</b>${t('map.next15')}</span><span><i style="background:var(--line2)"></i><b>${36 - nd}</b>${t('map.free')}</span></div>`;
  }
  function truckV(b, cx, y, fill, prog) {
    return `<g data-act="sel" data-id="${b.id}" tabindex="0" role="button" aria-label="${esc(b.plate)}"><title>${esc(b.plate)} · ${esc(sup(b.supplierId).name)} · ${t('st.' + status(b))}</title>
      <rect class="tr" x="${cx - 10}" y="${y}" width="20" height="64" rx="3" fill="${fill}" opacity=".28" stroke="${fill}" stroke-width="1.2"/>
      ${prog != null ? `<rect x="${cx - 10}" y="${y}" width="20" height="${(64 * prog).toFixed(1)}" rx="3" fill="${fill}"/>` : ''}
      <rect x="${cx - 8}" y="${y + 67}" width="16" height="15" rx="3.5" fill="var(--ink)" opacity=".78"/>
      <rect x="${cx - 6}" y="${y + 77}" width="12" height="3" rx="1" fill="var(--card)" opacity=".6"/></g>`;
  }
  function truckH(b, x, y, fill, label) {
    return `<g data-act="sel" data-id="${b.id}" tabindex="0" role="button" aria-label="${esc(b.plate)}"><title>${esc(b.plate)} · ${esc(sup(b.supplierId).name)} · ${t('st.' + status(b))}</title>
      <rect class="tr" x="${x}" y="${y}" width="52" height="18" rx="3" fill="${fill}" stroke="${fill}" stroke-width="1"/>
      <rect x="${x + 55}" y="${y + 1.5}" width="14" height="15" rx="3.5" fill="var(--ink)" opacity=".78"/>
      <rect x="${x + 65}" y="${y + 4}" width="3" height="10" rx="1" fill="var(--card)" opacity=".6"/>
      ${label ? `<text x="${x}" y="${y + 31}" font-size="9.5" font-weight="600">${label}</text>` : ''}</g>`;
  }
  function yardMap() {
    const m = mapData();
    const groups = [['ambient', 1, 20], ['chilled', 21, 28], ['frozen', 29, 34], ['hazmat', 35, 36]];
    let s = `<svg class="map" viewBox="0 0 1000 470" role="img" aria-label="${t('map.title')}">
      <rect x="0" y="0" width="1000" height="470" rx="12" fill="var(--asphalt)"/>
      <rect x="24" y="16" width="952" height="114" rx="8" fill="var(--roof)" stroke="var(--line2)"/>
      <text class="big" x="44" y="40">${t('map.hall')} · ${esc(site().name)}</text>`;
    for (const [g, a, z] of groups) {
      const x0 = doorX(a) - 12.5, x1 = doorX(z) + 12.5;
      s += `<rect x="${x0}" y="54" width="${x1 - x0}" height="70" rx="5" fill="${ZCOL[g]}" opacity=".12"/>
        <rect x="${x0}" y="54" width="${x1 - x0}" height="3" rx="1.5" fill="${ZCOL[g]}"/>
        <text class="zl" x="${x0 + 7}" y="74">${g === 'hazmat' ? 'ADR' : t('zone.' + g)}${z - a > 3 ? ` · ${a}–${z}` : ''}</text>`;
    }
    for (let d = 1; d <= 36; d++) {
      const cx = doorX(d), door = E.DOORS[d - 1], zc = ZCOL[door.adr ? 'hazmat' : door.zone];
      const b = m.docked[d];
      s += `<text class="dn" x="${cx}" y="114" text-anchor="middle">${d}</text>
        <rect x="${cx - 10.5}" y="124" width="21" height="6" rx="1.5" fill="${b ? zc : 'var(--line2)'}"/>
        <path d="M${cx - 12.5} 134 V218 M${cx + 12.5} 134 V218" stroke="var(--line2)" stroke-width="1" stroke-dasharray="3 4"/>`;
      if (b) {
        const w = Math.max(1, b.aEnd - b.aStart);
        s += truckV(b, cx, 134, STCOL.unloading, Math.min(1, (S.now - b.aStart) / w));
      }
    }
    // road
    s += `<rect x="0" y="232" width="1000" height="40" fill="var(--asphalt2)"/>
      <path d="M0 252 H1000" stroke="var(--line2)" stroke-width="2" stroke-dasharray="14 12"/>
      <text x="30" y="290" font-size="11" font-weight="600">${t('map.yard')}</text>`;
    // yard stalls
    const cols = 8, rows = 3, free = site().rule.free;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = 30 + c * 80, y = 302 + r * 52;
      s += `<rect x="${x - 4}" y="${y - 6}" width="78" height="30" rx="4" fill="none" stroke="var(--line2)" stroke-dasharray="3 4"/>`;
      const b = m.yard[r * cols + c];
      if (b) {
        const w = S.now - b.arr;
        const over = E.waitingCost(b, S.now, site()).onTime && w > free;
        s += truckH(b, x, y, over ? STCOL.over : STCOL.yard, `${esc(b.plate.split(' ')[0])} · ${w}′`);
      }
    }
    if (m.yard.length > rows * cols) s += `<text x="${30 + cols * 80 - 4}" y="300" text-anchor="end" font-size="11" font-weight="600">${t('map.more', { n: m.yard.length - rows * cols })}</text>`;
    // gate
    s += `<rect x="690" y="286" width="286" height="170" rx="8" fill="none" stroke="var(--line2)"/>
      <text x="706" y="306" font-size="11" font-weight="600">${t('map.gate')} · ${t('map.road')}</text>
      <rect x="704" y="380" width="258" height="40" rx="4" fill="var(--asphalt2)"/>
      <path d="M704 400 H962" stroke="var(--line2)" stroke-width="1.5" stroke-dasharray="10 9"/>
      <rect x="900" y="318" width="62" height="44" rx="6" fill="var(--roof)" stroke="var(--line2)"/>
      <text x="931" y="344" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">${t('map.gate')}</text>
      <path d="M884 372 V428" stroke="#f5a524" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 5"/>`;
    m.gate.slice(0, 3).forEach((b, i) => {
      const x = 800 - i * 86;
      s += truckH(b, x, 391, b.arr > b.start + E.TOL ? STCOL.late : STCOL.enroute, '');
      s += `<text x="${x}" y="376" font-size="9.5" font-weight="600">${esc(b.plate.split(' ')[0])} · ${hm(b.arr)}</text>`;
    });
    if (!m.gate.length) s += `<text x="716" y="446" font-size="11">–</text>`;
    else if (m.gate.length > 3) s += `<text x="716" y="446" font-size="11" font-weight="600">${t('map.more', { n: m.gate.length - 3 })}</text>`;
    return s + '</svg>';
  }

  function board() {
    const W = (E.CLOSE - E.OPEN) * PX;
    const hours = [];
    for (let h = 5; h <= 22; h++) hours.push(`<span style="left:${(h * 60 - E.OPEN) * PX}px">${pad(h)}:00</span>`);
    const groups = [['ambient', 1, 20], ['chilled', 21, 28], ['frozen', 29, 34], ['hazmat', 35, 36]];
    const byDoor = {};
    for (const b of day.bookings) if (!b.cancelled) (byDoor[b.door] = byDoor[b.door] || []).push(b);
    let rows = '';
    for (const [g, a, z] of groups) {
      rows += `<div class="grp"><div class="lab"><i class="z ${g === 'hazmat' ? 'adr' : g}"></i>${t('zone.' + g)}</div><div class="trk" style="width:${W}px"></div></div>`;
      for (let d = a; d <= z; d++) {
        rows += `<div class="row"><div class="lab"><b>${d}</b><i class="z ${E.DOORS[d - 1].zone}${E.DOORS[d - 1].adr ? ' adr' : ''}"></i></div><div class="trk" style="width:${W}px">${(byDoor[d] || []).map(block).join('')}</div></div>`;
      }
    }
    const nowX = (S.now - E.OPEN) * PX;
    return `<div class="board" style="--w:${W}px"><div class="hrs"><div class="lab"></div><div class="trk" style="width:${W}px">${hours.join('')}</div></div>${rows}<div class="nowline" style="left:calc(var(--lab) + ${nowX}px)"><span>${hm(S.now)}</span></div></div>`;
  }
  function block(b) {
    const st = status(b);
    const s = sup(b.supplierId), c = car(b.carrierId);
    let x = b.start, w = b.end - b.start, extra = '';
    if (st === 'done' || st === 'unloading') {
      x = b.aStart;
      const end = st === 'done' ? b.aEnd : Math.max(S.now, b.aStart + b.pred);
      w = end - b.aStart;
      if (st === 'unloading') extra = `<i class="prog" style="width:${Math.min(100, (100 * (S.now - b.aStart)) / Math.max(1, w))}%"></i>`;
    }
    const ghost = (st === 'done' || st === 'unloading') && Math.abs(b.aStart - b.start) >= 10
      ? `<div class="plan-ghost" style="left:${(b.start - E.OPEN) * PX}px;width:${(b.end - b.start) * PX}px"></div>` : '';
    const eta = (st === 'late' || st === 'enroute') && b.track && b.arr != null
      ? `<i class="eta ${st}" style="left:${(b.arr - E.OPEN) * PX}px" title="ETA ${hm(b.arr)}"></i>` : '';
    const label = w * PX > 70 ? `<span>${esc(b.plate)}</span>` : '';
    const cls = [st, S.flash.includes(b.id) ? 'flash' : '', S.sel === b.id ? 'sel' : '', b.mine ? 'mine' : ''].join(' ');
    return `${ghost}<button class="bk ${cls}" style="left:${(x - E.OPEN) * PX}px;width:${Math.max(6, w * PX - 2)}px" data-act="sel" data-id="${b.id}" title="${esc(b.plate)} · ${esc(s.name)} · ${esc(c.name)} · ${hm(b.start)}">${extra}${label}</button>${eta}`;
  }

  function renderRail() {
    const el = $('#rail');
    if (!el) return;
    const yard = day.bookings.filter((b) => status(b) === 'yard').sort((a, b) => a.arr - b.arr);
    const next = day.bookings.filter((b) => ['enroute', 'late'].includes(status(b)) && b.start < S.now + 150).sort((a, b) => (a.track ? a.arr : a.start) - (b.track ? b.arr : b.start)).slice(0, 6);
    const al = alertItems();
    const free = site().rule.free;
    const sc = $('#scen'); if (sc) sc.innerHTML = scenarioCard();
    el.innerHTML = `
      <section class="card"><div class="ch"><h2>${ic('alert')}${t('al.title')}</h2><span class="cnt">${al.length}</span></div>
        ${al.length ? `<ul class="alerts">${al.join('')}</ul>` : `<p class="empty">${t('al.none')}</p>`}</section>
      <section class="card">
        <div class="ch"><h2>${ic('yard')}${t('yard.title')}</h2><span class="cnt">${yard.length}</span></div>
        ${yard.length ? `<ul class="list">${yard.slice(0, 7).map((b) => {
          const w = E.waitingCost(b, S.now, site());
          const left = free - w.waitMin;
          const ratio = Math.min(1, (S.now - b.arr) / free);
          return `<li><button class="li" data-act="sel" data-id="${b.id}"><span class="pl">${esc(b.plate)}</span><span class="mut">${t('doorN', { n: b.door })} · ${t('slotAt', { t: hm(b.start) })}</span><span class="wt ${w.waitMin > 45 ? 'bad' : ''}">${t('waitingMin', { m: S.now - b.arr })}${w.onTime && left > 0 && left < 45 ? `<em>${t('feeIn', { m: left })}</em>` : ''}${w.fee ? `<em>${eur(w.fee)}</em>` : ''}</span>${w.onTime ? `<span class="fclock ${left <= 0 ? 'over' : ''}" title="${t('yard.fee')}"><i style="width:${(100 * ratio).toFixed(0)}%"></i></span>` : ''}</button></li>`;
        }).join('')}</ul>` : `<p class="empty">${t('yard.empty')}</p>`}
      </section>
      <section class="card">
        <div class="ch"><h2>${ic('truck')}${t('next.title')}</h2></div>
        ${next.length ? `<ul class="list">${next.map((b) => {
          const late = b.track && b.arr > b.start + E.TOL;
          return `<li><button class="li" data-act="sel" data-id="${b.id}"><span class="pl">${esc(b.plate)}</span><span class="mut">${esc(car(b.carrierId).name)} · ${t('doorN', { n: b.door })}</span><span class="wt ${late ? 'bad' : ''}">${b.track ? `ETA ${hm(b.arr)}` : t('noEta')}<em>${t('slotAt', { t: hm(b.start) })}${late ? ' · +' + (b.arr - b.start) + ' ' + t('min') : ''}</em></span></button></li>`;
        }).join('')}</ul>` : `<p class="empty">${t('next.empty')}</p>`}
      </section>`;
  }
  function scenarioCard() {
    const head = `<div><span class="tag">${ic('spark')}${t('ai.label')}</span><h2>${t('scen.title')}</h2><p class="mut small" style="margin:6px 0 0">${t('ai.sub')}</p></div>`;
    if (S.scen === 'loading') return `<section class="card ai aibar">${head}<p style="margin:0">${t('scen.loading')}</p></section>`;
    if (!S.scen) return `<section class="card ai aibar">${head}<p style="margin:0">${t('scen.none')}</p><div class="row2"><button class="btn ghost" data-act="rescen">${t('scen.again')}</button></div></section>`;
    const b = byId(S.scen.id);
    if (!b) return '';
    return `<section class="card ai aibar">${head}
      <div class="truckline">${ic('truck')}<div><span class="pl">${esc(b.plate)}</span><small>${esc(car(b.carrierId).name)} · ${t('slotAt', { t: hm(b.start) })} · ${t('doorN', { n: b.door })}</small></div><span class="delay">+${S.scen.delay}′</span></div>
      <div class="row2"><button class="btn" data-act="replan" data-id="${b.id}" data-d="${S.scen.delay}">${ic('spark')}${t('scen.run')}</button><button class="btn ghost" data-act="rescen">${t('scen.other')}</button></div></section>`;
  }

  /* ---------- booking detail drawer ---------- */
  function drawer() {
    const b = byId(S.sel);
    if (!b) return '';
    if (S.plan && S.plan.id === b.id) return planDrawer(b);
    const st = status(b), s = sup(b.supplierId), c = car(b.carrierId);
    const pred = E.predictDuration(b.cargo, supModel(s));
    const w = E.waitingCost(b, S.now, site());
    const steps = [
      [hm(b.start), t('tl.slot', { door: b.door }), true],
      [b.arr != null ? hm(b.arr) : '–', b.arr != null && b.arr <= S.now ? t('tl.gate') : b.track && b.arr != null ? t('tl.eta') : t('tl.noEta'), b.arr != null && b.arr <= S.now],
      [b.aStart != null && b.aStart <= S.now ? hm(b.aStart) : '–', t('tl.start'), b.aStart != null && b.aStart <= S.now],
      [b.aEnd != null && b.aEnd <= S.now ? hm(b.aEnd) : b.aStart != null && b.aStart <= S.now ? '≈ ' + hm(b.aStart + pred.minutes) : '–', t('tl.end'), b.aEnd != null && b.aEnd <= S.now]
    ];
    return `<div class="scrim" data-act="close"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dtitle">
      <header><div><h2 id="dtitle">${esc(b.plate)}</h2><p class="mut">${esc(b.id)} · ${esc(c.name)} (${c.country}) · ${t('lang.' + b.driverLang)}</p></div><button class="ic close" data-act="close" aria-label="${t('close')}">${ic('x')}</button></header>
      <div class="chips"><span class="chip ${st}">${t('st.' + st)}</span><span class="chip">${t('doorN', { n: b.door })} · ${t('zone.' + (hazmat(b) ? 'hazmat' : zoneOf(b)))}</span>${b.mine ? `<span class="chip mine">${t('yourBooking')}</span>` : ''}</div>
      <dl class="facts"><div><dt>${t('f.supplier')}</dt><dd>${esc(s.name)}</dd></div><div><dt>${t('f.cargo')}</dt><dd>${cargoLine(b.cargo)}</dd></div></dl>
      <ol class="tl">${steps.map(([tm, lab, ok]) => `<li class="${ok ? 'ok' : ''}"><time>${tm}</time><span>${lab}</span></li>`).join('')}</ol>
      <h3>${t('pred.title')}</h3>
      ${predBlock(pred)}
      ${b.aEnd != null && b.aEnd <= S.now ? `<p class="mut small">${t('pred.actual', { a: b.aEnd - b.aStart, p: pred.minutes })}</p>` : ''}
      <h3>${t('wait.title')}</h3>
      <p>${w.waitMin ? t('wait.text', { m: w.waitMin, free: w.freeMin, law: site().rule.law }) : t('wait.none')}${w.fee ? ` <b class="bad">${eur(w.fee)}</b>` : ''}${!w.onTime && b.arr != null && b.arr <= S.now ? ` <span class="mut">${t('wait.lateNoClaim')}</span>` : ''}</p>
      ${['planned', 'enroute', 'late'].includes(st) && !b.noShow ? `<h3>${t('whatif')}</h3><div class="row2">${[30, 60, 90].map((d) => `<button class="btn ghost" data-act="replan" data-id="${b.id}" data-d="${d}">${t('delayBy', { d })}</button>`).join('')}</div>` : ''}
      <div class="row2 end"><a class="btn ghost" href="#driver" data-act="driverFor" data-id="${b.id}">${ic('driver')}${t('openDriver')}</a></div>
    </aside>`;
  }
  function cargoLine(c) {
    const p = [];
    if (c.pallets) p.push(t('c.pallets', { n: c.pallets }) + (c.mixedPallets ? ` (${t('c.mixed', { n: c.mixedPallets })})` : ''));
    if (c.cartons) p.push(t('c.cartons', { n: num(c.cartons) }));
    p.push(c.asn ? t('c.asn') : t('c.noAsn'));
    if (c.temp !== 'ambient') p.push(t('temp.' + c.temp));
    if (c.adr) p.push('ADR');
    if (c.epal) p.push(t('c.epal', { n: c.epal }));
    return p.join(' · ');
  }
  function predBlock(pred) {
    const tot = pred.parts.reduce((s, p) => s + Math.max(0, p.minutes), 0) || 1;
    return `<div class="pred"><div class="pv"><b>${pred.minutes}</b><span class="mut">${t('min')}</span><em>${t('pred.band', { lo: pred.low, hi: pred.high })}</em></div>
      <div class="pstack" role="img" aria-label="${t('pred.parts')}">${pred.parts.filter((p) => p.minutes > 0).map((p) => `<i class="pt ${p.key}" style="width:${(100 * p.minutes) / tot}%" title="${t('part.' + p.key)}: ${p.minutes} ${t('min')}"></i>`).join('')}</div>
      <ul class="parts">${pred.parts.map((p) => `<li><i class="pt ${p.key}"></i><span>${t('part.' + p.key)}</span><b>${p.minutes > 0 ? '+' : ''}${p.minutes} ${t('min')}</b></li>`).join('')}</ul></div>`;
  }
  function planDrawer(b) {
    const r = S.plan.res;
    const c = car(b.carrierId);
    let body;
    if (r.noSlot) body = `<p class="note bad">${t('plan.noSlot')}</p>`;
    else if (r.fits) body = `<p class="note ok">${t('plan.fits', { eta: hm(r.newEta) })}</p>`;
    else if (r.keep) body = `<p class="note ok">${t('plan.keep', { door: b.door })}</p>`;
    else {
      body = `<div class="cmp">
        <div><h4>${t('plan.without')}</h4><p class="big bad">${num(r.waitWithout)} <small>${t('min')}</small></p><p class="mut small">${t('plan.withoutText', { n: r.affectedWithout })}</p><p class="small">${t('plan.fees')}: <b>${eur(r.feeWithout)}</b></p></div>
        <div><h4>${t('plan.with')}</h4><p class="big ok">${num(r.waitWith)} <small>${t('min')}</small></p><p class="mut small">${t('plan.saved', { m: num(r.savedWaitMin) })}</p><p class="small">${t('plan.fees')}: <b>${eur(r.feeWith)}</b></p></div></div>
        <p class="mut small" style="margin-top:8px">${t('plan.scope', { doors: r.doors.join(', ') })}</p>
        <h3>${t('plan.moves')}</h3>
        <ol class="moves">${r.moves.map((m) => { const x = byId(m.id) || r.day.bookings.find((q) => q.id === m.id); return `<li><span><b style="color:var(--ink)">${esc(x.plate)}</b> ${m.kind === 'pull' ? t('plan.pull') : t('plan.move')}</span><span>${t('doorN', { n: m.fromDoor })} ${hm(m.fromStart)} → <b style="color:var(--ink)">${t('doorN', { n: m.toDoor })} ${hm(m.toStart)}</b></span></li>`; }).join('')}</ol>
        <h3>${t('plan.msg')}</h3>
        <blockquote lang="${b.driverLang}">${esc(dt(b.driverLang, 'newSlot', { time: hm(r.moves[r.moves.length - 1].toStart), door: r.moves[r.moves.length - 1].toDoor }))}</blockquote>
        <p class="mut small" style="margin-top:8px">${t('plan.msgVia', { lang: t('lang.' + b.driverLang) })}</p>`;
    }
    return `<div class="scrim" data-act="close"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="ptitle">
      <header><div><span class="chip enroute" style="margin-bottom:8px">${ic('spark')}${t('ai.label')}</span><h2 id="ptitle">${t('plan.title')}</h2><p class="mut">${esc(b.plate)} · ${esc(c.name)} · ${S.plan.delay ? t('plan.reported', { d: S.plan.delay }) : t('plan.etaLate')} · ETA ${hm(r.newEta || b.arr)}</p></div><button class="ic close" data-act="close" aria-label="${t('close')}">${ic('x')}</button></header>
      ${body}
      <div class="row2 end">${r.moves.length ? `<button class="btn" data-act="apply">${ic('check')}${t('plan.apply')}</button>` : ''}<button class="btn ghost" data-act="close">${r.moves.length ? t('plan.dismiss') : t('close')}</button></div>
    </aside>`;
  }

  /* ---------- booking ---------- */
  function cargoFromForm() {
    const f = S.form;
    const pallets = Math.max(0, Math.min(66, Math.round(+f.pallets || 0)));
    return {
      pallets, mixedPallets: Math.max(0, Math.min(pallets, Math.round(+f.mixedPallets || 0))),
      cartons: Math.max(0, Math.min(5000, Math.round(+f.cartons || 0))), asn: !!f.asn, sscc: f.asn ? pallets : 0,
      temp: f.temp, adr: !!f.adr, side: !!f.side, epal: Math.max(0, Math.min(66, Math.round(+f.epal || 0)))
    };
  }
  function bookSteps() {
    const st = S.booked ? 4 : S.pick ? 4 : 3;
    return `<ol class="stepsh">${['book.step1', 'book.step2', 'book.step3', 'book.step4'].map((k, i) => `<li class="${i + 1 < st || S.booked ? 'ok' : i + 1 === st ? 'on' : ''}"><i>${i + 1 < st || S.booked ? '✓' : i + 1}</i>${t(k)}</li>`).join('')}</ol>`;
  }
  function renderBook(v) {
    const f = S.form;
    const tIc = { ambient: 'sun', chilled: 'thermo', frozen: 'snow' };
    v.innerHTML = `<div class="page book">
      ${pageHead(t('book.title'), t('book.sub'), `<div id="bsteps">${bookSteps()}</div>`)}
      <div class="bgrid">
        <form class="card form" id="bookForm" novalidate>
          <fieldset class="fs"><legend>${t('book.partners')}</legend><div class="f2">
            <label for="f-supplier">${t('f.supplier')}<select id="f-supplier" data-f="supplier">${E.SUPPLIERS.map((s) => `<option value="${s.id}" ${s.id === f.supplier ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
            <label for="f-carrier">${t('f.carrier')}<select id="f-carrier" data-f="carrier">${E.CARRIERS.map((c) => `<option value="${c.id}" ${c.id === f.carrier ? 'selected' : ''}>${esc(c.name)} (${c.country})</option>`).join('')}</select></label>
          </div></fieldset>
          <fieldset class="fs"><legend>${t('book.cargo')}</legend>
            <div class="trailer" id="trailer">${trailer(cargoFromForm())}</div>
            <div class="f3">${numField('pallets', t('f.pallets'), 0, 66)}${numField('mixedPallets', t('f.mixed'), 0, 66)}${numField('cartons', t('f.cartons'), 0, 5000)}</div>
          </fieldset>
          <fieldset class="fs seg"><legend>${t('f.temp')}</legend>${['ambient', 'chilled', 'frozen'].map((x) => `<label><input type="radio" name="temp" value="${x}" data-f="temp" ${f.temp === x ? 'checked' : ''}><span>${ic(tIc[x])}${t('temp.' + x)}</span></label>`).join('')}</fieldset>
          <fieldset class="fs"><legend>${t('book.flags')}</legend><div class="checks">
            ${check('asn', t('f.asn'), t('f.asnHint'))}${check('adr', t('f.adr'), t('f.adrHint'))}${check('side', t('f.side'), t('f.sideHint'))}
          </div></fieldset>
          <div class="f3">${numField('epal', t('f.epal'), 0, 66)}</div>
          <p class="mut small" style="margin:14px 0 0">${t('book.free')}</p>
        </form>
        <div class="bres" id="bres"></div>
      </div></div>`;
    renderBookResult();
  }
  const numField = (k, label, min, max) => `<label for="f-${k}">${label}<input id="f-${k}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${esc(S.form[k])}" data-f="${k}"></label>`;
  const check = (k, label, hint) => `<label class="ck" for="f-${k}"><input id="f-${k}" type="checkbox" data-f="${k}" ${S.form[k] ? 'checked' : ''}><span><b>${label}</b><small>${hint}</small></span></label>`;

  /* trailer load plan: 13.6 m, 11 rows x 3 EUR pallets, filled from the front */
  function trailer(c) {
    const single = Math.max(0, c.pallets - c.mixedPallets), mixed = c.mixedPallets;
    const cartonPlaces = c.cartons ? Math.ceil(c.cartons / 45) : 0;
    const cells = [];
    for (let i = 0; i < single; i++) cells.push('s');
    for (let i = 0; i < mixed; i++) cells.push('m');
    for (let i = 0; i < cartonPlaces; i++) cells.push('c');
    const over = Math.max(0, cells.length - 33);
    const reefer = c.temp !== 'ambient';
    let s = `<svg viewBox="0 0 640 170" role="img" aria-label="${t('book.trailer')}"><defs><pattern id="mx" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#8b5cf6"/><rect width="3" height="6" fill="#a78bfa"/></pattern></defs>
      <text x="14" y="14" font-size="11" font-weight="600" fill="var(--mut)">◂ ${S.lang === 'de' ? 'Hecktüren' : 'Rear doors'}</text>
      <rect x="12" y="22" width="560" height="136" rx="8" fill="var(--card)" stroke="${reefer ? '#1ea7d8' : 'var(--line2)'}" stroke-width="${reefer ? 2.5 : 1.5}"/>
      <rect x="578" y="40" width="50" height="100" rx="10" fill="var(--ink)" opacity=".82"/><rect x="606" y="52" width="14" height="76" rx="3" fill="var(--card)" opacity=".35"/>
      ${reefer ? `<rect x="560" y="60" width="14" height="60" rx="3" fill="#1ea7d8"/>` : ''}`;
    for (let k = 0; k < 33; k++) {
      const col = 10 - Math.floor(k / 3), row = k % 3;
      const x = 20 + col * 50.2, y = 30 + row * 42;
      const v = cells[k];
      if (!v) { s += `<rect x="${x}" y="${y}" width="46" height="38" rx="4" fill="none" stroke="var(--line2)" stroke-dasharray="3 3"/>`; continue; }
      if (v === 's') s += `<rect x="${x}" y="${y}" width="46" height="38" rx="4" fill="#2d5bff"/>${c.asn ? `<rect x="${x + 30}" y="${y + 5}" width="11" height="8" rx="1.5" fill="#fff"/><path d="M${x + 32} ${y + 7}v4M${x + 34} ${y + 7}v4M${x + 36.5} ${y + 7}v4M${x + 38.5} ${y + 7}v4" stroke="#0d1424" stroke-width="1"/>` : ''}`;
      if (v === 'm') s += `<rect x="${x}" y="${y}" width="46" height="38" rx="4" fill="url(#mx)"/>`;
      if (v === 'c') {
        s += `<rect x="${x}" y="${y}" width="46" height="38" rx="4" fill="#f97316" opacity=".16"/>`;
        for (let a = 0; a < 4; a++) for (let bb = 0; bb < 3; bb++) s += `<rect x="${x + 3 + a * 10.6}" y="${y + 3 + bb * 11.4}" width="9" height="9.6" rx="1.5" fill="#f97316"/>`;
      }
    }
    if (c.adr) s += `<g transform="translate(300 160) rotate(45)"><rect x="-8" y="-8" width="16" height="16" fill="#f97316" stroke="#fff" stroke-width="1.5"/></g>`;
    s += '</svg>';
    const free = Math.max(0, 33 - cells.length);
    return `${s}<p><span><i style="background:#2d5bff"></i>${S.lang === 'de' ? 'Sortenrein' : 'Single-SKU'} ${single}</span><span><i style="background:#8b5cf6"></i>${t('f.mixed')} ${mixed}</span><span><i style="background:#f97316"></i>${t('f.cartons')} ${num(c.cartons)} (≈ ${cartonPlaces})</span><span>${S.lang === 'de' ? 'frei' : 'free'} ${free}${over ? ` · <b class="bad">+${over}</b>` : ''}</span><span style="margin-left:auto">${t('book.trailerNote')}</span></p>`;
  }
  function miniDoor(x) {
    const a = x.start - 120, z = x.start + 180, W = 120;
    const sx = (m) => ((m - a) / (z - a)) * W;
    const bars = day.bookings.filter((b) => b.door === x.door && !b.cancelled && !b.noShow && b.end > a && b.start < z)
      .map((b) => `<rect x="${Math.max(0, sx(b.start)).toFixed(1)}" y="12" width="${Math.max(2, Math.min(W, sx(b.end)) - Math.max(0, sx(b.start)) - 1).toFixed(1)}" height="14" rx="2" fill="var(--s-done)"/>`).join('');
    return `<svg class="mini" viewBox="0 0 ${W} 44" aria-hidden="true"><rect x="0" y="12" width="${W}" height="14" rx="3" fill="var(--card2)"/>${bars}<rect x="${sx(x.start).toFixed(1)}" y="8" width="${Math.max(3, sx(x.end) - sx(x.start)).toFixed(1)}" height="22" rx="3" fill="var(--pri)"/><text x="0" y="41" font-size="9" fill="var(--faint)">${hm(a)}</text><text x="${W}" y="41" font-size="9" fill="var(--faint)" text-anchor="end">${hm(z)}</text></svg>`;
  }
  function renderBookResult() {
    const el = $('#bres');
    if (!el) return;
    const tr = $('#trailer'); if (tr) tr.innerHTML = trailer(cargoFromForm());
    const bs = $('#bsteps'); if (bs) bs.innerHTML = bookSteps();
    const s = sup(S.form.supplier);
    const cargo = cargoFromForm();
    const pred = E.predictDuration(cargo, supModel(s));
    if (S.booked) {
      const b = byId(S.booked);
      el.innerHTML = `<section class="card done">
        <span class="chip unloading">${ic('check')}${t('book.ok')}</span><p class="big" style="margin-top:12px">${hm(b.start)} · ${t('doorN', { n: b.door })}</p>
        <p>${t('book.okText', { id: esc(b.id), plate: esc(b.plate), lang: t('lang.' + b.driverLang) })}</p>
        <blockquote lang="${b.driverLang}">${esc(dt(b.driverLang, 'invite', { time: hm(b.start), door: b.door, id: b.id }))}</blockquote>
        <div class="row2"><a class="btn" href="#tower" data-act="showOnBoard" data-id="${b.id}">${ic('tower')}${t('book.showBoard')}</a><a class="btn ghost" href="#driver" data-act="driverFor" data-id="${b.id}">${ic('driver')}${t('openDriver')}</a><button class="btn ghost" data-act="bookAgain">${t('book.again')}</button></div></section>`;
      return;
    }
    const tips = [];
    const vs = (mod) => pred.minutes - E.predictDuration(Object.assign({}, cargo, mod), supModel(s)).minutes;
    if (!cargo.asn && cargo.pallets) tips.push([t('tip.asn'), vs({ asn: true })]);
    if (cargo.mixedPallets) tips.push([t('tip.mixed'), vs({ mixedPallets: 0 })]);
    if (cargo.cartons) tips.push([t('tip.floor', { n: Math.ceil(cargo.cartons / 45) }), vs({ cartons: 0, pallets: cargo.pallets + Math.ceil(cargo.cartons / 45) })]);
    const from = Math.max(S.now + 60, E.OPEN);
    const sl = E.suggestSlots(day, cargo, supModel(s), from, day.shifts);
    const pick = S.pick && sl.find((x) => x.door === S.pick.door && x.start === S.pick.start) ? S.pick : null;
    const ideal = E.idealCargo(cargo);
    const idealPred = E.predictDuration(ideal, supModel(s));
    const idealFirst = E.suggestSlots(day, ideal, supModel(s), from, day.shifts)[0];
    const idealLine = idealPred.minutes < pred.minutes ? `<p class="note">${ic('spark')} ${t('tip.all', { m: idealPred.minutes, t: idealFirst ? hm(idealFirst.start) : '–', now: sl[0] ? hm(sl[0].start) : '–' })}</p>` : '';
    const tp = tips.filter((x) => x[1] > 0);
    el.innerHTML = `<section class="card">
        <div class="ch"><h2>${ic('clock')}${t('pred.title')}</h2><span class="cnt">${esc(s.name)}</span></div>
        ${predBlock(pred)}
        <p class="mut small">${t('pred.how', { s: esc(s.name), q: Math.round(s.dq * 100) })}</p>
        ${tp.length ? `<h3>${t('tip.title')}</h3><ul class="tips">${tp.map(([l, m]) => `<li><span>${l}</span><b>−${m} ${t('min')}</b></li>`).join('')}</ul>${idealLine}` : ''}
      </section>
      <section class="card">
        <div class="ch"><div><h2>${ic('book')}${t('slots.title')}</h2><p class="mut small" style="margin:4px 0 0">${t('slots.sub', { from: hm(from) })}</p></div></div>
        ${sl.length ? `<ul class="slots">${sl.map((x) => { const on = !!(pick && pick.start === x.start && pick.door === x.door); return `<li><button class="slot ${on ? 'on' : ''}" data-act="pick" data-door="${x.door}" data-start="${x.start}" aria-pressed="${on}" title="${t('slot.window', { n: x.door })}">
            <time>${hm(x.start)}</time><span class="sd"><b>${t('doorN', { n: x.door })}</b><span class="mut">${t('until', { t: hm(x.end) })}</span></span>
            <span class="rs">${x.reasons.map(reason).join('')}</span>${miniDoor(x)}</button></li>`; }).join('')}</ul>` : `<p class="empty">${t('slots.none')}</p>`}
        <div class="confirm">${pick ? `<button class="btn wide" data-act="confirm">${ic('check')}${t('book.confirm', { t: hm(pick.start), door: pick.door })}</button>` : `<p class="mut small">${t('slots.pick')}</p>`}</div>
      </section>`;
  }
  function reason(r) {
    const p = r.p || {};
    const txt = {
      zone: () => t('r.zone', { z: t('temp.' + p.zone) }), dist: () => t('r.dist', { m: p.m }), labourOk: () => t('r.labourOk'),
      labourTight: () => t('r.labourTight'), adrDoor: () => t('r.adr'), sideDoor: () => t('r.side'), earliest: () => t('r.earliest')
    }[r.k];
    return txt ? `<span class="rc ${r.k}">${txt()}</span>` : '';
  }

  /* ---------- driver ---------- */
  function driverBooking() {
    let b = S.drv.id && byId(S.drv.id);
    if (!b) {
      b = day.bookings.find((x) => x.mine) || day.bookings.find((x) => x.carrierId === 'C03' && !x.noShow && x.track && x.arr > S.now + 40 && x.arr <= x.start + E.TOL && x.start < S.now + 180) ||
        day.bookings.find((x) => !x.noShow && x.arr > S.now + 40);
      S.drv.id = b && b.id;
    }
    return b;
  }
  function renderDriver(v) {
    const b = driverBooking();
    if (!b) { v.innerHTML = `<div class="page"><p class="empty">${t('drv.none')}</p></div>`; return; }
    const lang = S.drv.lang || b.driverLang;
    const steps = ['confirm', 'route', 'gate', 'door', 'unload', 'done'];
    const L = (k, p) => dt(lang, k, p);
    const tickIc = ['check', 'msg', 'qr', 'pin', 'doc'];
    v.innerHTML = `<div class="page driver">
      ${pageHead(t('drv.title'), t('drv.sub'))}
      <div class="dgrid">
        <div class="dside">
          <section class="card"><ul class="ticks">${['drv.p1', 'drv.p2', 'drv.p3', 'drv.p4', 'drv.p5'].map((k, i) => `<li><i>${ic(tickIc[i])}</i><span>${t(k)}</span></li>`).join('')}</ul></section>
          <section class="card">
            <label for="drvPick">${t('drv.truck')}<select id="drvPick" class="fld">${[b].concat(day.bookings.filter((x) => x !== b && !x.noShow && x.arr != null && x.start > S.now - 60 && x.start < S.now + 300).slice(0, 40)).map((x) => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.plate)} · ${hm(x.start)} · ${t('doorN', { n: x.door })}</option>`).join('')}</select></label>
            <h3>${t('drv.steps')}</h3>
            <div class="vsteps" role="group" aria-label="${t('drv.steps')}">${steps.map((s, i) => `<button data-act="dstep" data-v="${i}" class="${S.drv.step === i ? 'on' : ''}" aria-pressed="${S.drv.step === i}">${i + 1}. ${t('drv.s.' + s)}</button>`).join('')}</div>
          </section>
          <section class="card"><div class="ch"><h2>${ic('msg')}${t('drv.msg')}</h2><span class="cnt">${t('drv.msgVia', { lang: I.driverLangNames[lang] })}</span></div>
            <div class="sms" lang="${lang}"><p>${esc(L('invite', { time: hm(b.start), door: b.door, id: b.id }))}</p><a href="#driver" data-act="dstep" data-v="0">${S.lang === 'de' ? 'Link öffnen' : 'Open link'} · ${esc(b.id)}</a><time>${hm(S.now)}</time></div>
          </section>
        </div>
        <div class="phone" lang="${lang}">
          <div class="pscreen">
            <div class="pbar"><span>${hm(S.now)}</span><span class="island"></span><span>5G ▮▮▮</span></div>
            <div class="pin">
              <div class="ptop"><span class="pbrand">${brandMark(22)}RAMPA</span>
                <select id="drvLang" aria-label="${L('language')}">${I.driverLangs.map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${I.driverLangNames[l]}</option>`).join('')}</select></div>
              ${phoneStep(steps[S.drv.step], b, L)}
            </div>
          </div>
        </div>
      </div></div>`;
    if (steps[S.drv.step] === 'gate') drawQr(b);
  }
  function phoneStep(step, b, L) {
    const s = sup(b.supplierId);
    const head = `<p class="pmeta">${esc(b.plate)} · ${esc(b.id)}</p>`;
    const journey = (cur) => `<ol class="tl">${[
      [hm(b.start - 120), L('j.confirm')], [b.track ? hm(b.arr) : '–', L('j.gate')], [hm(b.start), L('j.door', { door: b.door })], ['≈ ' + hm(b.start + b.pred), L('j.done')]
    ].map(([tm, l], i) => `<li class="${i < cur ? 'ok' : i === cur ? 'cur' : ''}"><time>${tm}</time><span>${esc(l)}</span></li>`).join('')}</ol>`;
    if (S.drv.late != null && step === 'route') {
      const r = S.drv.lateRes;
      const last = r && r.moves.length ? r.moves[r.moves.length - 1] : null;
      return `${head}<h2 class="ph2">${esc(L('late.title'))}</h2>
        <div class="pchoice">${[15, 30, 60, 90].map((d) => `<button data-act="dlate" data-v="${d}" class="${S.drv.late === d ? 'on' : ''}">+${d} min</button>`).join('')}</div>
        ${r ? `<div class="pcard ${last ? 'ok' : ''}">${last ? `<p class="pbig">${hm(last.toStart)} · ${esc(L('doorWord'))} ${last.toDoor}</p><p style="margin:0">${esc(L('late.moved'))}</p>` : `<p style="margin:0">${esc(L(r.noSlot ? 'late.tomorrow' : 'late.kept'))}</p>`}</div>
        <button class="pbtn" data-act="dlateOk">${esc(L('ok'))}</button>` : `<p class="pmut">${esc(L('late.hint'))}</p>`}`;
    }
    switch (step) {
      case 'confirm': return `${head}<h2 class="ph2">${esc(L('confirm.title', { time: hm(b.start) }))}</h2><p class="pmut">${esc(s.name)} · ${esc(site().name)}</p><div class="pcard">${journey(0)}</div>
        <button class="pbtn" data-act="dstep" data-v="1">${esc(L('confirm.yes'))}</button><button class="pbtn alt" data-act="dlateOpen">${esc(L('late.btn'))}</button>`;
      case 'route': return `${head}<p class="pmut">${esc(L('route.eta'))}</p><p class="pbig">${b.track ? hm(Math.max(S.now + 1, b.arr)) : hm(b.start - 15)}</p><p class="pmut">${esc(L('route.slot', { time: hm(b.start) }))}</p><div class="pcard">${journey(1)}</div>
        <button class="pbtn alt" data-act="dlateOpen">${esc(L('late.btn'))}</button><p class="pmut">${esc(L('route.docs'))}</p>`;
      case 'gate': return `${head}<h2 class="ph2">${esc(L('gate.title'))}</h2><div class="qr" id="qr" role="img" aria-label="QR ${esc(b.id)}"></div><p class="pmut" style="text-align:center">${esc(L('gate.hint'))}</p>`;
      case 'door': {
        const waiting = b.aStart != null && b.aStart > (b.arr || 0) + 15;
        return `${head}<p class="pmut">${esc(L('door.go'))}</p><p class="pdoor">${b.door}</p>${phoneMap(b.door)}<div class="pcard ${waiting ? '' : 'ok'}"><p style="margin:0">${esc(waiting ? L('door.wait', { lane: 'B', time: hm(b.aStart) }) : L('door.now'))}</p></div>`;
      }
      case 'unload': {
        const pred = E.predictDuration(b.cargo, supModel(s));
        return `${head}<h2 class="ph2">${esc(L('unload.title'))}</h2><p class="pbig">≈ ${pred.minutes} min</p><div class="pprog"><i style="width:45%"></i></div><p class="pmut">${esc(L('unload.hint', { time: hm((b.aStart || b.start) + pred.minutes) }))}</p>`;
      }
      default: {
        const given = b.cargo.epal || b.cargo.pallets, back = Math.max(0, given - 2);
        return `${head}<h2 class="ph2">${esc(L('done.title'))}</h2>
          <div class="pcard"><p class="pmut">${esc(L('done.pallets'))}</p><dl class="pal"><div><dt>${esc(L('done.given'))}</dt><dd>${given}</dd></div><div><dt>${esc(L('done.back'))}</dt><dd>${back}</dd></div><div><dt>${esc(L('done.balance'))}</dt><dd>${back - given}</dd></div></dl></div>
          <div class="pcard ok"><p style="margin:0">${esc(L('done.ecmr'))}</p></div><p class="pmut">${esc(L('done.bye'))}</p>`;
      }
    }
  }
  function phoneMap(door) {
    const x = 14 + ((door - 1) % 18) * 15.2, top = door <= 18;
    return `<svg class="ymap" viewBox="0 0 300 160" role="img" aria-label="Yard map"><rect x="0" y="0" width="300" height="160" fill="var(--asphalt)"/>
      <rect x="8" y="8" width="284" height="44" rx="5" fill="var(--roof)" stroke="var(--line2)"/>
      ${Array.from({ length: 18 }, (_, i) => `<rect x="${12 + i * 15.2}" y="${top ? 46 : 12}" width="11" height="6" rx="1" fill="${(top ? i + 1 : i + 19) === door ? 'var(--pri)' : 'var(--line2)'}"/>`).join('')}
      <rect x="10" y="104" width="84" height="44" rx="5" fill="none" stroke="var(--line2)" stroke-dasharray="4 3"/><text x="52" y="131" text-anchor="middle" font-size="12" font-weight="600" fill="var(--mut)">B</text>
      <path d="M160 152 L160 82 L${x + 5.5} 82 L${x + 5.5} ${top ? 56 : 24}" fill="none" stroke="var(--pri)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 8"/>
      <circle cx="160" cy="148" r="7" fill="var(--pri)" stroke="#fff" stroke-width="2"/></svg>`;
  }
  function drawQr(b) {
    const el = $('#qr');
    if (!el) return;
    const text = `RAMPA|${b.id}|${b.plate}|${hm(b.start)}|D${b.door}`;
    if (window.qrcode) {
      try {
        const q = window.qrcode(0, 'M'); q.addData(text); q.make();
        const n = q.getModuleCount(); let r = '';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
        el.innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><g fill="#000">${r}</g></svg>`;
        return;
      } catch (e) { /* fall through to placeholder */ }
    }
    const R = E.rng(parseInt(b.id.slice(3), 10) || 7); const n = 25; let r = '';
    const finder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && R() > 0.52) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    const fp = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
    el.innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><g fill="#000">${r}${fp(0, 0)}${fp(n - 7, 0)}${fp(0, n - 7)}</g></svg>`;
  }

  /* ---------- labour ---------- */
  function coverage(r) {
    const need = r.forklift.need + r.hand.need;
    if (need < 0.05) return null;
    const rf = r.forklift.need ? r.forklift.have / r.forklift.need : 9, rh = r.hand.need ? r.hand.have / r.hand.need : 9;
    return Math.min(rf, rh, 9);
  }
  function heatColor(c) {
    if (c == null) return 'var(--card2)';
    const h = c <= 0.6 ? 350 : c < 0.85 ? 350 + ((c - 0.6) / 0.25) * 48 : c < 1 ? 38 + ((c - 0.85) / 0.15) * 112 : 150;
    return `hsl(${h % 360} ${c >= 1 ? 50 : 82}% ${c >= 1 ? 72 : 64}%)`;
  }
  function renderLabour(v) {
    const rows = E.labourPlan(day, day.shifts, S.now);
    const z = S.zone;
    const zr = rows.filter((r) => r.zone === z);
    const max = Math.max(4, ...zr.map((r) => Math.max(r.forklift.need, r.forklift.have, r.hand.need, r.hand.have)));
    const short = rows.filter((r) => r.short);
    const worst = short.slice().sort((a, b) => a.gap - b.gap)[0];
    const kNow = E.kpis(day, E.CLOSE), kBase = E.kpis(baseDay, E.CLOSE);
    const d = S.deltas[z] || { early: { f: 0, h: 0 }, late: { f: 0, h: 0 } };
    const curH = Math.floor(S.now / 60);
    const eff = (label, a, b, fmt, lowerGood) => `<div class="eff2"><small>${label}</small>${b !== a ? `<s>${fmt(a)}</s>` : '<s>&nbsp;</s>'}<b class="${b === a ? '' : (b < a) === lowerGood ? 'ok' : 'bad'}">${fmt(b)}</b></div>`;
    v.innerHTML = `<div class="page labour">
      ${pageHead(short.length ? t('lab.titleShort', { n: short.length }) : t('lab.titleOk'), worst ? t('lab.worst', { h: pad(worst.hour), zone: t('zone.' + worst.zone), f: num(Math.max(0, worst.forklift.need - worst.forklift.have), 1), hh: num(Math.max(0, worst.hand.need - worst.hand.have), 1) }) : t('lab.sub'))}
      <div class="lsum" role="tablist" aria-label="${t('lab.zones')}">${E.ZONES.map((x) => { const n = rows.filter((r) => r.zone === x && r.short).length; return `<button role="tab" aria-selected="${x === z}" class="zcard ${x === z ? 'on' : ''}" data-act="zone" data-v="${x}"><b><i class="z ${x}"></i>${t('temp.' + x)}</b><span class="v ${n ? 'bad' : 'ok'}">${n ? t('lab.hShort', { n }) : '✓'}</span><small>${(() => { const w = rows.filter((r) => r.zone === x && r.short).sort((a, b) => a.gap - b.gap)[0]; return w ? t('lab.worstAt', { h: pad(w.hour), n: num(Math.max(0, w.forklift.need - w.forklift.have) + Math.max(0, w.hand.need - w.hand.have), 1) }) : t('lab.covered'); })()}</small></button>`; }).join('')}</div>
      <section class="card"><div class="ch"><div><h2>${ic('labour')}${t('lab.heat')}</h2><p class="mut small" style="margin:4px 0 0">${t('lab.heatNote')}</p></div></div>
        <div class="scroll"><div class="heat" role="img" aria-label="${t('lab.heat')}"><span></span>${Array.from({ length: 17 }, (_, i) => `<span>${pad(i + 5)}</span>`).join('')}
          ${E.ZONES.map((x) => `<b>${t('temp.' + x)}</b>${rows.filter((r) => r.zone === x).map((r) => { const c = coverage(r); return `<i class="${r.hour === curH ? 'cur' : ''}" style="background:${heatColor(c)}" title="${t('temp.' + x)} ${pad(r.hour)}:00 · ${c == null ? '–' : Math.round(Math.min(c, 1.5) * 100) + '% ' + t('lab.cov')}">${c != null && c < 1 ? Math.round(c * 100) : ''}</i>`; }).join('')}`).join('')}
        </div></div>
        <div class="heatleg"><span>&lt; 60%</span><i></i><span>100%</span></div>
      </section>
      <div class="lgrid">
        <section class="card">
          <div class="ch"><h2>${t('lab.chart')} · ${t('temp.' + z)}</h2></div>
          <div class="hchart" role="img" aria-label="${t('lab.chart')}">${zr.map((r) => `<div class="hc ${r.short ? 'short' : ''} ${r.hour === curH ? 'cur' : ''}">
              <div class="bars"><div class="b f" style="height:${(100 * r.forklift.need) / max}%"></div><div class="b h" style="height:${(100 * r.hand.need) / max}%"></div>
              <i class="cap f" style="bottom:${(100 * r.forklift.have) / max}%"></i><i class="cap h" style="bottom:${(100 * r.hand.have) / max}%"></i></div>
              <span>${pad(r.hour)}</span></div>`).join('')}</div>
          <div class="legend" style="margin-top:12px"><span class="lg fk"><i></i>${t('lab.forkNeed')}</span><span class="lg hd"><i></i>${t('lab.handNeed')}</span><span class="lg sh"><i></i>${t('lab.short')}</span><span class="lg capl"><i></i>${t('lab.cap')}</span></div>
        </section>
        <section class="card">
          <div class="ch"><h2>${t('lab.adjust', { zone: t('temp.' + z) })}</h2></div>
          ${['early', 'late'].map((sh) => `<div class="stepper"><span class="sl">${t('lab.' + sh)}</span>${[['f', t('lab.fork')], ['h', t('lab.hand')]].map(([k, l]) => `<div class="st"><span>${l}</span><button class="ic" data-act="delta" data-sh="${sh}" data-k="${k}" data-v="-1" aria-label="${l} −1">−</button><output>${d[sh][k] > 0 ? '+' : ''}${d[sh][k]}</output><button class="ic" data-act="delta" data-sh="${sh}" data-k="${k}" data-v="1" aria-label="${l} +1">+</button></div>`).join('')}</div>`).join('')}
          <h3>${t('lab.effect')}</h3>
          <div class="effs">${eff(t('kpi.wait'), kBase.avgWait, kNow.avgWait, (x) => x + ' ' + t('min'), true)}${eff(t('kpi.turn'), kBase.avgTurn, kNow.avgTurn, (x) => x + ' ' + t('min'), true)}${eff(t('kpi.fees'), kBase.fees, kNow.fees, eur, true)}</div>
          <p class="mut small">${t('lab.note')}</p>
          <button class="btn ghost" data-act="resetDelta">${t('lab.reset')}</button>
        </section>
      </div></div>`;
  }

  /* ---------- insights ---------- */
  const grade = (m) => (m <= 3 ? 'A' : m <= 6 ? 'B' : m <= 10 ? 'C' : m <= 15 ? 'D' : 'E');
  const AVC = ['#2d5bff', '#0a9466', '#8b5cf6', '#e0740c', '#1ea7d8', '#dc1f4a', '#c99a06', '#14b8a6'];
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const cellbar = (v, cls) => `<span class="cb ${cls}"><i><b style="width:${Math.max(0, Math.min(100, v))}%"></b></i>${v}%</span>`;
  const FLAGS = { DE: ['#111', '#dd0000', '#ffce00', 'h'], IT: ['#009246', '#fff', '#ce2b37', ''], ES: ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b', 'h'] };
  function flag(cc) {
    const f = FLAGS[cc] || ['#ccc'];
    const dir = f[f.length - 1] === 'h' ? 'h' : '';
    return `<span class="flag ${dir}">${f.filter((x) => x.startsWith('#')).map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
  }
  function renderInsights(v) {
    const ss = E.supplierStats(day, S.now);
    const cs = E.carrierStats(day, S.now);
    const ca = E.causes(day, S.now);
    const avoid = ss.reduce((s, x) => s + x.avoidable, 0);
    const totC = ca.reduce((s, c) => s + c.minutes, 0) || 1;
    const maxC = Math.max(1, ...ca.map((c) => c.minutes));
    const fees = day.bookings.map((b) => ({ b, w: E.waitingCost(b, S.now, site()) })).filter((x) => x.w.waitMin > 0).sort((a, b) => b.w.fee - a.w.fee || b.w.waitMin - a.w.waitMin).slice(0, 10);
    v.innerHTML = `<div class="page insights">
      <section class="card hero"><div class="hv">${num(avoid / 60, 1)}<small>h</small></div><div><h1>${t('ins.hero')}</h1><p class="mut" style="margin:6px 0 0">${t('ins.sub', { t: hm(S.now) })}</p></div></section>
      <div class="igrid">
        <section class="card"><div class="ch"><h2>${ic('insights')}${t('ins.causes')}</h2><span class="mut small">${t('ins.share')}</span></div>
          <ul class="hbars">${ca.map((c) => `<li><span>${t('cause.' + c.key)}</span><div class="hb"><i class="${c.key}" style="width:${(100 * c.minutes) / maxC}%"></i></div><b>${Math.round((100 * c.minutes) / totC)}%</b></li>`).join('')}</ul>
          <p class="mut small" style="margin-top:10px">${t('ins.causesNote')}</p></section>
        <section class="card"><div class="ch"><h2>${ic('euro')}${t('ins.rules')}</h2></div>
          <ul class="rules">${Object.values(E.SITES).map((s) => `<li class="${s.id === S.site ? 'on' : ''}">${flag(s.country)}<b>${esc(s.name)} · ${esc(s.rule.law)}</b><span>${t('ins.ruleText', { free: s.rule.free, rate: eur(s.rule.rate), unit: s.rule.unit })}</span></li>`).join('')}</ul>
          <p class="mut small" style="margin-top:10px">${t('ins.rulesNote')}</p></section>
      </div>
      <section class="card"><div class="ch"><h2>${ic('package')}${t('ins.suppliers')}</h2><span class="sample">${t('sample')}</span></div>
        <div class="scroll"><table class="stack"><thead><tr><th>${t('f.supplier')}</th><th class="n">${t('ins.grade')}</th><th class="n">${t('ins.trucks')}</th><th class="n">ASN</th><th class="n">${t('ins.ontime')}</th><th class="n">${t('ins.unload')}</th><th class="n">${t('ins.acc')}</th><th class="n">${t('ins.avoid')}</th></tr></thead>
        <tbody>${ss.map((x, i) => `<tr><td><span class="supn"><span class="av2" style="background:${AVC[i % AVC.length]}">${esc(initials(x.name))}</span>${esc(x.name)}</span></td><td class="n">${x.done ? `<span class="grade ${grade(x.avoidablePer)}">${grade(x.avoidablePer)}</span>` : '–'}</td><td class="n">${x.trucks}</td><td class="n">${cellbar(x.asn, x.asn < 60 ? 'bad' : x.asn < 85 ? 'warn' : '')}</td><td class="n">${x.done ? cellbar(x.onTime, x.onTime < 80 ? 'bad' : x.onTime < 90 ? 'warn' : '') : '–'}</td><td class="n">${x.done ? x.avgUnload + ' ' + t('min') : '–'}</td><td class="n">${x.done ? x.accuracy + '%' : '–'}</td><td class="n"><b>${x.done ? x.avoidablePer + ' ' + t('min') : '–'}</b></td></tr>`).join('')}</tbody></table></div>
        <p class="mut small" style="margin-top:10px">${t('ins.avoidNote')}</p></section>
      <div class="igrid">
        <section class="card"><div class="ch"><h2>${ic('truck')}${t('ins.carriers')}</h2></div>
          <div class="scroll"><table class="stack"><thead><tr><th>${t('f.carrier')}</th><th class="n">${t('ins.trucks')}</th><th class="n">${t('ins.ontime')}</th><th class="n">${t('ins.avgLate')}</th><th class="n">${t('ins.noshows')}</th></tr></thead>
          <tbody>${cs.map((x) => `<tr><td>${esc(x.name)} <span class="mut">${x.country}</span></td><td class="n">${x.trucks}</td><td class="n">${cellbar(x.onTime, x.onTime < 80 ? 'bad' : x.onTime < 90 ? 'warn' : '')}</td><td class="n">${x.avgLate} ${t('min')}</td><td class="n">${x.noShows}</td></tr>`).join('')}</tbody></table></div></section>
        <section class="card"><div class="ch"><h2>${ic('clock')}${t('ins.fees', { law: site().rule.law })}</h2></div>
          ${fees.length ? `<div class="scroll"><table class="stack"><thead><tr><th>${t('ins.truck')}</th><th class="n">${t('ins.slot')}</th><th class="n">${t('ins.wait')}</th><th class="n">${t('ins.fee')}</th></tr></thead>
          <tbody>${fees.map(({ b, w }) => `<tr><td><button class="lnk" data-act="selGo" data-id="${b.id}">${esc(b.plate)}</button> <span class="mut">${esc(car(b.carrierId).name)}</span></td><td class="n">${hm(b.start)}</td><td class="n">${w.waitMin} ${t('min')}${w.onTime ? '' : ` <span class="mut">${t('ins.lateOwn')}</span>`}</td><td class="n"><b>${w.fee ? eur(w.fee) : '–'}</b></td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${t('ins.noFees')}</p>`}
          <p class="mut small" style="margin-top:10px">${t('ins.feesNote')}</p></section>
      </div></div>`;
  }

  /* ---------- actions ---------- */
  const ACT = {
    lang(el) { S.lang = el.dataset.v; store.set('lang', S.lang); renderTop(); render(); },
    play() { S.playing = !S.playing; renderClock(); },
    speed(el) { S.speed = +el.dataset.v; renderClock(); },
    sel(el) { S.sel = el.dataset.id; S.plan = null; if (S.view !== 'tower') { location.hash = 'tower'; return; } render(); focusDrawer(); },
    selGo(el) {
      S.sel = el.dataset.id; S.plan = null;
      const q = $('#q'); if (q) q.value = ''; renderSearch('');
      if (S.view === 'tower') { render(); focusDrawer(); } else location.hash = 'tower';
    },
    close() { const id = S.sel; S.sel = null; S.plan = null; render(); const b = document.querySelector(`.bk[data-id="${id}"]`); if (b) b.focus({ preventScroll: true }); },
    replan(el) {
      const id = el.dataset.id, d = +el.dataset.d;
      const res = E.reslot(day, id, d, S.now);
      S.sel = id; S.plan = { id, delay: d, res };
      if (S.view !== 'tower') location.hash = 'tower'; else { render(); focusDrawer(); }
    },
    apply() {
      const p = S.plan;
      day = p.res.day;
      S.flash = p.res.moves.map((m) => m.id);
      S.plan = null; S.sel = null; S.scen = null;
      toast(t('plan.applied', { m: num(p.res.savedWaitMin) }));
      render();
      setTimeout(() => { S.flash = []; }, 4000);
      findScenario();
    },
    rescen() {
      S.scen = 'loading'; renderRail();
      setTimeout(() => {
        const pool = day.bookings.filter((b) => !b.noShow && b.arr > S.now && b.start > S.now + 45 && b.start < S.now + 220);
        const R = E.rng(Date.now() % 100000);
        let s = null;
        for (let i = 0; i < 12 && pool.length; i++) {
          const b = pool[Math.floor(R() * pool.length)];
          const r = E.reslot(day, b.id, 60, S.now);
          if (r.moves.length) { s = { id: b.id, delay: 60 }; break; }
        }
        S.scen = s; renderRail();
      }, 30);
    },
    pick(el) { S.pick = { door: +el.dataset.door, start: +el.dataset.start }; renderBookResult(); const c = $('.confirm .btn'); if (c) c.focus(); },
    confirm() {
      const s = E.suggestSlots(day, cargoFromForm(), supModel(sup(S.form.supplier)), Math.max(S.now + 60, E.OPEN), day.shifts).find((x) => x.door === S.pick.door && x.start === S.pick.start);
      if (!s) { toast(t('book.gone')); S.pick = null; renderBookResult(); return; }
      const r = E.book(day, s, cargoFromForm(), S.form.supplier, S.form.carrier);
      day = r.day; S.booked = r.booking.id; S.pick = null; S.flash = [r.booking.id];
      renderBookResult();
      toast(t('book.toast', { id: r.booking.id }));
    },
    bookAgain() { S.booked = null; renderBookResult(); },
    showOnBoard(el) { S.sel = el.dataset.id; },
    driverFor(el) { S.drv = { id: el.dataset.id, lang: null, step: 0, late: null, lateRes: null }; S.sel = null; },
    dstep(el) { S.drv.step = +el.dataset.v; S.drv.late = null; S.drv.lateRes = null; render(); },
    dlateOpen() { S.drv.step = 1; S.drv.late = 0; S.drv.lateRes = null; render(); },
    dlate(el) {
      const d = +el.dataset.v;
      S.drv.late = d;
      S.drv.lateRes = E.reslot(day, S.drv.id, d, S.now);
      render();
    },
    dlateOk() {
      const r = S.drv.lateRes;
      if (r) { day = r.day; S.flash = r.moves.map((m) => m.id); toast(t('drv.applied')); }
      S.drv.late = null; S.drv.lateRes = null; render();
    },
    zone(el) { S.zone = el.dataset.v; render(); },
    delta(el) {
      const z = S.zone; const sh = el.dataset.sh; const k = el.dataset.k;
      S.deltas[z] = S.deltas[z] || { early: { f: 0, h: 0 }, late: { f: 0, h: 0 } };
      S.deltas[z][sh][k] = Math.max(-6, Math.min(12, S.deltas[z][sh][k] + +el.dataset.v));
      day.shifts = shiftsWithDeltas(); E.simulate(day); render();
    },
    resetDelta() { S.deltas = {}; day.shifts = shiftsWithDeltas(); E.simulate(day); render(); }
  };
  function focusDrawer() { const d = $('.drawer'); if (d) { const c = d.querySelector('button, a'); if (c) c.focus(); } }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (!a || !ACT[a.dataset.act]) return;
    if (a.tagName !== 'A') e.preventDefault();
    ACT[a.dataset.act](a, e);
  });
  document.addEventListener('keydown', (e) => {
    const tg = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && tg.matches && tg.matches('g[data-act]')) { e.preventDefault(); ACT[tg.dataset.act](tg, e); return; }
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(tg.tagName)) { const q = $('#q'); if (q) { e.preventDefault(); q.focus(); } return; }
    if (e.key === 'Escape' && tg.id === 'q') { tg.value = ''; renderSearch(''); return; }
    if (e.key === 'Escape' && (S.sel || S.plan)) ACT.close();
    if (e.key === 'Tab' && $('.drawer')) {
      const f = [...$('.drawer').querySelectorAll('button, a, select, input')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'q') { renderSearch(el.value); return; }
    if (el.id === 'time') { S.now = +el.value; $('#clock output').textContent = hm(S.now); clearTimeout(ACT.th); ACT.th = setTimeout(() => { S.scen = null; render(); if (S.view === 'tower') findScenario(); }, 120); return; }
    if (el.dataset.f) {
      const k = el.dataset.f;
      S.form[k] = el.type === 'checkbox' ? el.checked : el.value;
      if (k === 'supplier') {
        const s = sup(el.value);
        Object.assign(S.form, { temp: s.temp, adr: !!s.adr, asn: s.asn > 0.5, pallets: s.pal[1], mixedPallets: Math.round(s.pal[1] * s.mixed), cartons: s.floor > 0.5 ? s.cart[0] : 0, epal: s.epal > 0.5 ? s.pal[1] : 0 });
        S.pick = null; renderBook($('#view')); return;
      }
      S.pick = null;
      clearTimeout(ACT.bh); ACT.bh = setTimeout(renderBookResult, 150);
    }
  });
  document.addEventListener('focusout', (e) => {
    if (e.target.id === 'q') setTimeout(() => { if (!document.activeElement || !document.activeElement.closest('.search')) renderSearch(''); }, 150);
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'siteSel') { S.site = el.value; store.set('site', S.site); regenerate(); renderTop(); render(); }
    if (el.id === 'drvPick') { S.drv = { id: el.value, lang: null, step: 0, late: null, lateRes: null }; render(); }
    if (el.id === 'drvLang') { S.drv.lang = el.value; render(); }
  });
  window.addEventListener('hashchange', route);

  setInterval(() => {
    if (!S.playing) return;
    S.now = Math.min(E.CLOSE, S.now + S.speed);
    if (S.now >= E.CLOSE) S.playing = false;
    const tm = $('#time'); if (tm) tm.value = S.now;
    const o = $('#clock output'); if (o) o.textContent = hm(S.now);
    if (S.view === 'tower' && !S.plan) render();
    else if (S.view === 'driver') render();
    if (!S.playing) renderClock();
  }, 1000);

  regenerate();
  route();
}
