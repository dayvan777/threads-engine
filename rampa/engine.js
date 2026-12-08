/* RAMPA logistics engine. Pure functions, no DOM. Times are minutes from midnight. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RampaEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const OPEN = 300;      // 05:00
  const CLOSE = 1320;    // 22:00
  const GATE = 6;        // gate check-in to ready at door
  const CHANGE = 4;      // door changeover between trucks
  const EARLY = 30;      // a truck may start at most this much before its slot
  const TOL = 10;        // arrival tolerance after slot start

  const ceil5 = (m) => Math.ceil(m / 5) * 5;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function rng(seed) {
    let s = Math.abs(Math.floor(seed)) % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  /* ---------- sites and waiting-time rules (sample values, see UI notes) ---------- */
  const SITES = {
    KS: { id: 'KS', name: 'DC Kassel', country: 'DE', rule: { free: 120, rate: 45, unit: 30, law: '§ 412 HGB' } },
    VR: { id: 'VR', name: 'DC Verona', country: 'IT', rule: { free: 90, rate: 100, unit: 60, law: 'L. 105/2025' } },
    ZR: { id: 'ZR', name: 'DC Zaragoza', country: 'ES', rule: { free: 60, rate: 38.6, unit: 60, law: 'RDL 3/2022' } }
  };

  /* ---------- doors: 1-20 ambient, 21-28 chilled, 29-34 frozen, 35-36 ambient ADR; 5-6 side loading ---------- */
  const DOORS = Array.from({ length: 36 }, (_, i) => {
    const id = i + 1;
    const zone = id <= 20 ? 'ambient' : id <= 28 ? 'chilled' : id <= 34 ? 'frozen' : 'ambient';
    const dist = [35, 40, 50, 60, 70, 85, 30, 45, 55, 65, 75, 90, 40, 50, 60, 80, 95, 110, 120, 135,
      30, 35, 45, 55, 60, 70, 80, 90, 25, 30, 40, 50, 60, 75, 140, 150][i];
    return { id, zone, adr: id >= 35, side: id === 5 || id === 6, dist };
  });

  /* ---------- fictional suppliers and carriers (sample data) ---------- */
  const SUPPLIERS = [
    { id: 'S01', name: 'Nordhaus Getränke', temp: 'ambient', pal: [26, 33], mixed: 0.02, floor: 0, cart: [0, 0], asn: 0.97, epal: 0.9, factor: 0.95, dq: 0.92 },
    { id: 'S02', name: 'Kessler Haushaltswaren', temp: 'ambient', pal: [10, 24], mixed: 0.4, floor: 0.3, cart: [400, 1100], asn: 0.4, epal: 0.5, factor: 1.15, dq: 0.5 },
    { id: 'S03', name: 'Weser Papier', temp: 'ambient', pal: [20, 33], mixed: 0.05, floor: 0, cart: [0, 0], asn: 0.9, epal: 0.7, factor: 1.0, dq: 0.85 },
    { id: 'S04', name: 'Vogel Elektro', temp: 'ambient', pal: [6, 18], mixed: 0.6, floor: 0.5, cart: [300, 900], asn: 0.3, epal: 0.3, factor: 1.3, dq: 0.35 },
    { id: 'S05', name: 'Falkner Textil', temp: 'ambient', pal: [0, 4], mixed: 0.5, floor: 0.9, cart: [800, 1500], asn: 0.6, epal: 0, factor: 1.1, dq: 0.6 },
    { id: 'S06', name: 'Lindner Konserven', temp: 'ambient', pal: [24, 33], mixed: 0.05, floor: 0, cart: [0, 0], asn: 0.85, epal: 0.8, factor: 1.0, dq: 0.8 },
    { id: 'S07', name: 'Baumann Drogerie', temp: 'ambient', pal: [12, 26], mixed: 0.5, floor: 0.1, cart: [200, 600], asn: 0.7, epal: 0.6, factor: 1.05, dq: 0.7 },
    { id: 'S08', name: 'Alpenfrisch Molkerei', temp: 'chilled', pal: [18, 33], mixed: 0.05, floor: 0, cart: [0, 0], asn: 0.9, epal: 0.9, factor: 0.95, dq: 0.9 },
    { id: 'S09', name: 'Rheintal Frischback', temp: 'chilled', pal: [10, 22], mixed: 0.3, floor: 0, cart: [0, 0], asn: 0.75, epal: 0.6, factor: 1.0, dq: 0.75 },
    { id: 'S10', name: 'Sonnberg Obst & Gemüse', temp: 'chilled', pal: [20, 33], mixed: 0.15, floor: 0, cart: [0, 0], asn: 0.5, epal: 0.8, factor: 1.1, dq: 0.6 },
    { id: 'S11', name: 'Ostsee Fisch', temp: 'chilled', pal: [8, 18], mixed: 0.2, floor: 0, cart: [0, 0], asn: 0.7, epal: 0.5, factor: 1.05, dq: 0.7 },
    { id: 'S12', name: 'Brandt Tiefkühl', temp: 'frozen', pal: [22, 33], mixed: 0.05, floor: 0, cart: [0, 0], asn: 0.8, epal: 0.7, factor: 1.0, dq: 0.8 },
    { id: 'S13', name: 'Polar Eiswerk', temp: 'frozen', pal: [18, 30], mixed: 0.2, floor: 0, cart: [0, 0], asn: 0.6, epal: 0.5, factor: 1.1, dq: 0.6 },
    { id: 'S14', name: 'Hansa Chemie', temp: 'ambient', adr: true, pal: [8, 20], mixed: 0.1, floor: 0, cart: [0, 0], asn: 0.9, epal: 0.4, factor: 1.05, dq: 0.85 }
  ];
  const CARRIERS = [
    { id: 'C01', name: 'Spedition Krüger', country: 'DE', lang: 'de', late: 0.08, noShow: 0.01, w: 3 },
    { id: 'C02', name: 'Elbe Logistik', country: 'DE', lang: 'de', late: 0.12, noShow: 0.02, w: 2 },
    { id: 'C03', name: 'TransVistula', country: 'PL', lang: 'pl', late: 0.16, noShow: 0.02, w: 3 },
    { id: 'C04', name: 'Wisła Cargo', country: 'PL', lang: 'pl', late: 0.22, noShow: 0.03, w: 2 },
    { id: 'C05', name: 'Carpatia Freight', country: 'RO', lang: 'ro', late: 0.2, noShow: 0.03, w: 2 },
    { id: 'C06', name: 'Dnipro Cargo', country: 'UA', lang: 'uk', late: 0.18, noShow: 0.02, w: 2 },
    { id: 'C07', name: 'Anadolu Lojistik', country: 'TR', lang: 'tr', late: 0.25, noShow: 0.04, w: 1 },
    { id: 'C08', name: 'Lombarda Trasporti', country: 'IT', lang: 'en', late: 0.14, noShow: 0.02, w: 1 },
    { id: 'C09', name: 'Baltic Road', country: 'LT', lang: 'ru', late: 0.15, noShow: 0.02, w: 2 },
    { id: 'C10', name: 'Moravia Trans', country: 'CZ', lang: 'en', late: 0.1, noShow: 0.01, w: 1 }
  ];
  const supplierById = (id) => SUPPLIERS.find((s) => s.id === id);
  const carrierById = (id) => CARRIERS.find((c) => c.id === id);

  /* ---------- unloading duration model ---------- */
  const K = { dock: 8, pallet: 0.45, mixed: 0.85, noAsn: 0.9, cartonsPerMin: 18, chilled: 4, frozen: 6, adr: 10, epalBase: 4, epalPer: 0.25 };

  function predictDuration(cargo, supplier) {
    const c = Object.assign({ pallets: 0, mixedPallets: 0, cartons: 0, asn: true, temp: 'ambient', adr: false, epal: 0 }, cargo);
    const pallets = Math.max(0, +c.pallets || 0);
    const mixed = Math.min(pallets, Math.max(0, +c.mixedPallets || 0));
    const cartons = Math.max(0, +c.cartons || 0);
    const epal = Math.max(0, +c.epal || 0);
    const raw = [
      ['dock', K.dock],
      ['pallets', pallets * K.pallet],
      ['mixed', mixed * K.mixed],
      ['noAsn', c.asn ? 0 : pallets * K.noAsn + (cartons > 0 ? cartons / K.cartonsPerMin * 0.15 : 0)],
      ['cartons', cartons / K.cartonsPerMin],
      ['temp', c.temp === 'frozen' ? K.frozen : c.temp === 'chilled' ? K.chilled : 0],
      ['adr', c.adr ? K.adr : 0],
      ['epal', epal > 0 ? K.epalBase + epal * K.epalPer : 0]
    ];
    const sub = raw.reduce((s, p) => s + p[1], 0);
    const factor = supplier && Number.isFinite(+supplier.factor) ? +supplier.factor : 1;
    raw.push(['supplier', sub * (factor - 1)]);
    const total = sub * factor;
    const minutes = Math.max(K.dock, Math.round(total));
    const parts = raw.map(([key, m]) => ({ key, minutes: Math.round(m) })).filter((p) => p.minutes !== 0);
    const diff = minutes - parts.reduce((s, p) => s + p.minutes, 0);
    if (diff && parts.length) parts.sort((a, b) => b.minutes - a.minutes)[0].minutes += diff;
    const dq = supplier && Number.isFinite(+supplier.dataQuality) ? +supplier.dataQuality : 0.5;
    const pct = 10 + 15 * (1 - Math.min(1, Math.max(0, dq))) + (c.asn ? 0 : 5);
    return {
      minutes,
      low: Math.min(minutes - 1, Math.round(minutes * (1 - pct / 100))),
      high: Math.max(minutes + 1, Math.round(minutes * (1 + pct / 100))),
      pct: Math.round(pct),
      parts: parts.sort((a, b) => order(a.key) - order(b.key))
    };
  }
  const PART_ORDER = ['dock', 'pallets', 'mixed', 'noAsn', 'cartons', 'temp', 'adr', 'epal', 'supplier'];
  const order = (k) => PART_ORDER.indexOf(k);

  /* Same cargo, best practice: ASN with SSCC, single-SKU pallets, palletised instead of floor-loaded. */
  function idealCargo(cargo) {
    const c = Object.assign({}, cargo);
    const extraPallets = c.cartons > 0 ? Math.ceil(c.cartons / 45) : 0;
    return Object.assign(c, { asn: true, mixedPallets: 0, cartons: 0, pallets: (+c.pallets || 0) + extraPallets });
  }

  function crewNeed(cargo) {
    let forklift = cargo.pallets > 0 ? 1 : 0;
    let hand = cargo.cartons > 0 ? 2 : 0;
    if (cargo.mixedPallets > 0 || !cargo.asn) hand += 1;
    if (!forklift && !hand) hand = 1;
    return { forklift, hand };
  }

  function doorFit(door, cargo) {
    const reasons = [];
    if (cargo.temp !== door.zone) return { ok: false, score: 0, reasons: [{ k: 'tempMismatch' }] };
    if (cargo.adr && !door.adr) return { ok: false, score: 0, reasons: [{ k: 'needsAdr' }] };
    if (cargo.side && !door.side) return { ok: false, score: 0, reasons: [{ k: 'needsSide' }] };
    let score = 100 - door.dist / 5;
    reasons.push({ k: 'zone', p: { zone: door.zone } });
    if (cargo.adr) reasons.push({ k: 'adrDoor' });
    else if (door.adr) score -= 15;
    if (cargo.side) reasons.push({ k: 'sideDoor' });
    else if (door.side) score -= 5;
    reasons.push({ k: 'dist', p: { m: door.dist } });
    return { ok: true, score, reasons };
  }

  /* ---------- day generation and simulation ---------- */
  function plate(country, R) {
    const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
    const l = (n) => Array.from({ length: n }, () => L[Math.floor(R() * L.length)]).join('');
    const d = (n) => Array.from({ length: n }, () => Math.floor(R() * 10)).join('');
    switch (country) {
      case 'DE': return `${['KS', 'HB', 'H', 'GÖ', 'F'][Math.floor(R() * 5)]}-${l(2)} ${d(3)}`;
      case 'PL': return `W${l(2)} ${d(4)}${l(1)}`;
      case 'RO': return `B ${d(3)} ${l(3)}`;
      case 'UA': return `A${l(1)} ${d(4)} ${l(2)}`;
      case 'TR': return `34 ${l(3)} ${d(3)}`;
      case 'IT': return `${l(2)} ${d(3)}${l(2)}`;
      case 'LT': return `${l(3)} ${d(3)}`;
      default: return `${d(1)}${l(1)}${d(1)} ${d(4)}`;
    }
  }

  function makeCargo(s, R) {
    const span = (a) => a[0] + Math.floor(R() * (a[1] - a[0] + 1));
    const floor = R() < s.floor;
    let pallets = span(s.pal);
    const cartons = floor ? span(s.cart) : 0;
    if (floor && s.pal[1] > 4) pallets = Math.round(pallets * 0.3);
    const mixedPallets = Math.round(pallets * s.mixed * (0.5 + R()));
    const asn = R() < s.asn;
    return {
      pallets, mixedPallets: Math.min(pallets, mixedPallets), cartons, asn,
      sscc: asn ? pallets : 0, temp: s.temp, adr: !!s.adr, side: false,
      epal: R() < s.epal ? Math.max(0, pallets - Math.floor(R() * 3)) : 0
    };
  }

  function pickWeighted(list, R) {
    const tot = list.reduce((s, x) => s + x.w, 0);
    let r = R() * tot;
    for (const x of list) if ((r -= x.w) < 0) return x;
    return list[list.length - 1];
  }

  function generateDay(seed, siteId) {
    const site = SITES[siteId] || SITES.KS;
    const R = rng(seed * 7919 + Object.keys(SITES).indexOf(site.id) * 104729 + 17);
    const raw = [];
    for (const door of DOORS) {
      const pool = SUPPLIERS.filter((s) => s.temp === door.zone && (door.adr ? true : !s.adr));
      let t = OPEN + Math.floor(R() * 25);
      for (;;) {
        let sup = pool[Math.floor(R() * pool.length)];
        if (door.adr && R() < 0.7) sup = supplierById('S14');
        const cargo = makeCargo(sup, R);
        const pred = predictDuration(cargo, { factor: sup.factor, dataQuality: sup.dq });
        const len = ceil5(pred.minutes);
        const start = ceil5(t);
        if (start + len > CLOSE) break;
        const car = pickWeighted(CARRIERS, R);
        const r = R();
        let noShow = false, dev;
        if (r < car.noShow) noShow = true;
        else if (r < car.noShow + car.late) dev = 15 + R() * 55;
        else if (r < car.noShow + car.late + 0.1) dev = -(20 + R() * 40);
        else dev = -10 + R() * 22;
        raw.push({
          door: door.id, start, end: start + len, cargo, supplierId: sup.id, carrierId: car.id,
          country: car.country, driverLang: car.lang, plate: plate(car.country, R),
          pred: pred.minutes, noShow, arr: noShow ? null : Math.round(start - 15 + dev),
          noise: +(0.9 + R() * 0.25).toFixed(3), track: R() < 0.85
        });
        t = start + len + 10 + R() * 50;
      }
    }
    raw.sort((a, b) => a.start - b.start || a.door - b.door);
    raw.forEach((b, i) => { b.id = 'RB-' + (24100 + i); });
    const day = { seed, site: site.id, bookings: raw, nextId: 24100 + raw.length, shifts: defaultShifts() };
    simulate(day);
    return day;
  }

  /* Discrete-event simulation per temperature zone. A door serves trucks that are at the gate, in slot
     order, never earlier than EARLY before the slot, and only when the zone has the crew on shift
     (forklift drivers and hand unloaders). Staff shortages therefore turn into yard waiting. */
  function simulate(day) {
    const shifts = day.shifts || defaultShifts();
    for (const b of day.bookings) { delete b.aStart; delete b.aEnd; delete b.held; delete b.rd; }
    for (const zone of ZONES) {
      const doors = DOORS.filter((d) => d.zone === zone).map((d) => d.id);
      const queue = {};
      doors.forEach((d) => { queue[d] = []; });
      let left = 0;
      for (const b of day.bookings) {
        if (b.cancelled || b.noShow || b.arr == null || !queue[b.door]) continue;
        b.rd = Math.max(b.arr + GATE, b.start - EARLY);
        queue[b.door].push(b); left++;
      }
      doors.forEach((d) => queue[d].sort((x, y) => x.start - y.start));
      const doorFree = {};
      doors.forEach((d) => { doorFree[d] = OPEN; });
      let active = [];
      let t = OPEN;
      let guard = 0;
      while (left && guard++ < 20000) {
        active = active.filter((a) => a.end > t);
        const h = Math.max(5, Math.min(21, Math.floor(t / 60)));
        const have = (shifts[zone] && shifts[zone][h]) || { forklift: 0, hand: 0 };
        const used = { forklift: 0, hand: 0 };
        for (const a of active) { used.forklift += a.crew.forklift; used.hand += a.crew.hand; }
        const picks = [];
        for (const d of doors) {
          if (doorFree[d] > t) continue;
          const b = queue[d].find((x) => x.rd <= t);
          if (b) picks.push(b);
        }
        picks.sort((x, y) => x.start - y.start);
        for (const b of picks) {
          const crew = crewNeed(b.cargo);
          const fits = used.forklift + crew.forklift <= have.forklift && used.hand + crew.hand <= have.hand;
          if (!fits && active.length) { b.held = true; continue; }
          b.aStart = t;
          b.aEnd = t + Math.max(K.dock, Math.round(b.pred * b.noise));
          doorFree[b.door] = b.aEnd + CHANGE;
          active.push({ end: b.aEnd, crew });
          used.forklift += crew.forklift; used.hand += crew.hand;
          queue[b.door].splice(queue[b.door].indexOf(b), 1);
          left--;
        }
        let next = (Math.floor(t / 60) + 1) * 60;
        for (const a of active) if (a.end > t && a.end < next) next = a.end;
        for (const d of doors) {
          if (doorFree[d] > t && doorFree[d] < next) next = doorFree[d];
          for (const b of queue[d]) if (b.rd > t && b.rd < next) next = b.rd;
        }
        t = next;
      }
    }
    return day;
  }

  const waitOf = (b) => (b.aStart != null && b.arr != null ? Math.max(0, b.aStart - (b.arr + GATE)) : 0);
  const totalWait = (day) => day.bookings.reduce((s, b) => s + (b.cancelled ? 0 : waitOf(b)), 0);

  function statusAt(b, now) {
    if (b.cancelled) return 'cancelled';
    if (b.noShow) return now >= b.start + 30 ? 'noshow' : now >= b.start + TOL ? 'late' : 'planned';
    if (now < b.arr) {
      const lateEta = b.arr > b.start + TOL;
      if (b.track && b.arr - now <= 180) return lateEta ? 'late' : 'enroute';
      return now > b.start + TOL ? 'late' : 'planned';
    }
    if (now < b.aStart) return 'yard';
    if (now < b.aEnd) return 'unloading';
    return 'done';
  }

  function waitingCost(b, now, site) {
    const rule = (site || SITES.KS).rule;
    const zero = { waitMin: 0, freeMin: rule.free, fee: 0, onTime: true, rule };
    if (b.noShow || b.arr == null || b.arr > now) return zero;
    const onTime = b.arr <= b.start + TOL;
    const from = onTime ? Math.max(b.arr, b.start) : b.arr;
    const until = Math.min(now, b.aStart != null ? b.aStart : now);
    const waitMin = Math.max(0, Math.round(until - from));
    const excess = waitMin - rule.free;
    const fee = onTime && excess > 0 ? +(Math.ceil(excess / rule.unit) * rule.rate * rule.unit / 60).toFixed(2) : 0;
    return { waitMin, freeMin: rule.free, fee, onTime, rule };
  }

  /* ---------- labour ---------- */
  const ZONES = ['ambient', 'chilled', 'frozen'];
  function defaultShifts() {
    const base = { ambient: [11, 20], chilled: [5, 5], frozen: [4, 4] };
    const out = {};
    for (const z of ZONES) {
      out[z] = {};
      for (let h = 5; h < 22; h++) {
        let [f, hand] = base[z];
        if (h === 5 || h >= 20) { f = Math.ceil(f * 0.6); hand = Math.ceil(hand * 0.5); }
        if (h === 14) { f -= 2; hand -= 2; }        // shift handover dip
        if (h === 9 && z === 'ambient') hand -= 2;  // break cover gap
        out[z][h] = { forklift: Math.max(0, f), hand: Math.max(0, hand) };
      }
    }
    return out;
  }

  function labourPlan(day, shifts, now) {
    const acc = {};
    for (const z of ZONES) { acc[z] = {}; for (let h = 5; h < 22; h++) acc[z][h] = { forklift: 0, hand: 0 }; }
    for (const b of day.bookings) {
      if (b.cancelled || b.noShow) continue;
      const useActual = b.aStart != null && b.aStart <= now;
      const s = useActual ? b.aStart : b.start;
      const e = useActual ? b.aEnd : b.end;
      const zone = DOORS[b.door - 1].zone;
      const crew = crewNeed(b.cargo);
      for (let h = Math.max(5, Math.floor(s / 60)); h < 22 && h * 60 < e; h++) {
        const ov = Math.max(0, Math.min(e, h * 60 + 60) - Math.max(s, h * 60)) / 60;
        acc[zone][h].forklift += crew.forklift * ov;
        acc[zone][h].hand += crew.hand * ov;
      }
    }
    const rows = [];
    for (let h = 5; h < 22; h++) for (const z of ZONES) {
      const have = (shifts[z] && shifts[z][h]) || { forklift: 0, hand: 0 };
      const f = { need: +acc[z][h].forklift.toFixed(1), have: have.forklift };
      const hd = { need: +acc[z][h].hand.toFixed(1), have: have.hand };
      rows.push({
        hour: h, zone: z, forklift: f, hand: hd,
        need: +(f.need + hd.need).toFixed(1), have: f.have + hd.have,
        short: f.need > f.have + 0.05 || hd.need > hd.have + 0.05,
        gap: +Math.min(f.have - f.need, hd.have - hd.need).toFixed(1)
      });
    }
    return rows;
  }

  /* ---------- planning: suggestions, booking, re-slotting ---------- */
  /* Planned slots, plus the simulated real occupancy (late starts, overruns) so a gap is truly free. */
  function doorIntervals(day, doorId, skipId, actual) {
    const out = [];
    for (const b of day.bookings) {
      if (b.cancelled || b.door !== doorId || b.id === skipId) continue;
      out.push([b.start, b.end]);
      if (actual && b.aStart != null) out.push([b.aStart, b.aEnd + CHANGE]);
    }
    return out;
  }
  const free = (iv, s, e) => iv.every(([a, b]) => e <= a || s >= b);

  function suggestSlots(day, cargo, supplier, fromMin, shifts) {
    const pred = predictDuration(cargo, supplier);
    const len = ceil5(pred.minutes);
    const from = ceil5(Math.max(fromMin, OPEN));
    const lab = shifts ? labourPlan(day, shifts, fromMin) : null;
    const crew = crewNeed(cargo);
    const cands = [];
    for (const door of DOORS) {
      const fit = doorFit(door, cargo);
      if (!fit.ok) continue;
      const iv = doorIntervals(day, door.id);
      let found = 0;
      for (let t = from; t + len <= CLOSE && found < 6; t += 5) {
        if (!free(iv, t, t + len)) continue;
        found++;
        let score = fit.score - (t - from) / 6;
        const reasons = fit.reasons.slice();
        if (lab) {
          const h = Math.floor(t / 60);
          const row = lab.find((r) => r.hour === h && r.zone === door.zone);
          const tight = row && (row.forklift.need + crew.forklift > row.forklift.have + 0.05 || row.hand.need + crew.hand > row.hand.have + 0.05);
          if (tight) score -= 25;
          reasons.push({ k: tight ? 'labourTight' : 'labourOk', p: { hour: h } });
        }
        cands.push({ door: door.id, start: t, end: t + len, score: +score.toFixed(1), reasons, pred });
        t += 25;
      }
    }
    cands.sort((a, b) => b.score - a.score);
    const out = [];
    for (const c of cands) {
      if (out.some((o) => Math.abs(o.start - c.start) < 15)) continue;
      out.push(c);
      if (out.length === 5) break;
    }
    out.sort((a, b) => a.start - b.start);
    if (out.length) out.reduce((m, c) => (c.start < m.start ? c : m)).reasons.push({ k: 'earliest' });
    return out;
  }

  function book(day, slot, cargo, supplierId, carrierId) {
    const d = clone(day);
    const sup = supplierById(supplierId) || SUPPLIERS[0];
    const car = carrierById(carrierId) || CARRIERS[0];
    const R = rng(d.nextId);
    const pred = predictDuration(cargo, { factor: sup.factor, dataQuality: sup.dq });
    const b = {
      id: 'RB-' + d.nextId++, door: slot.door, start: slot.start, end: slot.end,
      cargo: clone(cargo), supplierId: sup.id, carrierId: car.id, country: car.country,
      driverLang: car.lang, plate: plate(car.country, R), pred: pred.minutes, noShow: false,
      arr: slot.start - 22, noise: 1, track: true, mine: true
    };
    d.bookings.push(b);
    simulate(d);
    return { day: d, booking: b };
  }

  function reslot(day, id, delayMin, now) {
    const site = SITES[day.site] || SITES.KS;
    const late = CLOSE + 600;
    const without = simulate(clone(day));
    const bw = without.bookings.find((b) => b.id === id);
    if (!bw || bw.noShow || bw.arr == null) return { day: without, without, moves: [], savedWaitMin: 0, fits: true };
    bw.arr += delayMin;
    simulate(without);
    /* Effects are measured on the doors the decision touches, so unrelated noise elsewhere in the zone does not count. */
    const inScope = (b, doors) => !b.cancelled && (doors.has(b.door) || b.id === id);
    const localWait = (d, doors) => d.bookings.reduce((s, b) => s + (inScope(b, doors) ? waitOf(b) : 0), 0);
    const localFee = (d, doors) => d.bookings.reduce((s, b) => s + (inScope(b, doors) ? waitingCost(b, late, site).fee : 0), 0);
    const report = (d, moves, extra) => {
      const doors = new Set([bw.door].concat(...moves.map((m) => [m.fromDoor, m.toDoor])));
      const wBase = localWait(day, doors), wWithout = localWait(without, doors), wWith = localWait(d, doors);
      return Object.assign({
        day: d, without, moves, newEta: bw.arr,
        extraWithout: Math.max(0, wWithout - wBase),
        extraWith: Math.max(0, wWith - wBase),
        waitWithout: wWithout, waitWith: wWith, doors: [...doors].sort((a, b) => a - b),
        savedWaitMin: Math.max(0, wWithout - wWith),
        feeWithout: localFee(without, doors), feeWith: localFee(d, doors),
        affectedWithout: without.bookings.filter((b) => {
          const o = day.bookings.find((x) => x.id === b.id);
          return b.id !== id && o && inScope(b, doors) && waitOf(b) - waitOf(o) > 5;
        }).length
      }, extra || {});
    };
    const ready = bw.arr + GATE;
    if (ready <= bw.start + TOL) return report(without, [], { fits: true });

    const d = clone(without);
    const b = d.bookings.find((x) => x.id === id);
    const len = b.end - b.start;
    const old = { door: b.door, start: b.start };
    const moves = [];
    b.cancelled = true;
    const after = d.bookings
      .filter((L) => !L.cancelled && !L.noShow && L.door === old.door && L.start > old.start && L.start > now &&
        L.start - old.start <= 120 && L.arr != null && L.arr + GATE <= old.start + TOL)
      .sort((x, y) => x.start - y.start);
    for (const L of after) {
      const lLen = L.end - L.start;
      const ps = ceil5(Math.max(old.start, now));
      if (ps < L.start && free(doorIntervals(d, old.door, L.id, true), ps, ps + lLen)) {
        moves.push({ id: L.id, fromDoor: L.door, fromStart: L.start, toDoor: old.door, toStart: ps, kind: 'pull' });
        L.start = ps; L.end = ps + lLen;
        break;
      }
    }
    let best = null;
    const from = ceil5(Math.max(ready, now));
    for (const door of DOORS) {
      if (!doorFit(door, b.cargo).ok) continue;
      const iv = doorIntervals(d, door.id, b.id, true);
      for (let t = from; t + len <= CLOSE; t += 5) {
        if (!free(iv, t, t + len)) continue;
        const score = t + (door.id === old.door ? -10 : 0) + door.dist / 20;
        if (!best || score < best.score) best = { door: door.id, start: t, score };
        break;
      }
    }
    if (!best) return report(without, [], { noSlot: true, nextDay: OPEN });
    b.cancelled = false;
    moves.push({ id: b.id, fromDoor: old.door, fromStart: old.start, toDoor: best.door, toStart: best.start, kind: 'move' });
    b.door = best.door; b.start = best.start; b.end = best.start + len;
    simulate(d);
    const r = report(d, moves);
    const doors = new Set([bw.door].concat(...moves.map((m) => [m.fromDoor, m.toDoor])));
    if (localWait(d, doors) > localWait(without, doors)) return report(without, [], { keep: true, tried: d, triedMoves: moves });
    return r;
  }

  /* Demo helper: the en-route truck whose delay RAMPA can absorb best. */
  function bestDelayScenario(day, now, delay) {
    let best = null;
    const pool = day.bookings.filter((b) => !b.cancelled && !b.noShow && b.arr != null && b.arr > now &&
      b.start >= now + 45 && b.start <= now + 200).slice(0, 24);
    for (const b of pool) {
      const r = reslot(day, b.id, delay, now);
      if (r.moves.length && (!best || r.savedWaitMin > best.result.savedWaitMin)) best = { id: b.id, delay, result: r };
    }
    return best;
  }

  /* ---------- KPIs and insights ---------- */
  function kpis(day, now) {
    const site = SITES[day.site] || SITES.KS;
    const live = day.bookings.filter((b) => !b.cancelled);
    const arrived = live.filter((b) => !b.noShow && b.arr != null && b.arr <= now);
    const started = arrived.filter((b) => b.aStart <= now);
    const done = arrived.filter((b) => b.aEnd <= now);
    const avg = (a, f) => (a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0);
    let busy = 0;
    for (const b of started) busy += Math.min(now, b.aEnd) - b.aStart;
    const span = Math.max(0, now - OPEN) * DOORS.length;
    return {
      trucks: live.length,
      done: done.length,
      yard: arrived.filter((b) => b.aStart > now).length,
      unloading: started.filter((b) => b.aEnd > now).length,
      avgWait: Math.round(avg(started, waitOf)),
      avgTurn: Math.round(avg(done, (b) => b.aEnd + 5 - b.arr)),
      onTime: arrived.length ? Math.round(100 * arrived.filter((b) => b.arr <= b.start + TOL).length / arrived.length) : 100,
      util: span ? Math.round(100 * busy / span) : 0,
      fees: Math.round(live.reduce((s, b) => s + waitingCost(b, now, site).fee, 0)),
      noShows: live.filter((b) => b.noShow && now >= b.start + 30).length,
      lateEnroute: live.filter((b) => statusAt(b, now) === 'late').length
    };
  }

  function supplierStats(day, now) {
    return SUPPLIERS.map((s) => {
      const list = day.bookings.filter((b) => !b.cancelled && b.supplierId === s.id);
      const done = list.filter((b) => b.aEnd != null && b.aEnd <= now);
      const sup = { factor: s.factor, dataQuality: s.dq };
      const avoid = done.reduce((m, b) => m + Math.max(0, b.pred - predictDuration(idealCargo(b.cargo), sup).minutes), 0);
      const actual = done.reduce((m, b) => m + (b.aEnd - b.aStart), 0);
      const predSum = done.reduce((m, b) => m + b.pred, 0);
      const err = done.reduce((m, b) => m + Math.abs(b.aEnd - b.aStart - b.pred), 0);
      return {
        id: s.id, name: s.name, trucks: list.length, done: done.length,
        asn: list.length ? Math.round(100 * list.filter((b) => b.cargo.asn).length / list.length) : 0,
        onTime: done.length ? Math.round(100 * done.filter((b) => b.arr <= b.start + TOL).length / done.length) : 0,
        avgUnload: done.length ? Math.round(actual / done.length) : 0,
        accuracy: predSum ? Math.max(0, Math.round(100 - 100 * err / predSum)) : 0,
        avoidable: Math.round(avoid), avoidablePer: done.length ? Math.round(avoid / done.length) : 0
      };
    }).sort((a, b) => b.avoidable - a.avoidable);
  }

  function carrierStats(day, now) {
    return CARRIERS.map((c) => {
      const list = day.bookings.filter((b) => !b.cancelled && b.carrierId === c.id && b.start <= now);
      const arrived = list.filter((b) => !b.noShow && b.arr != null && b.arr <= now);
      return {
        id: c.id, name: c.name, country: c.country, trucks: list.length,
        onTime: arrived.length ? Math.round(100 * arrived.filter((b) => b.arr <= b.start + TOL).length / arrived.length) : 0,
        noShows: list.filter((b) => b.noShow && now >= b.start + 30).length,
        avgLate: arrived.length ? Math.round(arrived.reduce((s, b) => s + Math.max(0, b.arr - b.start), 0) / arrived.length) : 0
      };
    }).sort((a, b) => b.onTime - a.onTime);
  }

  function causes(day, now) {
    const sum = {};
    let overrun = 0, cascade = 0;
    for (const b of day.bookings) {
      if (b.cancelled || b.aEnd == null || b.aEnd > now) continue;
      const s = supplierById(b.supplierId);
      for (const p of predictDuration(b.cargo, { factor: s.factor, dataQuality: s.dq }).parts) sum[p.key] = (sum[p.key] || 0) + p.minutes;
      overrun += Math.max(0, b.aEnd - b.aStart - b.pred);
      if (b.arr <= b.start + TOL) cascade += Math.max(0, b.aStart - Math.max(b.arr + GATE, b.start));
    }
    const keys = ['noAsn', 'mixed', 'cartons', 'epal', 'supplier', 'temp', 'adr'];
    return keys.map((k) => ({ key: k, minutes: Math.max(0, sum[k] || 0) }))
      .concat([{ key: 'overrun', minutes: overrun }, { key: 'blocked', minutes: cascade }])
      .filter((x) => x.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  }

  return {
    OPEN, CLOSE, GATE, TOL, K, SITES, DOORS, SUPPLIERS, CARRIERS, ZONES,
    ceil5, rng, clone, supplierById, carrierById,
    predictDuration, idealCargo, crewNeed, doorFit,
    generateDay, simulate, statusAt, waitOf, totalWait, waitingCost,
    defaultShifts, labourPlan, suggestSlots, book, reslot, bestDelayScenario,
    kpis, supplierStats, carrierStats, causes
  };
});
