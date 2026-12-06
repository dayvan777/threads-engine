import type { Item } from "@/domain/inventory";
import { checkedOnSave, confirmItem, filterCounts, filteredSections, isUncertain, uncertainCount } from "./inventoryFilter";

const it_ = (id: string, room: string, o: Partial<Item & { uncertain: boolean }> = {}): Item & { uncertain?: boolean } => ({
  id, room, name: id, category: "other", qty: 1, volumeM3: 0.5, weightKg: 10, fragile: false, needsDisassembly: false, ...o,
});

const items = [
  it_("bed", "Schlafzimmer", { needsDisassembly: true, volumeM3: 1.4 }),
  it_("nightstand", "Schlafzimmer", { qty: 2, uncertain: true }),
  it_("lamp", "Wohnzimmer", { fragile: true, uncertain: true }),
  it_("box", "Küche", { qty: 6, fragile: true }),
];

describe("filterCounts", () => {
  it("counts pieces (quantity-weighted) per chip", () => {
    expect(filterCounts(items)).toEqual({ all: 10, check: 3, fragile: 7, disassembly: 1 });
  });
});

describe("uncertainCount", () => {
  it("is the pieces the analysis was unsure about", () => {
    expect(uncertainCount(items)).toBe(3);
    expect(uncertainCount([it_("a", "x")])).toBe(0);
  });
});

describe("filteredSections", () => {
  it("keeps all rooms with their full totals for 'all'", () => {
    const s = filteredSections(items, "all", "");
    expect(s.map((r) => [r.room, r.list.length, r.count])).toEqual([
      ["Schlafzimmer", 2, 3],
      ["Wohnzimmer", 1, 1],
      ["Küche", 1, 6],
    ]);
  });

  it("shows only matching rows and drops rooms without any, keeping the room's full totals", () => {
    const s = filteredSections(items, "check", "");
    expect(s.map((r) => [r.room, r.list.map((x) => x.id), r.count])).toEqual([
      ["Schlafzimmer", ["nightstand"], 3],
      ["Wohnzimmer", ["lamp"], 1],
    ]);
  });

  it("searches names case-insensitively within the chip", () => {
    expect(filteredSections(items, "fragile", "LAM").map((r) => r.list.map((x) => x.id))).toEqual([["lamp"]]);
    expect(filteredSections(items, "all", "  ")).toHaveLength(3);
  });
});

describe("isUncertain / confirmItem", () => {
  it("reads the optional flag (absent = sure) and drops it when the user confirms", () => {
    expect(isUncertain(items[1]!)).toBe(true);
    expect(isUncertain(items[0]!)).toBe(false);
    const c = confirmItem(items[1]!);
    expect(isUncertain(c)).toBe(false);
    expect("uncertain" in c).toBe(false);
  });
});

describe("checkedOnSave", () => {
  it("clears 'uncertain' on every item the user changed (quantity, name, room) and keeps it on the rest", () => {
    const edited = items.map((x) => (x.id === "nightstand" ? { ...x, qty: 1 } : x));
    const out = checkedOnSave(items, edited);
    expect(isUncertain(out.find((x) => x.id === "nightstand")!)).toBe(false);
    expect(isUncertain(out.find((x) => x.id === "lamp")!)).toBe(true);
  });

  it("treats a new item as checked and leaves unchanged items untouched", () => {
    const added = it_("new", "Flur", { uncertain: true });
    const out = checkedOnSave(items, [...items, added]);
    expect(isUncertain(out.find((x) => x.id === "new")!)).toBe(false);
    expect(out.slice(0, 4)).toEqual(items);
  });
});
