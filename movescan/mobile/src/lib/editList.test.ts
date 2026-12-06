import { MAX_ITEMS, type Item } from "@/domain/inventory";
import { groupByRoom } from "@/domain/rooms";
import { CATALOGUE } from "~/lib/catalogue";
import { MAX_QTY, editReducer, fromCatalogue, fromSize, initEdit, itemsValid, type EditState } from "~/lib/editList";

const it_ = (id: string, room: string, name: string, qty = 1): Item => ({
  id, room, name, category: "furniture", qty, volumeM3: 0.5, weightKg: 20, fragile: false, needsDisassembly: false,
});
const start = () => initEdit([it_("a", "Küche", "Stuhl", 4), it_("b", "Flur", "Fahrrad"), it_("c", "Küche", "Tisch")]);
const ids = (s: EditState) => s.items.map((i) => i.id);
const qty = (s: EditState, id: string) => s.items.find((i) => i.id === id)?.qty;

describe("quantity", () => {
  test("steps up and down but never below 1 or above the limit", () => {
    let s = editReducer(start(), { t: "dec", id: "b" });
    expect(qty(s, "b")).toBe(1);
    s = editReducer(s, { t: "inc", id: "b" });
    expect(qty(s, "b")).toBe(2);
    s = editReducer(s, { t: "setQty", id: "b", qty: MAX_QTY });
    s = editReducer(s, { t: "inc", id: "b" });
    expect(qty(s, "b")).toBe(MAX_QTY);
  });

  test("a typed quantity is clamped to 1…500 and ignored when not a number", () => {
    expect(qty(editReducer(start(), { t: "setQty", id: "a", qty: 0 }), "a")).toBe(1);
    expect(qty(editReducer(start(), { t: "setQty", id: "a", qty: 9999 }), "a")).toBe(MAX_QTY);
    expect(qty(editReducer(start(), { t: "setQty", id: "a", qty: 12.7 }), "a")).toBe(12);
    expect(qty(editReducer(start(), { t: "setQty", id: "a", qty: Number.NaN }), "a")).toBe(4);
  });
});

describe("remove and undo", () => {
  test("removing keeps the item for undo, which puts it back in place", () => {
    const s = editReducer(start(), { t: "remove", id: "b" });
    expect(ids(s)).toEqual(["a", "c"]);
    expect(s.removed?.item.id).toBe("b");
    const back = editReducer(s, { t: "undo" });
    expect(ids(back)).toEqual(["a", "b", "c"]);
    expect(back.removed).toBeNull();
  });

  test("only the last removal can be undone, and the toast can be dismissed", () => {
    let s = editReducer(start(), { t: "remove", id: "a" });
    s = editReducer(s, { t: "remove", id: "c" });
    s = editReducer(s, { t: "undo" });
    expect(ids(s)).toEqual(["b", "c"]);
    s = editReducer(editReducer(s, { t: "remove", id: "b" }), { t: "forgetUndo" });
    expect(editReducer(s, { t: "undo" }).items).toEqual(s.items);
  });
});

describe("add", () => {
  const sofa = CATALOGUE.find((e) => e.de === "Sofa 3-Sitzer")!;

  test("adds a catalogue entry with quantity 1 at the end of its room", () => {
    const s = editReducer(start(), { t: "add", id: "n1", room: "Küche", fields: fromCatalogue(sofa, "de") });
    expect(groupByRoom(s.items).map(([room, list]) => [room, list.map((i) => i.id)])).toEqual([
      ["Küche", ["a", "c", "n1"]],
      ["Flur", ["b"]],
    ]);
    expect(s.items[3]).toMatchObject({ room: "Küche", name: "Sofa 3-Sitzer", qty: 1, volumeM3: sofa.volumeM3 });
  });

  test("adding the same thing to the same room counts it up instead", () => {
    const s = editReducer(start(), { t: "add", id: "n1", room: "Küche", fields: { ...fromCatalogue(sofa, "de"), name: "Stuhl" } });
    expect(ids(s)).toEqual(["a", "b", "c"]);
    expect(qty(s, "a")).toBe(5);
  });

  test("a new room goes to the end; a full list takes nothing more", () => {
    const s = editReducer(start(), { t: "add", id: "n1", room: "Keller", fields: fromSize("Werkbank", "L") });
    expect(ids(s)).toEqual(["a", "b", "c", "n1"]);
    expect(s.items[3]).toMatchObject({ name: "Werkbank", category: "other", volumeM3: 1 });
    const full = initEdit(Array.from({ length: MAX_ITEMS }, (_, i) => it_(`x${i}`, "R", `Teil ${i}`)));
    expect(editReducer(full, { t: "add", id: "n", room: "R", fields: fromSize("Neu", "S") })).toBe(full);
  });
});

describe("rename and move", () => {
  test("rename trims and refuses an empty or too long name", () => {
    expect(editReducer(start(), { t: "rename", id: "b", name: "  E-Bike " }).items[1]!.name).toBe("E-Bike");
    expect(editReducer(start(), { t: "rename", id: "b", name: "   " }).items[1]!.name).toBe("Fahrrad");
    expect(editReducer(start(), { t: "rename", id: "b", name: "x".repeat(61) }).items[1]!.name).toBe("Fahrrad");
  });

  test("move puts the item at the end of the target room", () => {
    const s = editReducer(start(), { t: "move", id: "b", room: "Küche" });
    expect(ids(s)).toEqual(["a", "c", "b"]);
    expect(s.items[2]!.room).toBe("Küche");
    const fresh = editReducer(start(), { t: "move", id: "a", room: " Keller " });
    expect(ids(fresh)).toEqual(["b", "c", "a"]);
    expect(fresh.items[2]!.room).toBe("Keller");
    expect(editReducer(start(), { t: "move", id: "a", room: "" }).items).toEqual(start().items);
  });
});

test("itemsValid applies the web editor's limits", () => {
  expect(itemsValid(start().items)).toBe(true);
  expect(itemsValid([{ ...it_("a", "Küche", "Stuhl"), qty: 501 }])).toBe(false);
  expect(itemsValid([{ ...it_("a", "Küche", "Stuhl"), name: "" }])).toBe(false);
  expect(itemsValid([{ ...it_("a", "x".repeat(41), "Stuhl") }])).toBe(false);
  expect(itemsValid(Array.from({ length: MAX_ITEMS + 1 }, (_, i) => it_(`x${i}`, "R", "T")))).toBe(false);
});

describe("confirm and reset", () => {
  test("'Stimmt so' drops the uncertain flag of that item only", () => {
    const s0 = initEdit([{ ...it_("a", "Küche", "Stuhl"), uncertain: true } as Item, { ...it_("b", "Flur", "Rad"), uncertain: true } as Item]);
    const s = editReducer(s0, { t: "confirm", id: "a" });
    expect(s.items.map((i) => (i as Item & { uncertain?: boolean }).uncertain)).toEqual([undefined, true]);
  });

  test("reset starts over from a new saved list and forgets the undo", () => {
    let s = editReducer(start(), { t: "remove", id: "a" });
    s = editReducer(s, { t: "reset", items: [it_("z", "Bad", "Spiegel")] });
    expect(ids(s)).toEqual(["z"]);
    expect(s.removed).toBeNull();
  });
});
