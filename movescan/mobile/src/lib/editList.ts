import { InventorySchema, MAX_ITEMS, type Item } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { SIZES, type CatalogueEntry, type Size } from "~/lib/catalogue";
import { confirmItem } from "~/lib/inventoryFilter";

/** Same limits as the web InventoryEditor (ItemFieldsSchema). */
export const MAX_QTY = 500;
const MAX_NAME = 60;
const MAX_ROOM = 40;

/** An item without id, room and quantity: what the add sheet produces. */
export type NewItemFields = Omit<Item, "id" | "room" | "qty">;

export type EditState = {
  items: Item[];
  /** The last removed item and where it was, for "Rückgängig". */
  removed: { item: Item; index: number } | null;
};

export type EditAction =
  | { t: "inc"; id: string }
  | { t: "dec"; id: string }
  | { t: "setQty"; id: string; qty: number }
  | { t: "remove"; id: string }
  | { t: "undo" }
  | { t: "forgetUndo" }
  | { t: "add"; id: string; room: string; fields: NewItemFields }
  | { t: "rename"; id: string; name: string }
  | { t: "move"; id: string; room: string }
  /** "Stimmt so": the user has looked at an uncertain item. */
  | { t: "confirm"; id: string }
  /** A new saved list (after saving, or a new scan): start over from it. */
  | { t: "reset"; items: Item[] };

export const initEdit = (items: Item[]): EditState => ({ items, removed: null });

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.trunc(n)));

/** Inserts after the last item of `room`, so the item shows at the end of that room's section. */
function insertInRoom(items: Item[], item: Item): Item[] {
  let at = -1;
  items.forEach((it, i) => {
    if (it.room === item.room) at = i;
  });
  if (at < 0) return [...items, item];
  return [...items.slice(0, at + 1), item, ...items.slice(at + 1)];
}

function patch(s: EditState, id: string, f: (it: Item) => Item): EditState {
  return { ...s, items: s.items.map((it) => (it.id === id ? f(it) : it)) };
}

export function editReducer(s: EditState, a: EditAction): EditState {
  switch (a.t) {
    case "inc": return patch(s, a.id, (it) => ({ ...it, qty: clampQty(it.qty + 1) }));
    case "dec": return patch(s, a.id, (it) => ({ ...it, qty: clampQty(it.qty - 1) }));
    case "setQty":
      return Number.isFinite(a.qty) ? patch(s, a.id, (it) => ({ ...it, qty: clampQty(a.qty) })) : s;
    case "remove": {
      const index = s.items.findIndex((it) => it.id === a.id);
      if (index < 0) return s;
      return { items: s.items.filter((it) => it.id !== a.id), removed: { item: s.items[index]!, index } };
    }
    case "undo": {
      if (!s.removed) return s;
      const { item, index } = s.removed;
      return { items: [...s.items.slice(0, index), item, ...s.items.slice(index)], removed: null };
    }
    case "forgetUndo": return s.removed ? { ...s, removed: null } : s;
    case "add": {
      const room = a.room.trim();
      const same = s.items.find((it) => it.room === room && it.name === a.fields.name);
      if (same) return patch(s, same.id, (it) => ({ ...it, qty: clampQty(it.qty + 1) }));
      if (s.items.length >= MAX_ITEMS || !room) return s;
      return { ...s, items: insertInRoom(s.items, { ...a.fields, id: a.id, room, qty: 1 }) };
    }
    case "rename": {
      const name = a.name.trim();
      if (!name || name.length > MAX_NAME) return s;
      return patch(s, a.id, (it) => ({ ...it, name }));
    }
    case "move": {
      const room = a.room.trim();
      const item = s.items.find((it) => it.id === a.id);
      if (!item || !room || room.length > MAX_ROOM || room === item.room) return s;
      return { ...s, items: insertInRoom(s.items.filter((it) => it.id !== a.id), { ...item, room }) };
    }
    case "confirm": return patch(s, a.id, confirmItem);
    case "reset": return initEdit(a.items);
  }
}

export function fromCatalogue(entry: CatalogueEntry, locale: Locale): NewItemFields {
  return {
    name: entry[locale],
    category: entry.category,
    volumeM3: entry.volumeM3,
    weightKg: entry.weightKg,
    fragile: entry.fragile ?? false,
    needsDisassembly: entry.needsDisassembly ?? false,
  };
}

export function fromSize(name: string, size: Size): NewItemFields {
  return { name: name.trim(), category: "other", ...SIZES[size], fragile: false, needsDisassembly: false };
}

/** What the server accepts: every item within the field limits, at most 300 items. */
export const itemsValid = (items: Item[]) => InventorySchema.safeParse(items).success;
