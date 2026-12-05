import type { Item } from "@/domain/inventory";
import { sampleInventory } from "@/content/sampleInventory";
import { biggestItems, flagsSummary, rankedRooms, roomItems } from "~/lib/resultFacts";

const it_ = (p: Partial<Item>): Item => ({
  id: p.name ?? "x", room: "r", name: "x", category: "other", qty: 1, volumeM3: 1, weightKg: 10, fragile: false, needsDisassembly: false, ...p,
});

test("biggestItems: the three largest pieces by size per piece, weight breaking ties", () => {
  expect(biggestItems(sampleInventory("de")).map((i) => i.name)).toEqual(["Kleiderschrank 3-türig", "Sofa 3-Sitzer", "Doppelbett 160 cm"]);
  const tie = [it_({ name: "light", volumeM3: 1, weightKg: 5 }), it_({ name: "heavy", volumeM3: 1, weightKg: 50 })];
  expect(biggestItems(tie, 1).map((i) => i.name)).toEqual(["heavy"]);
  // Ten boxes are a lot of volume, but no single big piece.
  expect(biggestItems([it_({ name: "box", qty: 10, volumeM3: 0.06 }), it_({ name: "sofa", volumeM3: 0.5 })], 1)[0]!.name).toBe("sofa");
  expect(biggestItems([])).toEqual([]);
});

test("flagsSummary counts pieces, not rows", () => {
  expect(flagsSummary(sampleInventory("de"))).toEqual({ fragile: 8, disassembly: 4 });
  expect(flagsSummary([it_({ qty: 3, fragile: true, needsDisassembly: true })])).toEqual({ fragile: 3, disassembly: 3 });
  expect(flagsSummary([])).toEqual({ fragile: 0, disassembly: 0 });
});

test("rankedRooms: largest first, bars on a shared scale where the largest is full", () => {
  const r = rankedRooms(sampleInventory("de"));
  expect(r.map((x) => x.room)).toEqual(["Schlafzimmer", "Wohnzimmer", "Küche", "Flur"]);
  expect(r[0]!.share).toBe(1);
  expect(r[3]!.share).toBeCloseTo(0.9 / 4.44, 5);
  expect(r[1]).toMatchObject({ count: 12 });
  expect(rankedRooms([])).toEqual([]);
});

test("roomItems: one room's items, the most volume first", () => {
  const items = roomItems(sampleInventory("de"), "Küche");
  expect(items.map((i) => i.name)).toEqual(["Stuhl", "Esstisch", "Kühlschrank", "Umzugskarton (Geschirr)"]);
});
