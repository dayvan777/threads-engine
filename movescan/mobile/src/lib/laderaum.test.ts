import type { Item } from "@/domain/inventory";
import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, loadPercent } from "@/domain/totals";
import { laderaum, legendRooms, segmentDelays } from "~/lib/laderaum";
import { roomColorMap } from "~/lib/roomColors";
import { roomPalette } from "~/theme";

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

test("rooms are coloured by size rank from the room palette, the same order as the result's room cards", () => {
  const items = ["a", "b", "c", "d", "e"].map((r, i) => item(r, 1, 1 + (5 - i) * 0.1));
  const l = laderaum(items, computeTotals(items));
  expect(l.segments.map((s) => s.color)).toEqual(roomPalette.slice(0, 5));
});

test("a colour map overrides the rank, so an edited list keeps each room's colour", () => {
  const items = [item("Küche", 1, 1), item("Flur", 1, 3)];
  const colors = roomColorMap(["Küche", "Flur"]);
  const l = laderaum(items, computeTotals(items), colors);
  expect(l.segments.map((s) => [s.room, s.color])).toEqual([["Flur", colors.get("Flur")], ["Küche", colors.get("Küche")]]);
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

test("segmentDelays: 100 ms apart, but the whole bar never takes longer than 900 ms", () => {
  expect(segmentDelays(0)).toEqual([]);
  expect(segmentDelays(1)).toEqual([0]);
  expect(segmentDelays(4)).toEqual([0, 100, 200, 300]);
  const ten = segmentDelays(10);
  expect(ten[1]).toBeCloseTo(600 / 9, 10);
  expect(ten[9]! + 300).toBeCloseTo(900, 10);
  const many = segmentDelays(40);
  expect(many[39]! + 300).toBeLessThanOrEqual(900 + 1e-9);
});

test("legendRooms: up to six rooms; past that five and a '+n weitere' count", () => {
  const segs = (n: number) => Array.from({ length: n }, (_, i) => ({ room: `R${i}` }));
  expect(legendRooms(segs(4))).toEqual({ shown: segs(4), more: 0 });
  expect(legendRooms(segs(6))).toEqual({ shown: segs(6), more: 0 });
  expect(legendRooms(segs(9))).toEqual({ shown: segs(5), more: 4 });
});
