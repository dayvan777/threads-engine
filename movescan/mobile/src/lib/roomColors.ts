import { roomPalette } from "~/theme";

/**
 * A colour for each room, the palette in the order given (pass rooms largest first, as the result shows them).
 * With `base`, rooms already there keep their colour and new rooms take the next colours not yet used, so an
 * edited list never repaints a room. Past the palette the colours repeat.
 */
export function roomColorMap(rooms: string[], base?: ReadonlyMap<string, string>): Map<string, string> {
  const map = new Map<string, string>(base ?? []);
  const used = new Set(map.values());
  let next = 0;
  for (const room of rooms) {
    if (map.has(room)) continue;
    const free = roomPalette.find((c) => !used.has(c));
    const color = free ?? roomPalette[next++ % roomPalette.length]!;
    used.add(color);
    map.set(room, color);
  }
  if (!base) return map;
  // Keep only the rooms asked for, in that order.
  return new Map(rooms.map((r) => [r, map.get(r)!]));
}
