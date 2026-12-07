import { describe, expect, test } from "vitest";
import { CATALOGUE } from "@/domain/catalogue";
import { boxEstimate, moveEstimate, totalsForVolume, volumeRange } from "@/domain/estimate";
import { computeTotals } from "@/domain/totals";

const flat = { floor: 0, elevator: true };

describe("volumeRange", () => {
  test("from living space: 0.25–0.35 m³ per m²", () => {
    expect(volumeRange({ areaM2: 60 })).toEqual({ lowM3: 15, highM3: 21 });
  });
  test("from rooms: base 3–5 m³ plus 6–9 m³ per room", () => {
    expect(volumeRange({ rooms: 2 })).toEqual({ lowM3: 15, highM3: 23 });
    expect(volumeRange({ rooms: 1 })).toEqual({ lowM3: 9, highM3: 14 });
  });
  test("both bases roughly agree for a typical flat (2 rooms ≈ 60 m²)", () => {
    const a = volumeRange({ areaM2: 60 });
    const r = volumeRange({ rooms: 2 });
    expect(Math.abs(a.lowM3 - r.lowM3)).toBeLessThanOrEqual(2);
    expect(Math.abs(a.highM3 - r.highM3)).toBeLessThanOrEqual(3);
  });
  test("inputs are clamped to sane limits", () => {
    expect(volumeRange({ areaM2: 2 })).toEqual(volumeRange({ areaM2: 10 }));
    expect(volumeRange({ rooms: 99 })).toEqual(volumeRange({ rooms: 10 }));
    expect(volumeRange({ rooms: Number.NaN })).toEqual(volumeRange({ rooms: 1 }));
  });
});

describe("totalsForVolume", () => {
  test("without stairs or driving it matches computeTotals for the same volume", () => {
    const t = totalsForVolume(20, 0, 0);
    const c = computeTotals([{ id: "x", room: "", name: "", category: "other", qty: 1, volumeM3: 20, weightKg: 0, fragile: false, needsDisassembly: false }]);
    expect(t.vehicle).toBe(c.vehicle);
    expect(t.helpers).toBe(c.helpers);
    expect(t.crewHours).toBe(c.crewHours);
  });
  test("stairs and driving add crew hours", () => {
    const base = totalsForVolume(20, 0, 0);
    expect(totalsForVolume(20, 3, 0).crewHours).toBeGreaterThan(base.crewHours);
    expect(totalsForVolume(20, 0, 2).crewHours).toBe(base.crewHours + 2);
  });
});

describe("moveEstimate", () => {
  test("a lift means no stair floors", () => {
    const e = moveEstimate({ basis: { rooms: 2 }, from: { floor: 4, elevator: true }, to: { floor: 2, elevator: false }, km: 0 });
    expect(e.stairFloors).toBe(2);
  });
  test("driving time is km / 50 km/h, rounded up to half hours", () => {
    expect(moveEstimate({ basis: { rooms: 2 }, from: flat, to: flat, km: 60 }).driveHours).toBe(1.5);
    expect(moveEstimate({ basis: { rooms: 2 }, from: flat, to: flat, km: 0 }).driveHours).toBe(0);
  });
  test("price range runs from the low end's low rate to the high end's high rate", () => {
    const e = moveEstimate({ basis: { areaM2: 60 }, from: { floor: 3, elevator: false }, to: flat, km: 15 });
    expect(e.price!.lowEur).toBeGreaterThan(0);
    expect(e.price!.highEur).toBeGreaterThan(e.price!.lowEur);
    expect(e.price!.excludesTravel).toBe(true);
    expect(e.low.helpers).toBeLessThanOrEqual(e.high.helpers);
  });
  test("more stairs and more km never make it cheaper", () => {
    const a = moveEstimate({ basis: { rooms: 3 }, from: flat, to: flat, km: 10 });
    const b = moveEstimate({ basis: { rooms: 3 }, from: { floor: 4, elevator: false }, to: flat, km: 200 });
    expect(b.price!.lowEur).toBeGreaterThanOrEqual(a.price!.lowEur);
    expect(b.price!.highEur).toBeGreaterThanOrEqual(a.price!.highEur);
  });
  test("up to 100 km is a local move with a price range", () => {
    const e = moveEstimate({ basis: { rooms: 2 }, from: flat, to: flat, km: 100 });
    expect(e.distance).toBe("local");
    expect(e.price).not.toBeNull();
  });
  test("above 100 km it is a long move: the range stays, flagged as a rough guide", () => {
    for (const km of [101, 300]) {
      const e = moveEstimate({ basis: { rooms: 2 }, from: flat, to: flat, km });
      expect(e.distance, String(km)).toBe("long");
      expect(e.price, String(km)).not.toBeNull();
    }
  });
  test("above 300 km there is no price range, but volume, crew and vehicle remain", () => {
    const e = moveEstimate({ basis: { rooms: 2 }, from: flat, to: flat, km: 301 });
    expect(e.distance).toBe("far");
    expect(e.price).toBeNull();
    expect(e.lowM3).toBeGreaterThan(0);
    expect(e.high.helpers).toBeGreaterThan(0);
    expect(e.high.vehicle).toBeDefined();
  });
});

describe("boxEstimate", () => {
  test("8 per room plus 12 per person", () => {
    expect(boxEstimate(2, 2)).toEqual({ boxes: 40, fromRooms: 16, fromPersons: 24 });
    expect(boxEstimate(1, 1).boxes).toBe(20);
  });
  test("clamped to 1–10 rooms and persons", () => {
    expect(boxEstimate(0, 0).boxes).toBe(20);
    expect(boxEstimate(50, 50).boxes).toBe(200);
  });
});

test("the shared catalogue has the boxes the calculators use", () => {
  expect(CATALOGUE.find((e) => e.id === "box")?.volumeM3).toBe(0.06);
});
