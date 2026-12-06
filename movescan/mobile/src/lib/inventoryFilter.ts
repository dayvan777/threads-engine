import type { Item } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";

/**
 * Items may carry `uncertain?: boolean` (the analysis was unsure: partly visible, size or count guessed, maybe a
 * duplicate). The field is additive on the shared schema; absent means sure. Local helpers until the shared one lands.
 */
export type CheckedItem = Item & { uncertain?: boolean };

export const FILTERS = ["all", "check", "fragile", "disassembly"] as const;
export type Filter = (typeof FILTERS)[number];

export const isUncertain = (it: Item): boolean => (it as CheckedItem).uncertain === true;

const matches: Record<Filter, (it: Item) => boolean> = {
  all: () => true,
  check: isUncertain,
  fragile: (it) => it.fragile,
  disassembly: (it) => it.needsDisassembly,
};

/** Pieces per chip (quantity-weighted, like "40 Teile"). */
export function filterCounts(items: readonly Item[]): Record<Filter, number> {
  const out = { all: 0, check: 0, fragile: 0, disassembly: 0 };
  for (const it of items) for (const f of FILTERS) if (matches[f](it)) out[f] += it.qty;
  return out;
}

export const uncertainCount = (items: readonly Item[]): number => filterCounts(items).check;

export type Section = { room: string; count: number; vol: number; list: Item[] };

/**
 * Room sections for the inventory: every room with its full totals, listing only the rows that match the chip
 * and the search; rooms without a match are left out.
 */
export function filteredSections(items: Item[], filter: Filter, query: string): Section[] {
  const q = query.trim().toLocaleLowerCase();
  const keep = (it: Item) => matches[filter](it) && (!q || it.name.toLocaleLowerCase().includes(q));
  return roomTotals(items)
    .map((r) => ({ ...r, list: items.filter((it) => it.room === r.room && keep(it)) }))
    .filter((r) => r.list.length > 0);
}

/** "Stimmt so": the user has looked at the item. */
export function confirmItem<T extends Item>(it: T): T {
  if (!("uncertain" in it)) return it;
  const { uncertain: _drop, ...rest } = it as T & { uncertain?: boolean };
  return rest as T;
}

const same = (a: Item, b: Item) =>
  a.qty === b.qty && a.name === b.name && a.room === b.room && a.volumeM3 === b.volumeM3 && a.weightKg === b.weightKg && a.category === b.category;

/** Saving through the editor: every item the user changed or added counts as checked; the rest stays as it was. */
export function checkedOnSave(saved: readonly Item[], edited: readonly Item[]): Item[] {
  const before = new Map(saved.map((it) => [it.id, it]));
  return edited.map((it) => {
    const was = before.get(it.id);
    return was && same(was, it) ? it : confirmItem(it);
  });
}
