import { describe, expect, it } from "vitest";
import { bodyFor, cargoSlabs, vanScene, type CargoRoom, type VanShape } from "./van";

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const lens = (s: { x0: number; x1: number }[]) => s.map((x) => x.x1 - x.x0);

describe("cargoSlabs", () => {
  it("gives each room a length proportional to its m³, front to back without gaps", () => {
    const s = cargoSlabs([4.4, 3.5, 2.8, 0.9], 16, 4);
    const l = lens(s);
    expect(l[0]! / l[1]!).toBeCloseTo(4.4 / 3.5, 6);
    expect(l[2]! / l[3]!).toBeCloseTo(2.8 / 0.9, 6);
    expect(s[0]!.x0).toBe(0);
    for (let i = 1; i < s.length; i++) expect(s[i]!.x0).toBeCloseTo(s[i - 1]!.x1, 9);
    // 11.6 of 16 m³: 72.5 % of the load length.
    expect(sum(l)).toBeCloseTo((11.6 / 16) * 4, 6);
  });

  it("never fills more than the load length, and scales an overfull load to exactly full", () => {
    const s = cargoSlabs([10, 8, 4], 16, 4);
    expect(sum(lens(s))).toBeCloseTo(4, 9);
    expect(lens(s)[0]! / lens(s)[2]!).toBeCloseTo(10 / 4, 6);
  });

  it("keeps a tiny room visible and takes that length from the large rooms, so the filled length stays true", () => {
    const s = cargoSlabs([20, 0.05], 38, 6.2, 0.2);
    const l = lens(s);
    expect(l[1]).toBeCloseTo(0.2, 9);
    expect(sum(l)).toBeCloseTo((20.05 / 38) * 6.2, 6);
    expect(l[0]).toBeGreaterThan(l[1]!);
  });

  it("stays within the load length when every room is tiny and there are many", () => {
    const s = cargoSlabs(Array.from({ length: 30 }, () => 0.01), 1.5, 1.2, 0.2);
    expect(sum(lens(s))).toBeLessThanOrEqual(1.2 + 1e-9);
    expect(new Set(lens(s).map((x) => x.toFixed(6))).size).toBe(1);
  });

  it("gives a room without volume no length", () => {
    const l = lens(cargoSlabs([3, 0, 2], 16, 4));
    expect(l[1]).toBe(0);
    expect(l[0]! / l[2]!).toBeCloseTo(1.5, 6);
  });

  it("is empty for no rooms", () => {
    expect(cargoSlabs([], 16, 4)).toEqual([]);
  });
});

describe("bodyFor", () => {
  it("draws a car, a van and a longer truck", () => {
    expect(bodyFor("car").kind).toBe("car");
    expect(bodyFor("van_3_5t").kind).toBe("van");
    expect(bodyFor("truck_7_5t").kind).toBe("truck");
    expect(bodyFor("truck_7_5t").L).toBeGreaterThan(bodyFor("van_3_5t").L * 1.4);
    expect(bodyFor("car").L).toBeLessThan(bodyFor("van_3_5t").L);
  });
});

const rooms: CargoRoom[] = [
  { room: "Schlafzimmer", m3: 4.4, color: "#8B6CFF" },
  { room: "Wohnzimmer", m3: 3.5, color: "#FF6A4D" },
  { room: "Küche", m3: 2.8, color: "#2FCB7A" },
  { room: "Flur", m3: 0.9, color: "#4FB2FF" },
];
const points = (shapes: VanShape[]) => shapes.flatMap((s) => (s.k === "poly" ? s.pts : [s.a, s.b]));

describe("vanScene", () => {
  const scene = vanScene({ vehicle: "van_3_5t", capacityM3: 16, rooms, width: 390, pad: 24 });

  it("fits the drawing to the width it is given", () => {
    const all = points([...scene.back, ...scene.groups.flatMap((g) => g.shapes), ...scene.front]);
    expect(scene.width).toBe(390);
    expect(scene.height).toBeGreaterThan(100);
    for (const [x, y] of all) {
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(23.9);
      expect(x).toBeLessThanOrEqual(366.1);
      expect(y).toBeGreaterThanOrEqual(-0.1);
      expect(y).toBeLessThanOrEqual(scene.height + 0.1);
    }
  });

  it("stacks each room in layers, rooms front to back and each room bottom layer first", () => {
    const layers = Math.round(bodyFor("van_3_5t").H / bodyFor("van_3_5t").cell);
    expect(scene.groups).toHaveLength(rooms.length * layers);
    const order = scene.groups.map((g) => g.room * 10 + g.layer);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(scene.groups[0]).toMatchObject({ room: 0, layer: 0 });
  });

  it("colours the cartons of each room from that room's colour", () => {
    const g = scene.groups.find((x) => x.room === 1)!;
    const fills = g.shapes.flatMap((s) => (s.k === "poly" ? [s.fill.toLowerCase()] : []));
    expect(fills).toContain("#ff6a4d");
  });

  it("marks the free part when there is room left, and nothing when the load is full", () => {
    expect(scene.free).not.toBeNull();
    const full = vanScene({ vehicle: "van_3_5t", capacityM3: 16, rooms: [{ room: "A", m3: 16, color: "#8B6CFF" }], width: 390 });
    expect(full.free).toBeNull();
  });

  it("puts the free tag over the empty back part of the load space", () => {
    const filled = vanScene({ vehicle: "van_3_5t", capacityM3: 16, rooms: [{ room: "A", m3: 4, color: "#8B6CFF" }], width: 390 });
    // The back of the load (the open door) is drawn on the left, the cab on the right: with less load the
    // empty part reaches further towards the cab.
    expect(filled.free!.x).toBeGreaterThan(scene.free!.x);
  });

  it("draws an empty vehicle with no cartons", () => {
    const empty = vanScene({ vehicle: "truck_7_5t", capacityM3: 38, rooms: [], width: 300 });
    expect(empty.groups).toEqual([]);
    expect(empty.back.length).toBeGreaterThan(10);
  });

  it("fits within a height limit, centred in the width", () => {
    const s = vanScene({ vehicle: "car", capacityM3: 1.5, rooms, width: 390, maxHeight: 120 });
    expect(s.height).toBeLessThanOrEqual(120.01);
    const xs = points([...s.back, ...s.groups.flatMap((g) => g.shapes), ...s.front]).map((p) => p[0]);
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(390, 0);
  });

  it("draws a truck and a car differently from the van", () => {
    const truck = vanScene({ vehicle: "truck_7_5t", capacityM3: 38, rooms, width: 390 });
    const car = vanScene({ vehicle: "car", capacityM3: 1.5, rooms: [{ room: "A", m3: 1, color: "#8B6CFF" }], width: 390 });
    expect(truck.height).toBeLessThan(scene.height);
    expect(car.back).not.toEqual(scene.back);
  });
});
