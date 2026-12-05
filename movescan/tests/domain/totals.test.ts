import { describe, expect, it } from "vitest";
import { computeTotals, loadPercent, priceGuideDE, vehicleCapacityM3 } from "@/domain/totals";
import { InventorySchema } from "@/domain/inventory";
import { FIXTURE, item } from "../fixtures";

describe("computeTotals", () => {
  it("computes the fixture", () => {
    expect(computeTotals(FIXTURE)).toEqual({
      itemCount: 22, volumeM3: 4.5, weightKg: 370, boxes: 20,
      vehicle: "van_3_5t", vehicleCount: 1, helpers: 2, crewHours: 2,
    });
  });
  it("prices the fixture", () => {
    expect(priceGuideDE(computeTotals(FIXTURE))).toEqual({ lowEur: 200, highEur: 340, excludesTravel: true });
  });
  it("handles an empty list", () => {
    expect(computeTotals([])).toEqual({
      itemCount: 0, volumeM3: 0, weightKg: 0, boxes: 0,
      vehicle: "car", vehicleCount: 1, helpers: 1, crewHours: 1,
    });
  });
  it("uses several trucks for big moves", () => {
    const t = computeTotals([item({ name: "Mix", category: "other", qty: 10, volumeM3: 5, weightKg: 20 })]);
    expect(t.volumeM3).toBe(50);
    expect(t.vehicle).toBe("truck_7_5t");
    expect(t.vehicleCount).toBe(2);
    expect(t.helpers).toBe(4);
  });
  it("stays finite at the schema maximum", () => {
    const many = Array.from({ length: 300 }, (_, i) =>
      item({ name: `x${i}`, category: "other", qty: 500, volumeM3: 20, weightKg: 500 }));
    for (const v of Object.values(computeTotals(many))) {
      if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe("InventorySchema bounds", () => {
  const base = FIXTURE[0]!;
  it.each([
    ["qty 10000", { ...base, qty: 10000 }],
    ["qty 0", { ...base, qty: 0 }],
    ["negative volume", { ...base, volumeM3: -1 }],
  ])("rejects %s", (_, bad) => {
    expect(InventorySchema.safeParse([bad]).success).toBe(false);
  });
  it("rejects 301 items", () => {
    expect(InventorySchema.safeParse(Array.from({ length: 301 }, () => base)).success).toBe(false);
  });
  it("accepts the fixture", () => {
    expect(InventorySchema.safeParse(FIXTURE).success).toBe(true);
  });
});

describe("vehicleCapacityM3", () => {
  const base = computeTotals([]);
  it("is the load space of the suggested vehicle(s)", () => {
    expect(vehicleCapacityM3({ ...base, vehicle: "car" })).toBe(1.5);
    expect(vehicleCapacityM3({ ...base, vehicle: "van_3_5t" })).toBe(16);
    expect(vehicleCapacityM3({ ...base, vehicle: "truck_7_5t", vehicleCount: 2 })).toBe(76);
  });
  it("is what loadPercent divides by", () => {
    const t = { ...base, vehicle: "van_3_5t" as const, volumeM3: 11.6 };
    expect(loadPercent(t)).toBe(Math.round((11.6 / vehicleCapacityM3(t)) * 100));
  });
});
