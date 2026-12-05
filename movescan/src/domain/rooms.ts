import type { Item } from "./inventory";

/** Items per room, rooms in the order they were first found. */
export function groupByRoom(items: Item[]): [room: string, items: Item[]][] {
  const map = new Map<string, Item[]>();
  for (const it of items) map.set(it.room, [...(map.get(it.room) ?? []), it]);
  return [...map.entries()];
}

/** Rooms with their piece count and volume, in the order they were found. */
export function roomTotals(items: Item[]) {
  return groupByRoom(items).map(([room, list]) => ({
    room,
    count: list.reduce((s, it) => s + it.qty, 0),
    vol: list.reduce((s, it) => s + it.qty * it.volumeM3, 0),
  }));
}

/** Room tones on dark: one warm family, cycled when a flat has more rooms. */
export const ROOM_TONES_DARK = ["#e8bd8c", "#a8743c", "#f3e2cc", "#6b5f53", "#d9a56e", "#c7c7c7"] as const;

export const roomTone = (i: number) => ROOM_TONES_DARK[i % ROOM_TONES_DARK.length]!;
