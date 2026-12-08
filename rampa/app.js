{
  const E = window.RampaEngine;
  const I = window.RampaI18n;
  const PX = 2; // px per minute on the door board
  const VIEWS = ['tower', 'book', 'driver', 'labour', 'insights'];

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

  /* ---------- shell ---------- */
  function renderTop() {
    document.documentElement.lang = S.lang;
    $('#top').innerHTML = `
      <a class="brand" href="#tower" aria-label="RAMPA">${brandMark()}<span>RAMPA</span></a>
      <label class="site"><span class="vh">${t('site')}</span>
        <select id="siteSel">${Object.values(E.SITES).map((s) => `<option value="${s.id}" ${s.id === S.site ? 'selected' : ''}>${esc(s.name)} · ${s.country}</option>`).join('')}</select></label>
      <nav class="nav scroll" aria-label="${t('views')}">${VIEWS.map((v) => `<a href="#${v}" class="${S.view === v ? 'on' : ''}" ${S.view === v ? 'aria-current="page"' : ''}>${t('nav.' + v)}</a>`).join('')}</nav>
      <div class="clock" id="clock"></div>
      <div class="lang" role="group" aria-label="${t('language')}">${['en', 'de'].map((l) => `<button data-act="lang" data-v="${l}" class="${S.lang === l ? 'on' : ''}" aria-pressed="${S.lang === l}">${l.toUpperCase()}</button>`).join('')}</div>`;
    renderClock();
  }
  function brandMark() {
    return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect x="2" y="6" width="28" height="22" rx="3" fill="var(--ink)"/><rect x="6" y="10" width="20" height="14" fill="var(--bg)"/>${[0, 1, 2, 3].map((i) => `<rect x="6" y="${11 + i * 3.4}" width="20" height="2" fill="var(--ink)" opacity=".85"/>`).join('')}<circle cx="27" cy="4" r="3" fill="var(--sig)"/></svg>`;
  }
  function renderClock() {
    const el = $('#clock');
    if (!el) return;
    el.innerHTML = `
      <button class="ic" data-act="play" aria-label="${S.playing ? t('pause') : t('play')}" title="${S.playing ? t('pause') : t('play')}">${S.playing ? '❚❚' : '▶'}</button>
      <output class="now" aria-live="off">${hm(S.now)}</output>
      <div class="spd" role="group" aria-label="${t('speed')}">${[1, 5, 15].map((s) => `<button data-act="speed" data-v="${s}" class="${S.speed === s ? 'on' : ''}" aria-pressed="${S.speed === s}">${s}×</button>`).join('')}</div>
      <input id="time" type="range" min="${E.OPEN}" max="${E.CLOSE}" step="5" value="${S.now}" aria-label="${t('timeOfDay')}">`;
  }

  function route() {
    const h = location.hash.replace('#', '');
    S.view = VIEWS.includes(h) ? h : 'tower';
    renderTop();
    render();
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
    renderToast();
  }
  function toast(msg) {
    S.toast = msg;
    renderToast();
    clearTimeout(toast.h);
    toast.h = setTimeout(() => { S.toast = null; renderToast(); }, 4200);
  }
  function renderToast() {
    $('#toast').innerHTML = S.toast ? `<div class="toast" role="status">${esc(S.toast)}</div>` : '';
  }

  /* ---------- control tower ---------- */
  function status(b) { return E.statusAt(b, S.now); }
  function renderTower(v) {
    const k = E.kpis(day, S.now);
    v.innerHTML = `
      <section class="band tower">
        <div class="head">
          <h1>${t('tower.title', { site: esc(site().name) })}</h1>
          <p class="sub">${t('tower.sub', { n: num(k.trucks), doors: 36 })} <span class="sample">${t('sample')}</span></p>
        </div>
        <div class="kpis">
          ${kpi(t('kpi.wait'), num(k.avgWait), t('min'), t('kpi.waitNote'), k.avgWait > 45 ? 'bad' : '')}
          ${kpi(t('kpi.turn'), num(k.avgTurn), t('min'), t('kpi.turnNote'))}
          ${kpi(t('kpi.ontime'), num(k.onTime), '%', t('kpi.ontimeNote', { n: k.lateEnroute }), k.onTime < 85 ? 'bad' : '')}
          ${kpi(t('kpi.util'), num(k.util), '%', t('kpi.utilNote'))}
          ${kpi(t('kpi.fees'), eur(k.fees), '', t('kpi.feesNote', { law: site().rule.law, free: site().rule.free }), k.fees > 0 ? 'bad' : '')}
          ${kpi(t('kpi.live'), `${k.yard} · ${k.unloading}`, '', t('kpi.liveNote', { done: k.done, ns: k.noShows }))}
        </div>
        <div class="tgrid">
          <div class="boardwrap">
            <div class="legend">${['planned', 'enroute', 'late', 'yard', 'unloading', 'done', 'noshow'].map((s) => `<span class="lg ${s}"><i></i>${t('st.' + s)}</span>`).join('')}</div>
            <div class="board-scroll" tabindex="0" aria-label="${t('board')}">${board()}</div>
          </div>
          <aside class="rail" id="rail"></aside>
        </div>
      </section>
      ${S.sel ? drawer() : ''}`;
    renderRail();
  }
  function kpi(label, value, unit, note, cls) {
    return `<div class="kpi ${cls || ''}"><div class="kl">${label}</div><div class="kv">${value}<small>${unit}</small></div><div class="kn">${note}</div></div>`;
  }
  function board() {
    const W = (E.CLOSE - E.OPEN) * PX;
    const hours = [];
    for (let h = 5; h <= 22; h++) hours.push(`<span style="left:${(h * 60 - E.OPEN) * PX}px">${String(h).padStart(2, '0')}</span>`);
    const groups = [['ambient', 1, 20], ['chilled', 21, 28], ['frozen', 29, 34], ['hazmat', 35, 36]];
    const byDoor = {};
    for (const b of day.bookings) if (!b.cancelled) (byDoor[b.door] = byDoor[b.door] || []).push(b);
    let rows = '';
    for (const [g, a, z] of groups) {
      rows += `<div class="grp"><div class="lab">${t('zone.' + g)}</div><div class="trk" style="width:${W}px"></div></div>`;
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
    const fl = S.flash.includes(b.id) ? ' flash' : '';
    const selc = S.sel === b.id ? ' sel' : '';
    const mine = b.mine ? ' mine' : '';
    return `${ghost}<button class="bk ${st}${fl}${selc}${mine}" style="left:${(x - E.OPEN) * PX}px;width:${Math.max(6, w * PX - 2)}px" data-act="sel" data-id="${b.id}" title="${esc(b.plate)} · ${esc(s.name)} · ${esc(c.name)} · ${hm(b.start)}">${extra}${label}</button>${eta}`;
  }

  function renderRail() {
    const el = $('#rail');
    if (!el) return;
    const yard = day.bookings.filter((b) => status(b) === 'yard').sort((a, b) => a.arr - b.arr);
    const next = day.bookings.filter((b) => ['enroute', 'late'].includes(status(b)) && b.start < S.now + 150).sort((a, b) => (a.track ? a.arr : a.start) - (b.track ? b.arr : b.start)).slice(0, 7);
    el.innerHTML = `${scenarioCard()}
      <section class="card">
        <h2>${t('yard.title')} <span class="cnt">${yard.length}</span></h2>
        ${yard.length ? `<ul class="list">${yard.slice(0, 8).map((b) => {
          const w = E.waitingCost(b, S.now, site());
          const left = site().rule.free - w.waitMin;
          return `<li><button class="li" data-act="sel" data-id="${b.id}"><span class="pl">${esc(b.plate)}</span><span class="mut">${t('doorN', { n: b.door })} · ${t('slotAt', { t: hm(b.start) })}</span><span class="wt ${w.waitMin > 45 ? 'bad' : ''}">${t('waitingMin', { m: S.now - b.arr })}${w.onTime && left > 0 && left < 45 ? `<em>${t('feeIn', { m: left })}</em>` : ''}${w.fee ? `<em>${eur(w.fee)}</em>` : ''}</span></button></li>`;
        }).join('')}</ul>` : `<p class="empty">${t('yard.empty')}</p>`}
      </section>
      <section class="card">
        <h2>${t('next.title')}</h2>
        ${next.length ? `<ul class="list">${next.map((b) => {
          const late = b.track && b.arr > b.start + E.TOL;
          return `<li><button class="li" data-act="sel" data-id="${b.id}"><span class="pl">${esc(b.plate)}</span><span class="mut">${esc(car(b.carrierId).name)} · ${t('doorN', { n: b.door })}</span><span class="wt ${late ? 'bad' : ''}">${b.track ? `ETA ${hm(b.arr)}` : t('noEta')}<em>${t('slotAt', { t: hm(b.start) })}${late ? ' · +' + (b.arr - b.start) + ' ' + t('min') : ''}</em></span></button></li>`;
        }).join('')}</ul>` : `<p class="empty">${t('next.empty')}</p>`}
      </section>
      ${alertsCard()}`;
  }
  function scenarioCard() {
    if (S.scen === 'loading') return `<section class="card scen"><h2>${t('scen.title')}</h2><p class="mut">${t('scen.loading')}</p></section>`;
    if (!S.scen) return `<section class="card scen"><h2>${t('scen.title')}</h2><p class="mut">${t('scen.none')}</p><button class="btn ghost" data-act="rescen">${t('scen.again')}</button></section>`;
    const b = byId(S.scen.id);
    if (!b) return '';
    return `<section class="card scen"><h2>${t('scen.title')}</h2>
      <p>${t('scen.text', { plate: `<b>${esc(b.plate)}</b>`, carrier: esc(car(b.carrierId).name), slot: hm(b.start), door: b.door, d: S.scen.delay })}</p>
      <div class="row2"><button class="btn" data-act="replan" data-id="${b.id}" data-d="${S.scen.delay}">${t('scen.run')}</button><button class="btn ghost" data-act="rescen">${t('scen.other')}</button></div></section>`;
  }
  function alertsCard() {
    const out = [];
    const lab = E.labourPlan(day, day.shifts, S.now).filter((r) => r.short && r.hour * 60 + 60 > S.now && r.hour * 60 < S.now + 120);
    for (const r of lab.slice(0, 2)) {
      const f = Math.max(0, r.forklift.need - r.forklift.have), h = Math.max(0, r.hand.need - r.hand.have);
      out.push(`<li class="al warn"><b>${t('al.labour', { zone: t('zone.' + r.zone), h: String(r.hour).padStart(2, '0') })}</b><span>${t('al.labourText', { f: num(f, 1), h: num(h, 1) })}</span><a href="#labour" class="lnk">${t('al.openLabour')}</a></li>`);
    }
    for (const b of day.bookings.filter((x) => status(x) === 'late' && x.track && x.arr > S.now).slice(0, 3)) {
      out.push(`<li class="al bad"><b>${t('al.late', { plate: esc(b.plate) })}</b><span>${t('al.lateText', { eta: hm(b.arr), slot: hm(b.start), m: b.arr - b.start })}</span><button class="lnk" data-act="replan" data-id="${b.id}" data-d="0">${t('al.replan')}</button></li>`);
    }
    for (const b of day.bookings.filter((x) => status(x) === 'noshow' && S.now - x.start < 90).slice(0, 2)) {
      out.push(`<li class="al"><b>${t('al.noshow', { plate: esc(b.plate) })}</b><span>${t('al.noshowText', { slot: hm(b.start), door: b.door })}</span></li>`);
    }
    return `<section class="card"><h2>${t('al.title')}</h2>${out.length ? `<ul class="alerts">${out.join('')}</ul>` : `<p class="empty">${t('al.none')}</p>`}</section>`;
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
      <header><div><h2 id="dtitle">${esc(b.plate)}</h2><p class="mut">${esc(b.id)} · ${esc(c.name)} (${c.country}) · ${t('lang.' + b.driverLang)}</p></div><button class="ic close" data-act="close" aria-label="${t('close')}">✕</button></header>
      <div class="chips"><span class="chip ${st}">${t('st.' + st)}</span><span class="chip">${t('doorN', { n: b.door })} · ${t('zone.' + (hazmat(b) ? 'hazmat' : zoneOf(b)))}</span>${b.mine ? `<span class="chip mine">${t('yourBooking')}</span>` : ''}</div>
      <dl class="facts"><div><dt>${t('f.supplier')}</dt><dd>${esc(s.name)}</dd></div><div><dt>${t('f.cargo')}</dt><dd>${cargoLine(b.cargo)}</dd></div></dl>
      <ol class="tl">${steps.map(([tm, lab, ok]) => `<li class="${ok ? 'ok' : ''}"><time>${tm}</time><span>${lab}</span></li>`).join('')}</ol>
      <h3>${t('pred.title')}</h3>
      ${predBlock(pred)}
      ${b.aEnd != null && b.aEnd <= S.now ? `<p class="mut">${t('pred.actual', { a: b.aEnd - b.aStart, p: pred.minutes })}</p>` : ''}
      <h3>${t('wait.title')}</h3>
      <p>${w.waitMin ? t('wait.text', { m: w.waitMin, free: w.freeMin, law: site().rule.law }) : t('wait.none')}${w.fee ? ` <b class="bad">${eur(w.fee)}</b>` : ''}${!w.onTime && b.arr != null && b.arr <= S.now ? ` <span class="mut">${t('wait.lateNoClaim')}</span>` : ''}</p>
      ${['planned', 'enroute', 'late'].includes(st) && !b.noShow ? `<h3>${t('whatif')}</h3><div class="row2">${[30, 60, 90].map((d) => `<button class="btn ghost" data-act="replan" data-id="${b.id}" data-d="${d}">${t('delayBy', { d })}</button>`).join('')}</div>` : ''}
      <div class="row2 end"><a class="btn ghost" href="#driver" data-act="driverFor" data-id="${b.id}">${t('openDriver')}</a></div>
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
    return `<div class="pred"><div class="pv"><b>${pred.minutes}</b><span>${t('min')}</span><em>${t('pred.band', { lo: pred.low, hi: pred.high })}</em></div>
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
        <div><h4>${t('plan.without')}</h4><p class="big bad">${num(r.waitWithout)} <small>${t('min')}</small></p><p class="mut">${t('plan.withoutText', { n: r.affectedWithout })}</p><p>${t('plan.fees')}: <b>${eur(r.feeWithout)}</b></p></div>
        <div><h4>${t('plan.with')}</h4><p class="big ok">${num(r.waitWith)} <small>${t('min')}</small></p><p class="mut">${t('plan.saved', { m: num(r.savedWaitMin) })}</p><p>${t('plan.fees')}: <b>${eur(r.feeWith)}</b></p></div></div>
        <p class="mut small">${t('plan.scope', { doors: r.doors.join(', ') })}</p>
        <h3>${t('plan.moves')}</h3>
        <ol class="moves">${r.moves.map((m) => { const x = byId(m.id) || r.day.bookings.find((q) => q.id === m.id); return `<li><b>${esc(x.plate)}</b> ${m.kind === 'pull' ? t('plan.pull') : t('plan.move')}<span>${t('doorN', { n: m.fromDoor })} ${hm(m.fromStart)} → <b>${t('doorN', { n: m.toDoor })} ${hm(m.toStart)}</b></span></li>`; }).join('')}</ol>
        <h3>${t('plan.msg')}</h3>
        <blockquote lang="${b.driverLang}">${esc(dt(b.driverLang, 'newSlot', { time: hm(r.moves[r.moves.length - 1].toStart), door: r.moves[r.moves.length - 1].toDoor }))}</blockquote>
        <p class="mut">${t('plan.msgVia', { lang: t('lang.' + b.driverLang) })}</p>`;
    }
    return `<div class="scrim" data-act="close"></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="ptitle">
      <header><div><h2 id="ptitle">${t('plan.title')}</h2><p class="mut">${esc(b.plate)} · ${esc(c.name)} · ${S.plan.delay ? t('plan.reported', { d: S.plan.delay }) : t('plan.etaLate')} · ETA ${hm(r.newEta || b.arr)}</p></div><button class="ic close" data-act="close" aria-label="${t('close')}">✕</button></header>
      ${body}
      <div class="row2 end">${r.moves.length ? `<button class="btn" data-act="apply">${t('plan.apply')}</button>` : ''}<button class="btn ghost" data-act="close">${r.moves.length ? t('plan.dismiss') : t('close')}</button></div>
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
  function renderBook(v) {
    const f = S.form;
    v.innerHTML = `<section class="band book">
      <div class="head"><h1>${t('book.title')}</h1><p class="sub">${t('book.sub')}</p></div>
      <div class="bgrid">
        <form class="card form" id="bookForm" novalidate>
          <h2>${t('book.cargo')}</h2>
          <div class="f2">
            <label for="f-supplier">${t('f.supplier')}<select id="f-supplier" data-f="supplier">${E.SUPPLIERS.map((s) => `<option value="${s.id}" ${s.id === f.supplier ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
            <label for="f-carrier">${t('f.carrier')}<select id="f-carrier" data-f="carrier">${E.CARRIERS.map((c) => `<option value="${c.id}" ${c.id === f.carrier ? 'selected' : ''}>${esc(c.name)} (${c.country})</option>`).join('')}</select></label>
          </div>
          <div class="f3">
            ${numField('pallets', t('f.pallets'), 0, 66)}${numField('mixedPallets', t('f.mixed'), 0, 66)}${numField('cartons', t('f.cartons'), 0, 5000)}
          </div>
          <fieldset class="seg"><legend>${t('f.temp')}</legend>${['ambient', 'chilled', 'frozen'].map((x) => `<label><input type="radio" name="temp" value="${x}" data-f="temp" ${f.temp === x ? 'checked' : ''}><span>${t('temp.' + x)}</span></label>`).join('')}</fieldset>
          <div class="checks">
            ${check('asn', t('f.asn'), t('f.asnHint'))}${check('adr', t('f.adr'), t('f.adrHint'))}${check('side', t('f.side'), t('f.sideHint'))}
          </div>
          <div class="f3">${numField('epal', t('f.epal'), 0, 66)}</div>
          <p class="mut small">${t('book.free')}</p>
        </form>
        <div class="bres" id="bres"></div>
      </div></section>`;
    renderBookResult();
  }
  const numField = (k, label, min, max) => `<label for="f-${k}">${label}<input id="f-${k}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${esc(S.form[k])}" data-f="${k}"></label>`;
  const check = (k, label, hint) => `<label class="ck" for="f-${k}"><input id="f-${k}" type="checkbox" data-f="${k}" ${S.form[k] ? 'checked' : ''}><span><b>${label}</b><small>${hint}</small></span></label>`;

  function renderBookResult() {
    const el = $('#bres');
    if (!el) return;
    const s = sup(S.form.supplier);
    const cargo = cargoFromForm();
    const pred = E.predictDuration(cargo, supModel(s));
    if (S.booked) {
      const b = byId(S.booked);
      el.innerHTML = `<section class="card done">
        <h2>${t('book.ok')}</h2><p class="big">${hm(b.start)} · ${t('doorN', { n: b.door })}</p>
        <p>${t('book.okText', { id: esc(b.id), plate: esc(b.plate), lang: t('lang.' + b.driverLang) })}</p>
        <blockquote lang="${b.driverLang}">${esc(dt(b.driverLang, 'invite', { time: hm(b.start), door: b.door, id: b.id }))}</blockquote>
        <div class="row2"><a class="btn" href="#tower" data-act="showOnBoard" data-id="${b.id}">${t('book.showBoard')}</a><a class="btn ghost" href="#driver" data-act="driverFor" data-id="${b.id}">${t('openDriver')}</a><button class="btn ghost" data-act="bookAgain">${t('book.again')}</button></div></section>`;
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
    const idealLine = idealPred.minutes < pred.minutes ? `<p class="note">${t('tip.all', { m: idealPred.minutes, t: idealFirst ? hm(idealFirst.start) : '–', now: sl[0] ? hm(sl[0].start) : '–' })}</p>` : '';
    el.innerHTML = `<section class="card">
        <h2>${t('pred.title')}</h2>
        ${predBlock(pred)}
        <p class="mut small">${t('pred.how', { s: esc(s.name), q: Math.round(s.dq * 100) })}</p>
        ${tips.filter((x) => x[1] > 0).length ? `<h3>${t('tip.title')}</h3><ul class="tips">${tips.filter((x) => x[1] > 0).map(([l, m]) => `<li><span>${l}</span><b>−${m} ${t('min')}</b></li>`).join('')}</ul>${idealLine}` : ''}
      </section>
      <section class="card">
        <h2>${t('slots.title')}</h2><p class="mut small">${t('slots.sub', { from: hm(from) })}</p>
        ${sl.length ? `<ul class="slots">${sl.map((x) => `<li><button class="slot ${pick && pick.start === x.start && pick.door === x.door ? 'on' : ''}" data-act="pick" data-door="${x.door}" data-start="${x.start}" aria-pressed="${!!(pick && pick.start === x.start && pick.door === x.door)}">
            <time>${hm(x.start)}</time><span class="sd"><b>${t('doorN', { n: x.door })}</b><span class="mut">${t('until', { t: hm(x.end) })}</span></span>
            <span class="rs">${x.reasons.map(reason).join('')}</span></button></li>`).join('')}</ul>` : `<p class="empty">${t('slots.none')}</p>`}
        <div class="confirm">${pick ? `<button class="btn wide" data-act="confirm">${t('book.confirm', { t: hm(pick.start), door: pick.door })}</button>` : `<p class="mut">${t('slots.pick')}</p>`}</div>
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
    if (!b) { v.innerHTML = `<section class="band"><p class="empty">${t('drv.none')}</p></section>`; return; }
    const lang = S.drv.lang || b.driverLang;
    const steps = ['confirm', 'route', 'gate', 'door', 'unload', 'done'];
    const L = (k, p) => dt(lang, k, p);
    v.innerHTML = `<section class="band driver">
      <div class="dgrid">
        <div class="dhead"><h1>${t('drv.title')}</h1><p class="sub">${t('drv.sub')}</p></div>
        <div class="dside">
          <ul class="ticks">${['drv.p1', 'drv.p2', 'drv.p3', 'drv.p4', 'drv.p5'].map((k) => `<li>${t(k)}</li>`).join('')}</ul>
          <label for="drvPick">${t('drv.truck')}<select id="drvPick">${[b].concat(day.bookings.filter((x) => x !== b && !x.noShow && x.arr != null && x.start > S.now - 60 && x.start < S.now + 300).slice(0, 40)).map((x) => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.plate)} · ${hm(x.start)} · ${t('doorN', { n: x.door })}</option>`).join('')}</select></label>
          <div class="steps" role="group" aria-label="${t('drv.steps')}">${steps.map((s, i) => `<button data-act="dstep" data-v="${i}" class="${S.drv.step === i ? 'on' : ''}" aria-pressed="${S.drv.step === i}">${i + 1}. ${t('drv.s.' + s)}</button>`).join('')}</div>
        </div>
        <div class="phone" lang="${lang}">
          <div class="pbar"><span>${hm(S.now)}</span><span>LTE ▮▮▮</span></div>
          <div class="pscreen">
            <div class="ptop"><span class="pbrand">RAMPA</span>
              <select id="drvLang" aria-label="${L('language')}">${I.driverLangs.map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${I.driverLangNames[l]}</option>`).join('')}</select></div>
            ${phoneStep(steps[S.drv.step], b, L)}
          </div>
        </div>
      </div></section>`;
    if (steps[S.drv.step] === 'gate') drawQr(b);
  }
  function phoneStep(step, b, L) {
    const s = sup(b.supplierId);
    const head = `<p class="pmeta">${esc(b.plate)} · ${esc(b.id)}</p>`;
    const journey = (cur) => `<ol class="tl ph">${[
      [hm(b.start - 120), L('j.confirm')], [b.track ? hm(b.arr) : '–', L('j.gate')], [hm(b.start), L('j.door', { door: b.door })], ['≈ ' + hm(b.start + b.pred), L('j.done')]
    ].map(([tm, l], i) => `<li class="${i < cur ? 'ok' : i === cur ? 'cur' : ''}"><time>${tm}</time><span>${esc(l)}</span></li>`).join('')}</ol>`;
    if (S.drv.late != null && step === 'route') {
      const r = S.drv.lateRes;
      const last = r && r.moves.length ? r.moves[r.moves.length - 1] : null;
      return `${head}<h2 class="ph2">${esc(L('late.title'))}</h2>
        <div class="pchoice">${[15, 30, 60, 90].map((d) => `<button data-act="dlate" data-v="${d}" class="${S.drv.late === d ? 'on' : ''}">+${d} min</button>`).join('')}</div>
        ${r ? `<div class="pcard ${last ? 'ok' : ''}">${last ? `<p class="pbig">${hm(last.toStart)} · ${esc(L('doorWord'))} ${last.toDoor}</p><p>${esc(L('late.moved'))}</p>` : `<p>${esc(L(r.noSlot ? 'late.tomorrow' : 'late.kept'))}</p>`}</div>
        <button class="pbtn" data-act="dlateOk">${esc(L('ok'))}</button>` : `<p class="pmut">${esc(L('late.hint'))}</p>`}`;
    }
    switch (step) {
      case 'confirm': return `${head}<h2 class="ph2">${esc(L('confirm.title', { time: hm(b.start) }))}</h2><p class="pmut">${esc(s.name)} · ${esc(site().name)}</p>${journey(0)}
        <button class="pbtn" data-act="dstep" data-v="1">${esc(L('confirm.yes'))}</button><button class="pbtn alt" data-act="dlateOpen">${esc(L('late.btn'))}</button>`;
      case 'route': return `${head}<p class="pmut">${esc(L('route.eta'))}</p><p class="pbig">${b.track ? hm(Math.max(S.now + 1, b.arr)) : hm(b.start - 15)}</p><p>${esc(L('route.slot', { time: hm(b.start) }))}</p>${journey(1)}
        <button class="pbtn alt" data-act="dlateOpen">${esc(L('late.btn'))}</button><p class="pmut">${esc(L('route.docs'))}</p>`;
      case 'gate': return `${head}<h2 class="ph2">${esc(L('gate.title'))}</h2><div class="qr" id="qr" role="img" aria-label="QR ${esc(b.id)}"></div><p class="pmut">${esc(L('gate.hint'))}</p>`;
      case 'door': {
        const waiting = b.aStart != null && b.aStart > (b.arr || 0) + 15;
        return `${head}<p class="pmut">${esc(L('door.go'))}</p><p class="pdoor">${b.door}</p>${yardMap(b.door)}<p>${esc(waiting ? L('door.wait', { lane: 'B', time: hm(b.aStart) }) : L('door.now'))}</p>`;
      }
      case 'unload': {
        const pred = E.predictDuration(b.cargo, supModel(s));
        return `${head}<h2 class="ph2">${esc(L('unload.title'))}</h2><p class="pbig">≈ ${pred.minutes} min</p><div class="pprog"><i style="width:45%"></i></div><p class="pmut">${esc(L('unload.hint', { time: hm((b.aStart || b.start) + pred.minutes) }))}</p>`;
      }
      default: {
        const given = b.cargo.epal || b.cargo.pallets, back = Math.max(0, given - 2);
        return `${head}<h2 class="ph2">${esc(L('done.title'))}</h2>
          <div class="pcard"><p class="pmut">${esc(L('done.pallets'))}</p><dl class="pal"><div><dt>${esc(L('done.given'))}</dt><dd>${given}</dd></div><div><dt>${esc(L('done.back'))}</dt><dd>${back}</dd></div><div><dt>${esc(L('done.balance'))}</dt><dd>${back - given}</dd></div></dl></div>
          <div class="pcard ok"><p>${esc(L('done.ecmr'))}</p></div><p class="pmut">${esc(L('done.bye'))}</p>`;
      }
    }
  }
  function yardMap(door) {
    const x = 18 + ((door - 1) % 18) * 15, top = door <= 18;
    return `<svg class="ymap" viewBox="0 0 300 150" role="img" aria-label="Yard map"><rect x="10" y="10" width="280" height="40" rx="4" fill="var(--panel2)" stroke="var(--line)"/>
      ${Array.from({ length: 18 }, (_, i) => `<rect x="${14 + i * 15}" y="${top ? 44 : 14}" width="11" height="6" fill="${(top ? i + 1 : i + 19) === door ? 'var(--sig)' : 'var(--line)'}"/>`).join('')}
      <rect x="10" y="${top ? 100 : 100}" width="80" height="40" rx="4" fill="none" stroke="var(--line)" stroke-dasharray="4 3"/><text x="50" y="125" text-anchor="middle" font-size="12" fill="var(--mut)">B</text>
      <path d="M150 145 L150 80 L${x + 5} 80 L${x + 5} ${top ? 52 : 22}" fill="none" stroke="var(--pri)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="150" cy="140" r="6" fill="var(--pri)"/></svg>`;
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
  function renderLabour(v) {
    const rows = E.labourPlan(day, day.shifts, S.now);
    const z = S.zone;
    const zr = rows.filter((r) => r.zone === z);
    const max = Math.max(4, ...zr.map((r) => Math.max(r.forklift.need, r.forklift.have, r.hand.need, r.hand.have)));
    const short = rows.filter((r) => r.short);
    const worst = short.slice().sort((a, b) => a.gap - b.gap)[0];
    const kNow = E.kpis(day, E.CLOSE), kBase = E.kpis(baseDay, E.CLOSE);
    const d = S.deltas[z] || { early: { f: 0, h: 0 }, late: { f: 0, h: 0 } };
    v.innerHTML = `<section class="band labour">
      <div class="head"><h1>${short.length ? t('lab.titleShort', { n: short.length }) : t('lab.titleOk')}</h1>
      <p class="sub">${worst ? t('lab.worst', { h: String(worst.hour).padStart(2, '0'), zone: t('zone.' + worst.zone), f: num(Math.max(0, worst.forklift.need - worst.forklift.have), 1), hh: num(Math.max(0, worst.hand.need - worst.hand.have), 1) }) : t('lab.sub')}</p></div>
      <div class="lgrid">
        <div class="card">
          <div class="zt" role="tablist" aria-label="${t('lab.zones')}">${E.ZONES.map((x) => `<button role="tab" aria-selected="${x === z}" class="${x === z ? 'on' : ''}" data-act="zone" data-v="${x}">${t('temp.' + x)}<small>${rows.filter((r) => r.zone === x && r.short).length ? t('lab.hShort', { n: rows.filter((r) => r.zone === x && r.short).length }) : '✓'}</small></button>`).join('')}</div>
          <div class="hchart" role="img" aria-label="${t('lab.chart')}">${zr.map((r) => `<div class="hc ${r.short ? 'short' : ''} ${r.hour * 60 <= S.now && S.now < r.hour * 60 + 60 ? 'cur' : ''}">
              <div class="bars"><div class="b f" style="height:${(100 * r.forklift.need) / max}%"></div><div class="b h" style="height:${(100 * r.hand.need) / max}%"></div>
              <i class="cap f" style="bottom:${(100 * r.forklift.have) / max}%"></i><i class="cap h" style="bottom:${(100 * r.hand.have) / max}%"></i></div>
              <span>${String(r.hour).padStart(2, '0')}</span></div>`).join('')}</div>
          <div class="legend"><span class="lg fk"><i></i>${t('lab.forkNeed')}</span><span class="lg hd"><i></i>${t('lab.handNeed')}</span><span class="lg capl"><i></i>${t('lab.cap')}</span></div>
        </div>
        <div class="card">
          <h2>${t('lab.adjust', { zone: t('temp.' + z) })}</h2>
          ${['early', 'late'].map((sh) => `<div class="stepper"><span class="sl">${t('lab.' + sh)}</span>${[['f', t('lab.fork')], ['h', t('lab.hand')]].map(([k, l]) => `<div class="st"><span>${l}</span><button class="ic" data-act="delta" data-sh="${sh}" data-k="${k}" data-v="-1" aria-label="${l} −1">−</button><output>${d[sh][k] > 0 ? '+' : ''}${d[sh][k]}</output><button class="ic" data-act="delta" data-sh="${sh}" data-k="${k}" data-v="1" aria-label="${l} +1">+</button></div>`).join('')}</div>`).join('')}
          <h3>${t('lab.effect')}</h3>
          <table class="eff"><thead><tr><th></th><th>${t('lab.base')}</th><th>${t('lab.now')}</th></tr></thead><tbody>
            <tr><td>${t('kpi.wait')}</td><td class="n">${kBase.avgWait} ${t('min')}</td><td class="n"><b>${kNow.avgWait} ${t('min')}</b></td></tr>
            <tr><td>${t('kpi.turn')}</td><td class="n">${kBase.avgTurn} ${t('min')}</td><td class="n"><b>${kNow.avgTurn} ${t('min')}</b></td></tr>
            <tr><td>${t('kpi.fees')}</td><td class="n">${eur(kBase.fees)}</td><td class="n"><b>${eur(kNow.fees)}</b></td></tr></tbody></table>
          <p class="mut small">${t('lab.note')}</p>
          <button class="btn ghost" data-act="resetDelta">${t('lab.reset')}</button>
        </div>
      </div></section>`;
  }

  /* ---------- insights ---------- */
  function renderInsights(v) {
    const ss = E.supplierStats(day, S.now);
    const cs = E.carrierStats(day, S.now);
    const ca = E.causes(day, S.now);
    const avoid = ss.reduce((s, x) => s + x.avoidable, 0);
    const maxC = Math.max(1, ...ca.map((c) => c.minutes));
    const fees = day.bookings.map((b) => ({ b, w: E.waitingCost(b, S.now, site()) })).filter((x) => x.w.waitMin > 0).sort((a, b) => b.w.fee - a.w.fee || b.w.waitMin - a.w.waitMin).slice(0, 10);
    v.innerHTML = `<section class="band insights">
      <div class="head"><h1>${t('ins.title', { h: num(avoid / 60, 1) })}</h1><p class="sub">${t('ins.sub', { t: hm(S.now) })}</p></div>
      <div class="igrid">
        <div class="card"><h2>${t('ins.causes')}</h2>
          <ul class="hbars">${ca.map((c) => `<li><span>${t('cause.' + c.key)}</span><div class="hb"><i class="${c.key}" style="width:${(100 * c.minutes) / maxC}%"></i></div><b>${num(c.minutes / 60, 1)} h</b></li>`).join('')}</ul>
          <p class="mut small">${t('ins.causesNote')}</p></div>
        <div class="card"><h2>${t('ins.rules')}</h2>
          <ul class="rules">${Object.values(E.SITES).map((s) => `<li class="${s.id === S.site ? 'on' : ''}"><b>${s.country}</b><span>${esc(s.rule.law)}</span><span>${t('ins.ruleText', { free: s.rule.free, rate: eur(s.rule.rate), unit: s.rule.unit })}</span></li>`).join('')}</ul>
          <p class="mut small">${t('ins.rulesNote')}</p></div>
      </div>
      <div class="card"><h2>${t('ins.suppliers')}</h2>
        <div class="scroll"><table class="stack"><thead><tr><th>${t('f.supplier')}</th><th class="n">${t('ins.trucks')}</th><th class="n">ASN</th><th class="n">${t('ins.ontime')}</th><th class="n">${t('ins.unload')}</th><th class="n">${t('ins.acc')}</th><th class="n">${t('ins.avoid')}</th></tr></thead>
        <tbody>${ss.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${x.trucks}</td><td class="n ${x.asn < 60 ? 'bad' : ''}">${x.asn}%</td><td class="n">${x.done ? x.onTime + '%' : '–'}</td><td class="n">${x.done ? x.avgUnload + ' ' + t('min') : '–'}</td><td class="n">${x.done ? x.accuracy + '%' : '–'}</td><td class="n"><b>${x.done ? x.avoidablePer + ' ' + t('min') : '–'}</b></td></tr>`).join('')}</tbody></table></div>
        <p class="mut small">${t('ins.avoidNote')}</p></div>
      <div class="igrid">
        <div class="card"><h2>${t('ins.carriers')}</h2>
          <div class="scroll"><table class="stack"><thead><tr><th>${t('f.carrier')}</th><th class="n">${t('ins.trucks')}</th><th class="n">${t('ins.ontime')}</th><th class="n">${t('ins.avgLate')}</th><th class="n">${t('ins.noshows')}</th></tr></thead>
          <tbody>${cs.map((x) => `<tr><td>${esc(x.name)} <span class="mut">${x.country}</span></td><td class="n">${x.trucks}</td><td class="n">${x.onTime}%</td><td class="n">${x.avgLate} ${t('min')}</td><td class="n">${x.noShows}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><h2>${t('ins.fees', { law: site().rule.law })}</h2>
          ${fees.length ? `<div class="scroll"><table class="stack"><thead><tr><th>${t('ins.truck')}</th><th class="n">${t('ins.slot')}</th><th class="n">${t('ins.wait')}</th><th class="n">${t('ins.fee')}</th></tr></thead>
          <tbody>${fees.map(({ b, w }) => `<tr><td><button class="lnk" data-act="selGo" data-id="${b.id}">${esc(b.plate)}</button> <span class="mut">${esc(car(b.carrierId).name)}</span></td><td class="n">${hm(b.start)}</td><td class="n">${w.waitMin} ${t('min')}${w.onTime ? '' : ` <span class="mut">${t('ins.lateOwn')}</span>`}</td><td class="n"><b>${w.fee ? eur(w.fee) : '–'}</b></td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${t('ins.noFees')}</p>`}
          <p class="mut small">${t('ins.feesNote')}</p></div>
      </div></section>`;
  }

  /* ---------- actions ---------- */
  const ACT = {
    lang(el) { S.lang = el.dataset.v; store.set('lang', S.lang); renderTop(); render(); },
    play() { S.playing = !S.playing; renderClock(); },
    speed(el) { S.speed = +el.dataset.v; renderClock(); },
    sel(el) { S.sel = el.dataset.id; S.plan = null; render(); focusDrawer(); },
    selGo(el) { S.sel = el.dataset.id; S.plan = null; location.hash = 'tower'; },
    close() { const id = S.sel; S.sel = null; S.plan = null; render(); const b = document.querySelector(`[data-id="${id}"]`); if (b) b.focus(); },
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
