import type { Item } from "@/domain/inventory";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, loadPercent } from "@/domain/totals";
import { SEGMENT_TONES, labelFit, laderaum, placeLabels } from "~/lib/laderaum";

const item = (room: string, qty: number, volumeM3: number, id = `${room}-${volumeM3}-${qty}`): Item => ({
  id, room, name: "x", category: "other", qty, volumeM3, weightKg: 10, fragile: false, needsDisassembly: false,
});

test("the sample flat fills a van: rooms by size, free space, load", () => {
  const items = sampleInventory("de");
  const totals = computeTotals(items);
  const l = laderaum(items, totals);
  expect(l.vehicle).toBe("van_3_5t");
  expect(l.vehicleCount).toBe(1);
  expect(l.capacityM3).toBe(16);
  expect(l.segments.map((s) => s.room)).toEqual(["Schlafzimmer", "Wohnzimmer", "Küche", "Flur"]);
  expect(l.segments[0]!.vol).toBeCloseTo(4.44, 5);
  expect(l.segments[0]!.count).toBe(14);
  expect(l.freeM3).toBe(4.4);
  expect(l.loadPct).toBe(loadPercent(totals));
});

test("segments sit side by side from the left and never overrun the capacity", () => {
  const items = sampleInventory("de");
  const l = laderaum(items, computeTotals(items));
  let at = 0;
  for (const s of l.segments) {
    expect(s.start).toBeCloseTo(at, 10);
    at += s.width;
  }
  expect(at).toBeLessThanOrEqual(1);
  expect(l.freeStart).toBeCloseTo(at, 10);
  expect(l.freeStart + l.freeWidth).toBeCloseTo(1, 10);
});

test("the largest room gets the strongest tone, smaller ones lighter, extra rooms reuse the lightest", () => {
  const items = ["a", "b", "c", "d", "e", "f", "g"].map((r, i) => item(r, 1, 1 + (7 - i) * 0.1));
  const l = laderaum(items, computeTotals(items));
  expect(l.segments.map((s) => s.tone)).toEqual([
    SEGMENT_TONES[0], SEGMENT_TONES[1], SEGMENT_TONES[2], SEGMENT_TONES[3], SEGMENT_TONES[4],
    SEGMENT_TONES[SEGMENT_TONES.length - 1], SEGMENT_TONES[SEGMENT_TONES.length - 1],
  ]);
});

test("rooms of equal size keep the order they were found in", () => {
  const items = [item("Flur", 1, 1), item("Bad", 1, 1), item("Küche", 1, 2)];
  expect(laderaum(items, computeTotals(items)).segments.map((s) => s.room)).toEqual(["Küche", "Flur", "Bad"]);
});

test("unrounded room sums just over a full van are scaled to fit, with nothing free", () => {
  // 16.04 m³ rounds to 16.0, which is still a van.
  const items = [item("a", 1, 8.02), item("b", 1, 8.02)];
  const totals = computeTotals(items);
  expect(totals.vehicle).toBe("van_3_5t");
  const l = laderaum(items, totals);
  const sum = l.segments.reduce((s, x) => s + x.width, 0);
  expect(sum).toBeLessThanOrEqual(1);
  expect(sum).toBeCloseTo(1, 10);
  expect(l.freeM3).toBe(0);
  expect(l.freeWidth).toBeCloseTo(0, 10);
});

test("over a van the bar is the truck; over one truck it is all trucks together", () => {
  const one = [item("a", 1, 10), item("b", 1, 10)];
  const l1 = laderaum(one, computeTotals(one));
  expect(l1).toMatchObject({ vehicle: "truck_7_5t", vehicleCount: 1, capacityM3: 38, freeM3: 18 });

  const two = [item("a", 4, 10), item("b", 1, 5)];
  const l2 = laderaum(two, computeTotals(two));
  expect(l2).toMatchObject({ vehicle: "truck_7_5t", vehicleCount: 2, capacityM3: 76, freeM3: 31 });
  expect(l2.segments[0]!.width).toBeCloseTo(40 / 76, 10);
});

test("an empty list is an empty car", () => {
  const l = laderaum([], computeTotals([]));
  expect(l).toMatchObject({ vehicle: "car", capacityM3: 1.5, segments: [], freeM3: 1.5, freeStart: 0, freeWidth: 1, loadPct: 0 });
});

test("labelFit shows name and value when both fit, the value alone when only it fits, else nothing", () => {
  expect(labelFit(120, "Wohnzimmer", "3,5 m³")).toBe("full");
  expect(labelFit(50, "Schlafzimmer", "4,4 m³")).toBe("value");
  expect(labelFit(20, "Flur", "0,9 m³")).toBe("none");
});

test("placeLabels: every room of the sample flat gets its label, each at or just after its segment", () => {
  const items = sampleInventory("de");
  const l = laderaum(items, computeTotals(items));
  const W = 350;
  const placed = placeLabels(l.segments.map((s) => ({ start: s.start * W, width: s.width * W, name: s.room, value: "0,0 m³" })), W);
  expect(placed.map((p) => p?.fit)).toEqual(["full", "full", "full", "full"]);
  placed.forEach((p, i) => {
    const s = l.segments[i]!;
    expect(p!.x).toBeGreaterThanOrEqual(s.start * W);
    expect(p!.x).toBeLessThanOrEqual((s.start + s.width) * W + 16);
  });
  // No two labels overlap.
  for (let i = 1; i < placed.length; i++) expect(placed[i]!.x).toBeGreaterThan(placed[i - 1]!.x + placed[i - 1]!.width);
});

test("placeLabels: names for all when they fit, even past a narrow segment; else the m³ alone where the name does not fit", () => {
  const segs = [
    { start: 0, width: 86, name: "Schlafzimmer", value: "4,4 m³" },
    { start: 86, width: 68, name: "Wohnzimmer", value: "3,5 m³" },
  ];
  expect(placeLabels(segs, 310).map((p) => p?.fit)).toEqual(["full", "full"]);
  const tight = [
    { start: 0, width: 60, name: "Schlafzimmer", value: "4,4 m³" },
    { start: 60, width: 30, name: "Wohnzimmer", value: "3,5 m³" },
    { start: 90, width: 30, name: "Bad", value: "1,0 m³" },
  ];
  expect(placeLabels(tight, 140).map((p) => p?.fit ?? null)).toEqual(["value", "value", null]);
});

test("placeLabels: a label pushed too far from its segment, or off the bar, is dropped", () => {
  const segs = [
    { start: 0, width: 20, name: "Schlafzimmer", value: "4,4 m³" },
    { start: 20, width: 4, name: "Flur", value: "0,1 m³" },
    { start: 24, width: 4, name: "Bad", value: "0,1 m³" },
  ];
  const placed = placeLabels(segs, 200);
  expect(placed[0]).toMatchObject({ x: 0, fit: "value" });
  expect(placed[1]).toBeNull();
  expect(placed[2]).toBeNull();
  expect(placeLabels([{ start: 180, width: 20, name: "Abstellraum", value: "1,0 m³" }], 200)).toEqual([null]);
});
