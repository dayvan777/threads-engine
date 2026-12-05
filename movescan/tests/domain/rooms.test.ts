import { describe, expect, it } from "vitest";
import { groupByRoom, roomTone, roomTotals } from "@/domain/rooms";
import { item } from "../fixtures";

describe("rooms", () => {
  const items = [
    item({ id: "a", name: "Stuhl", category: "seating", weightKg: 5, room: "Küche", qty: 2, volumeM3: 0.5 }),
    item({ id: "b", name: "Fahrrad", category: "sports", weightKg: 15, room: "Flur", qty: 1, volumeM3: 0.4 }),
    item({ id: "c", name: "Tisch", category: "table", weightKg: 30, room: "Küche", qty: 1, volumeM3: 0.25 }),
  ];

  it("groups items by room in the order the rooms were found", () => {
    expect(groupByRoom(items).map(([room, list]) => [room, list.map((i) => i.id)])).toEqual([
      ["Küche", ["a", "c"]],
      ["Flur", ["b"]],
    ]);
  });

  it("sums pieces and volume per room", () => {
    expect(roomTotals(items)).toEqual([
      { room: "Küche", count: 3, vol: 1.25 },
      { room: "Flur", count: 1, vol: 0.4 },
    ]);
  });

  it("cycles the room tones", () => {
    expect(roomTone(0)).toBe("#e8bd8c");
    expect(roomTone(6)).toBe(roomTone(0));
  });
});
