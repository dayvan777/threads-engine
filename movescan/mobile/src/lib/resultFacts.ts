import type { Item } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";

/** The largest single pieces (by m³ per piece, then kg): what helpers ask about. */
export function biggestItems(items: Item[], n = 3): Item[] {
  return [...items].sort((a, b) => b.volumeM3 - a.volumeM3 || b.weightKg - a.weightKg).slice(0, n);
}

/** Pieces flagged fragile and pieces that need taking apart. */
export function flagsSummary(items: Item[]): { fragile: number; disassembly: number } {
  let fragile = 0;
  let disassembly = 0;
  for (const it of items) {
    if (it.fragile) fragile += it.qty;
    if (it.needsDisassembly) disassembly += it.qty;
  }
  return { fragile, disassembly };
}

/** Rooms largest first; `share` is the room's m³ against the largest room's (its bar is full). */
export function rankedRooms(items: Item[]): { room: string; vol: number; count: number; share: number }[] {
  const rooms = roomTotals(items)
    .map((r, i) => ({ ...r, i }))
    .sort((a, b) => b.vol - a.vol || a.i - b.i);
  const max = rooms[0]?.vol ?? 0;
  return rooms.map(({ room, vol, count }) => ({ room, vol, count, share: max > 0 ? vol / max : 0 }));
}

/** One room's items, the most volume (quantity × size) first. */
export function roomItems(items: Item[], room: string): Item[] {
  return items
    .filter((it) => it.room === room)
    .map((it, i) => ({ it, i }))
    .sort((a, b) => b.it.qty * b.it.volumeM3 - a.it.qty * a.it.volumeM3 || a.i - b.i)
    .map(({ it }) => it);
}
