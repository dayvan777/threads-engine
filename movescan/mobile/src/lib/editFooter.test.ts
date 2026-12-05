import type { Item } from "@/domain/inventory";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, loadPercent } from "@/domain/totals";
import { editFooter } from "~/lib/editFooter";

const base = sampleInventory("de");
const withQty = (name: string, qty: number): Item[] => base.map((it) => (it.name === name ? { ...it, qty } : it));

test("no change: the same vehicle, no delta", () => {
  const t = computeTotals(base);
  expect(editFooter(t, t)).toEqual({ volumeM3: 11.6, deltaM3: 0, loadPct: loadPercent(t), vehicle: "van_3_5t", vehicleCount: 1, change: "same" });
});

test("a few more boxes: the delta and the new load, still a van", () => {
  const after = computeTotals(withQty("Umzugskarton (Bücher)", 10));
  const f = editFooter(computeTotals(base), after);
  expect(f.deltaM3).toBe(0.3);
  expect(f.loadPct).toBe(loadPercent(after));
  expect(f.loadPct).toBe(74);
  expect(f.change).toBe("same");
});

test("crossing the van's capacity switches to a truck", () => {
  const f = editFooter(computeTotals(base), computeTotals(withQty("Kleiderschrank 3-türig", 4)));
  expect(f.volumeM3).toBe(18.2);
  expect(f.deltaM3).toBe(6.6);
  expect(f).toMatchObject({ vehicle: "truck_7_5t", vehicleCount: 1, change: "up" });
});

test("removing enough goes down a vehicle; a second truck also counts as up", () => {
  const small = computeTotals([base[0]!]);
  expect(editFooter(computeTotals(base), small)).toMatchObject({ vehicle: "van_3_5t", change: "same" });
  const car = computeTotals([base[3]!]);
  expect(editFooter(computeTotals(base), car)).toMatchObject({ vehicle: "car", change: "down", deltaM3: -11.3 });
  const one = computeTotals(withQty("Kleiderschrank 3-türig", 10));
  const two = computeTotals(withQty("Kleiderschrank 3-türig", 20));
  expect(editFooter(one, two)).toMatchObject({ vehicleCount: 2, change: "up" });
});
