import { computeTotals } from "@/domain/totals";
import { DEFAULT_COEFFICIENTS } from "@/domain/totals";
import { vehicleLadder } from "~/lib/ladder";

const totals = (volumeM3: number) => {
  const t = computeTotals([{ id: "a", room: "r", name: "n", category: "other", qty: 1, volumeM3: Math.min(volumeM3, 20), weightKg: 1, fragile: false, needsDisassembly: false }]);
  return volumeM3 <= 20 ? t : computeTotals(Array.from({ length: Math.ceil(volumeM3 / 20) }, (_, i) => ({
    id: `a${i}`, room: "r", name: "n", category: "other" as const, qty: 1, volumeM3: volumeM3 / Math.ceil(volumeM3 / 20), weightKg: 1, fragile: false, needsDisassembly: false,
  })));
};

test("three stops on one scale up to the truck, read from the coefficients", () => {
  const l = vehicleLadder(totals(11.6));
  const c = DEFAULT_COEFFICIENTS;
  expect(l.max).toBe(c.truckCapacityM3);
  expect(l.stops).toEqual([
    { vehicle: "car", capM3: c.carMaxM3, at: c.carMaxM3 / c.truckCapacityM3 },
    { vehicle: "van_3_5t", capM3: c.vanMaxM3, at: c.vanMaxM3 / c.truckCapacityM3 },
    { vehicle: "truck_7_5t", capM3: c.truckCapacityM3, at: 1 },
  ]);
});

test("the marker sits at the volume and the sentence names the chosen vehicle", () => {
  const van = vehicleLadder(totals(11.6));
  expect(van.marker).toBeCloseTo(11.6 / 38, 10);
  expect(van).toMatchObject({ chosen: "van_3_5t", count: 1, sentence: "van" });
  expect(vehicleLadder(totals(1.2))).toMatchObject({ chosen: "car", sentence: "car" });
  expect(vehicleLadder(totals(18))).toMatchObject({ chosen: "truck_7_5t", count: 1, sentence: "truck" });
});

test("beyond one truck the marker stops at the end and the sentence counts trucks", () => {
  const l = vehicleLadder(totals(60));
  expect(l).toMatchObject({ chosen: "truck_7_5t", count: 2, sentence: "trucks", marker: 1 });
});
