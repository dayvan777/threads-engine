import { describe, expect, it } from "vitest";
import { computeQuote, MoveDetailsSchema, TariffSchema } from "@/domain/quote";
import type { MoveDetails, Tariff } from "@/domain/quote";
import type { Totals } from "@/domain/inventory";
import { item } from "../fixtures";

const totals = (o: Partial<Totals> = {}): Totals => ({
  itemCount: 10, volumeM3: 10, weightKg: 500, boxes: 0,
  vehicle: "van_3_5t", vehicleCount: 1, helpers: 2, crewHours: 3, ...o,
});
const addr = { floor: 0, elevator: false, parkingPermit: false };
const details = (o: Partial<MoveDetails> = {}): MoveDetails => ({
  from: addr, to: addr, depotToFromKm: 0, fromToKm: 10, toToDepotKm: 0, wantsBoxes: false, ...o,
});
const tariff = (o: Record<string, unknown> = {}): Tariff => TariffSchema.parse({ pricePerM3Eur: 50, ...o });
const items = [item({ name: "Schrank", category: "storage", qty: 1, volumeM3: 1, weightKg: 50 })];
const keys = (q: ReturnType<typeof computeQuote>) => q.lines.map((l) => l.key);
const run = (d: Partial<MoveDetails>, t: Record<string, unknown>, tot: Partial<Totals> = {}, its = items) =>
  computeQuote({ items: its, totals: totals(tot), details: details(d), tariff: tariff(t) });

describe("TariffSchema / MoveDetailsSchema", () => {
  it("applies defaults", () => {
    expect(TariffSchema.parse({ pricePerM3Eur: 40 })).toEqual({
      pricePerM3Eur: 40, includedKm: 0, pricePerKmEur: 0, floorSurchargePerM3Eur: 0,
      disassemblyPerItemEur: 0, parkingPermitEur: 0, boxPriceEur: 0, minimumPriceEur: 0,
      includes: { montage: false, boxes: 0, parking: false },
    });
    expect(MoveDetailsSchema.parse({ from: addr, to: addr, depotToFromKm: 1, fromToKm: 2, toToDepotKm: 3 }).wantsBoxes).toBe(false);
  });
  it("rejects negatives, zero base price, non-finite and bad floors", () => {
    expect(TariffSchema.safeParse({ pricePerM3Eur: 0 }).success).toBe(false);
    expect(TariffSchema.safeParse({ pricePerM3Eur: -1 }).success).toBe(false);
    expect(TariffSchema.safeParse({ pricePerM3Eur: 10, pricePerKmEur: -1 }).success).toBe(false);
    expect(TariffSchema.safeParse({ pricePerM3Eur: 10, includedKm: -1 }).success).toBe(false);
    expect(TariffSchema.safeParse({ pricePerM3Eur: Infinity }).success).toBe(false);
    const km = { depotToFromKm: 1, fromToKm: 1, toToDepotKm: 1 };
    expect(MoveDetailsSchema.safeParse({ from: addr, to: addr, ...km, fromToKm: -1 }).success).toBe(false);
    expect(MoveDetailsSchema.safeParse({ from: addr, to: addr, ...km, toToDepotKm: -1 }).success).toBe(false);
    expect(MoveDetailsSchema.safeParse({ from: { ...addr, floor: 31 }, to: addr, ...km }).success).toBe(false);
    expect(TariffSchema.safeParse({ pricePerM3Eur: 10, includes: { boxes: -1 } }).success).toBe(false);
    expect(TariffSchema.safeParse({ pricePerM3Eur: 10, includes: { boxes: 1.5 } }).success).toBe(false);
  });
});

describe("computeQuote", () => {
  it("prices base volume only", () => {
    const q = run({}, {});
    expect(q.lines).toEqual([{ key: "volume", qty: 10, unitEur: 50, totalEur: 500 }]);
    expect(q).toMatchObject({ subtotalEur: 500, minimumApplied: false, totalEur: 500 });
  });
  it("distance: sum of three legs minus included km, rounded up", () => {
    expect(keys(run({ fromToKm: 30 }, { pricePerKmEur: 2, includedKm: 30 }))).toEqual(["volume"]);
    const q = run({ depotToFromKm: 5, fromToKm: 30.2, toToDepotKm: 5 }, { pricePerKmEur: 2, includedKm: 30 });
    expect(q.lines[1]).toEqual({ key: "distance", qty: 11, unitEur: 2, totalEur: 22 });
    expect(keys(run({ fromToKm: 100 }, { pricePerKmEur: 0 }))).toEqual(["volume"]);
    expect(run({ fromToKm: 10 }, { pricePerKmEur: 1 }).lines[1]).toMatchObject({ qty: 10 }); // includedKm default 0
  });
  it("floors: per m3, only without elevator, per address", () => {
    const t = { floorSurchargePerM3Eur: 2 };
    const q = run({ from: { ...addr, floor: 3 }, to: { ...addr, floor: 2 } }, t); // 10 m3
    expect(q.lines[1]).toEqual({ key: "floors", qty: 5, unitEur: 20, totalEur: 100 });
    const e = run({ from: { ...addr, floor: 3, elevator: true }, to: { ...addr, floor: 2 } }, t);
    expect(e.lines[1]).toMatchObject({ key: "floors", qty: 2, totalEur: 40 });
    const none = run({ from: { ...addr, floor: 3, elevator: true }, to: { ...addr, floor: 2, elevator: true } }, t);
    expect(keys(none)).toEqual(["volume"]);
    expect(run({ from: { ...addr, floor: 1 } }, { floorSurchargePerM3Eur: 0.333 }, { volumeM3: 3 }).lines[1])
      .toEqual({ key: "floors", qty: 1, unitEur: 1, totalEur: 1 });
  });
  it("disassembly: sums qty of flagged items", () => {
    const its = [
      item({ name: "Bett", category: "bed", qty: 2, volumeM3: 1, weightKg: 40, needsDisassembly: true }),
      item({ name: "Schrank", category: "storage", qty: 3, volumeM3: 1, weightKg: 40, needsDisassembly: true }),
      item({ name: "Stuhl", category: "seating", qty: 4, volumeM3: 1, weightKg: 5, needsDisassembly: false }),
    ];
    const q = run({}, { disassemblyPerItemEur: 15 }, {}, its);
    expect(q.lines[1]).toEqual({ key: "disassembly", qty: 5, unitEur: 15, totalEur: 75 });
    expect(keys(run({}, { disassemblyPerItemEur: 15 }))).toEqual(["volume"]);
    expect(keys(run({}, {}, {}, its))).toEqual(["volume"]);
  });
  it("parking: per requesting address", () => {
    const one = run({ to: { ...addr, parkingPermit: true } }, { parkingPermitEur: 80 });
    expect(one.lines[1]).toEqual({ key: "parking", qty: 1, unitEur: 80, totalEur: 80 });
    const two = run({ from: { ...addr, parkingPermit: true }, to: { ...addr, parkingPermit: true } }, { parkingPermitEur: 80 });
    expect(two.lines[1]).toMatchObject({ qty: 2, totalEur: 160 });
    expect(keys(run({}, { parkingPermitEur: 80 }))).toEqual(["volume"]);
  });
  it("boxes: only when wanted and present", () => {
    const q = run({ wantsBoxes: true }, { boxPriceEur: 3 }, { boxes: 20 });
    expect(q.lines[1]).toEqual({ key: "boxes", qty: 20, unitEur: 3, totalEur: 60 });
    expect(keys(run({ wantsBoxes: false }, { boxPriceEur: 3 }, { boxes: 20 }))).toEqual(["volume"]);
    expect(keys(run({ wantsBoxes: true }, { boxPriceEur: 3 }, { boxes: 0 }))).toEqual(["volume"]);
  });
  it("includes.montage: no disassembly line, listed as included", () => {
    const its = [item({ name: "Bett", category: "bed", qty: 2, volumeM3: 1, weightKg: 40, needsDisassembly: true })];
    const q = run({}, { disassemblyPerItemEur: 15, includes: { montage: true } }, {}, its);
    expect(keys(q)).toEqual(["volume"]);
    expect(q.included).toEqual(["montage"]);
    expect(q.extras).toEqual([]);
  });
  it("includes.boxes: included count free, only the rest charged", () => {
    const t = { boxPriceEur: 3, includes: { boxes: 15 } };
    const q = run({ wantsBoxes: true }, t, { boxes: 20 });
    expect(q.lines[1]).toEqual({ key: "boxes", qty: 5, unitEur: 3, totalEur: 15 });
    expect(q.included).toEqual(["boxes"]);
    expect(keys(run({ wantsBoxes: true }, t, { boxes: 15 }))).toEqual(["volume"]);
    expect(keys(run({ wantsBoxes: true }, t, { boxes: 10 }))).toEqual(["volume"]);
    expect(keys(run({ wantsBoxes: false }, t, { boxes: 20 }))).toEqual(["volume"]);
  });
  it("includes.parking: no parking line even when requested, listed as included", () => {
    const q = run({ from: { ...addr, parkingPermit: true } }, { parkingPermitEur: 80, includes: { parking: true } });
    expect(keys(q)).toEqual(["volume"]);
    expect(q.included).toEqual(["parking"]);
  });
  it("extras: optional add-ons not included and not requested, with price", () => {
    const its = [item({ name: "Bett", category: "bed", qty: 2, volumeM3: 1, weightKg: 40, needsDisassembly: true })];
    const t = { disassemblyPerItemEur: 15, parkingPermitEur: 105, boxPriceEur: 3 };
    const q = run({ wantsBoxes: false }, t, { boxes: 20 }, its);
    expect(q.included).toEqual([]);
    expect(q.extras).toEqual([
      { key: "montage", totalEur: 30 }, { key: "boxes", totalEur: 60 }, { key: "parking", totalEur: 210 },
    ]);
    const some = run({ wantsBoxes: true, from: { ...addr, parkingPermit: true }, to: { ...addr, parkingPermit: true } }, t, { boxes: 20 }, its);
    expect(some.extras.map((e) => e.key)).toEqual(["montage"]);
    // free extras (price 0) are not offered
    expect(run({}, {}, { boxes: 20 }, its).extras).toEqual([]);
  });
  it("matches the board example: 1.890 EUR", () => {
    const four = [item({ name: "Schrank", category: "storage", qty: 4, volumeM3: 1, weightKg: 50, needsDisassembly: true })];
    const q = run(
      { from: { floor: 3, elevator: false, parkingPermit: true }, to: { floor: 0, elevator: false, parkingPermit: true },
        depotToFromKm: 0, fromToKm: 45, toToDepotKm: 0 },
      { pricePerM3Eur: 48, pricePerKmEur: 2.4, floorSurchargePerM3Eur: 2.5, disassemblyPerItemEur: 60,
        parkingPermitEur: 105, minimumPriceEur: 390 },
      { volumeM3: 24 }, four,
    );
    expect(q.lines.map((l) => [l.key, l.totalEur])).toEqual([
      ["volume", 1152], ["distance", 108], ["floors", 180], ["disassembly", 240], ["parking", 210],
    ]);
    expect(q).toMatchObject({ subtotalEur: 1890, totalEur: 1890, minimumApplied: false });
  });
  it("rounds line totals to cents and sums them", () => {
    const q = run({}, { pricePerM3Eur: 33.333 }, { volumeM3: 1.5 });
    expect(q.lines[0]?.totalEur).toBe(50);
    expect(q.subtotalEur).toBe(50);
  });
  it("rounds the total up to the next full 5 EUR", () => {
    expect(run({}, { pricePerM3Eur: 71.201 }).totalEur).toBe(715); // 712.01
    expect(run({}, { pricePerM3Eur: 71.5 }).totalEur).toBe(715);
    expect(run({}, { pricePerM3Eur: 71.2 }).subtotalEur).toBe(712);
  });
  it("applies the minimum", () => {
    const q = run({}, { pricePerM3Eur: 10, minimumPriceEur: 250 });
    expect(q).toMatchObject({ subtotalEur: 100, minimumApplied: true, totalEur: 250 });
    const r = run({}, { minimumPriceEur: 250 });
    expect(r.minimumApplied).toBe(false);
    expect(run({}, { pricePerM3Eur: 10, minimumPriceEur: 251 }).totalEur).toBe(255);
  });
  it("is deterministic", () => {
    expect(run({ fromToKm: 99 }, { pricePerKmEur: 1.1 })).toEqual(run({ fromToKm: 99 }, { pricePerKmEur: 1.1 }));
  });
});
