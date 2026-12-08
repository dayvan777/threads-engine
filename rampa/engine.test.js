const test = require('node:test');
const assert = require('node:assert');
const E = require('./engine.js');

const sup = { factor: 1, dataQuality: 0.9 };
const base = { pallets: 0, mixedPallets: 0, cartons: 0, asn: true, temp: 'ambient', adr: false, side: false, epal: 0 };
const C = (o) => Object.assign({}, base, o);

function noOverlaps(day) {
  const byDoor = {};
  for (const b of day.bookings) {
    if (b.cancelled) continue;
    (byDoor[b.door] = byDoor[b.door] || []).push(b);
  }
  for (const d in byDoor) {
    const l = byDoor[d].sort((a, b) => a.start - b.start);
    for (let i = 1; i < l.length; i++) if (l[i].start < l[i - 1].end) return `door ${d}: ${l[i - 1].id} ${l[i].id}`;
  }
  return null;
}

test('26 single-SKU pallets with ASN unload in 11-20 min', () => {
  const r = E.predictDuration(C({ pallets: 26 }), sup);
  assert.ok(r.minutes >= 11 && r.minutes <= 20, String(r.minutes));
});

test('missing ASN makes it slower', () => {
  const a = E.predictDuration(C({ pallets: 26 }), sup).minutes;
  const b = E.predictDuration(C({ pallets: 26, asn: false }), sup).minutes;
  assert.ok(b > a);
});

test('empty cargo still has dock on/off minimum and is finite', () => {
  const r = E.predictDuration(C({}), sup);
  assert.ok(Number.isFinite(r.minutes) && r.minutes >= 8);
  assert.ok(Number.isFinite(r.low) && Number.isFinite(r.high));
});

test('1200 floor-loaded cartons take at least an hour', () => {
  assert.ok(E.predictDuration(C({ cartons: 1200 }), sup).minutes >= 60);
});

test('band surrounds estimate and parts sum to minutes', () => {
  const r = E.predictDuration(C({ pallets: 20, mixedPallets: 8, cartons: 300, asn: false, temp: 'frozen', adr: false, epal: 20 }), { factor: 1.2, dataQuality: 0.4 });
  assert.ok(r.low < r.minutes && r.minutes < r.high);
  const sum = r.parts.reduce((s, p) => s + p.minutes, 0);
  assert.ok(Math.abs(sum - r.minutes) <= 1, `${sum} vs ${r.minutes}`);
});

test('door fit enforces temperature, ADR and side loading', () => {
  const amb = E.DOORS.find(d => d.zone === 'ambient' && !d.adr);
  const frz = E.DOORS.find(d => d.zone === 'frozen');
  assert.strictEqual(E.doorFit(amb, C({ temp: 'frozen' })).ok, false);
  assert.strictEqual(E.doorFit(frz, C({ temp: 'frozen' })).ok, true);
  const adrDoors = E.DOORS.filter(d => E.doorFit(d, C({ adr: true })).ok).map(d => d.id);
  assert.deepStrictEqual(adrDoors, [35, 36]);
  const sideDoors = E.DOORS.filter(d => E.doorFit(d, C({ side: true })).ok).map(d => d.id);
  assert.deepStrictEqual(sideDoors, [5, 6]);
});

test('generated day is deterministic, sized and overlap-free', () => {
  const a = E.generateDay(7, 'KS');
  const b = E.generateDay(7, 'KS');
  assert.deepStrictEqual(a.bookings.map(x => [x.id, x.door, x.start]), b.bookings.map(x => [x.id, x.door, x.start]));
  assert.ok(a.bookings.length >= 420 && a.bookings.length <= 480, String(a.bookings.length));
  assert.strictEqual(noOverlaps(a), null);
  for (const x of a.bookings) {
    assert.ok(x.start >= 300 && x.end <= 1320);
    assert.ok(E.doorFit(E.DOORS[x.door - 1], x.cargo).ok, x.id);
  }
});

test('simulation never runs two trucks on one door at once', () => {
  const d = E.generateDay(3, 'KS');
  const byDoor = {};
  d.bookings.filter(b => b.aStart != null).forEach(b => (byDoor[b.door] = byDoor[b.door] || []).push(b));
  for (const k in byDoor) {
    const l = byDoor[k].sort((a, b) => a.aStart - b.aStart);
    for (let i = 1; i < l.length; i++) assert.ok(l[i].aStart >= l[i - 1].aEnd, `door ${k}`);
  }
});

test('slot suggestions respect fit and never overlap', () => {
  const day = E.generateDay(11, 'KS');
  const cargo = C({ pallets: 24, temp: 'frozen' });
  const s = E.suggestSlots(day, cargo, sup, 600);
  assert.ok(s.length > 0 && s.length <= 5);
  for (const x of s) {
    assert.ok(E.doorFit(E.DOORS[x.door - 1], cargo).ok);
    assert.ok(x.start >= 600);
    const clash = day.bookings.some(b => !b.cancelled && b.door === x.door && x.start < b.end && b.start < x.end);
    assert.ok(!clash, `clash on door ${x.door}`);
  }
});

test('booking a suggestion keeps the plan overlap-free', () => {
  const day = E.generateDay(11, 'KS');
  const cargo = C({ pallets: 12, mixedPallets: 6, asn: false });
  const s = E.suggestSlots(day, cargo, sup, 640)[0];
  const r = E.book(day, s, cargo, 'S02', 'C03');
  assert.strictEqual(noOverlaps(r.day), null);
  assert.ok(r.booking.id);
});

test('reslot after a delay keeps the plan overlap-free and finds moves where they help', () => {
  const day = E.generateDay(5, 'KS');
  const now = 640;
  const targets = day.bookings.filter(b => b.start > now + 60 && b.start < now + 240 && !b.noShow).slice(0, 12);
  let moved = 0;
  for (const t of targets) {
    const r = E.reslot(day, t.id, 75, now);
    assert.strictEqual(noOverlaps(r.day), null, t.id);
    assert.ok(Number.isFinite(r.savedWaitMin) && r.savedWaitMin >= 0);
    if (r.moves.length) { moved++; assert.ok(r.moves.every(m => m.toStart >= now)); }
  }
  assert.ok(moved >= 1);
});

test('best delay scenario is found and saves waiting time', () => {
  const day = E.generateDay(5, 'KS');
  const s = E.bestDelayScenario(day, 640, 60);
  assert.ok(s && s.result.moves.length >= 1 && s.result.savedWaitMin > 0);
});

test('delay past closing returns noSlot instead of crashing', () => {
  const day = E.generateDay(5, 'KS');
  const late = day.bookings.filter(b => !b.noShow).sort((a, b) => b.start - a.start)[0];
  const r = E.reslot(day, late.id, 400, 900);
  assert.strictEqual(r.noSlot, true);
  assert.strictEqual(noOverlaps(r.day), null);
});

test('waiting cost is zero inside free time and charged beyond it', () => {
  const site = E.SITES.VR; // IT: 90 free, then 100 per hour or part hour
  const b = { start: 600, arr: 590, aStart: 680, noShow: false };
  assert.strictEqual(E.waitingCost(b, 700, site).fee, 0);
  const b2 = { start: 600, arr: 590, aStart: 740, noShow: false };
  const w = E.waitingCost(b2, 800, site);
  assert.strictEqual(w.waitMin, 140);
  assert.strictEqual(w.fee, 100);
  const late = { start: 600, arr: 650, aStart: 900, noShow: false };
  assert.strictEqual(E.waitingCost(late, 950, site).fee, 0, 'late truck has no claim');
});

test('labour plan flags hours where need exceeds staff', () => {
  const day = E.generateDay(5, 'KS');
  const thin = E.defaultShifts();
  for (const z in thin) for (let h = 5; h < 22; h++) thin[z][h] = { forklift: 1, hand: 0 };
  const rows = E.labourPlan(day, thin, 640);
  assert.ok(rows.some(r => r.short));
  assert.ok(rows.every(r => Number.isFinite(r.need) && Number.isFinite(r.have)));
});

test('kpis are finite at any time of day', () => {
  const day = E.generateDay(5, 'KS');
  for (const now of [300, 640, 1000, 1320]) {
    const k = E.kpis(day, now);
    for (const v of Object.values(k)) assert.ok(Number.isFinite(v), JSON.stringify(k));
  }
});
