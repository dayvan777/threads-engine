import { computeTotals } from "@/domain/totals";
import { vehicleFit } from "~/lib/vehicleFit";

const totals = (volumeM3: number) => {
  const n = Math.max(1, Math.ceil(volumeM3 / 20));
  return computeTotals(Array.from({ length: n }, (_, i) => ({
    id: `a${i}`, room: "r", name: "n", category: "other" as const, qty: 1, volumeM3: volumeM3 / n, weightKg: 1, fragile: false, needsDisassembly: false,
  })));
};

test("the sentence names the suggested vehicle", () => {
  expect(vehicleFit(totals(11.6))).toEqual({ sentence: "van", count: 1 });
  expect(vehicleFit(totals(1.2))).toEqual({ sentence: "car", count: 1 });
  expect(vehicleFit(totals(18))).toEqual({ sentence: "truck", count: 1 });
});

test("beyond one truck it counts trucks", () => {
  expect(vehicleFit(totals(60))).toEqual({ sentence: "trucks", count: 2 });
});
