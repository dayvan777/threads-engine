import type { Item, Totals, Vehicle } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { DEFAULT_COEFFICIENTS, loadPercent, vehicleCapacityM3, type TotalsCoefficients } from "@/domain/totals";
import { roomPalette } from "~/theme";

export type Segment = {
  room: string;
  /** m³ in this room (unrounded). */
  vol: number;
  /** Pieces in this room. */
  count: number;
  /** Left edge and width as fractions of the load space (0–1). */
  start: number;
  width: number;
  /** The room's colour: the same on the van, the room cards, the edit list and the load bar. */
  color: string;
};

export type Laderaum = {
  vehicle: Vehicle;
  vehicleCount: number;
  /** Load space of the suggested vehicle(s): the bar's full width. */
  capacityM3: number;
  volumeM3: number;
  /** Space left, rounded to 0.1 m³ like the volume. */
  freeM3: number;
  loadPct: number;
  segments: Segment[];
  freeStart: number;
  freeWidth: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The load space: the suggested vehicle's capacity, filled by the rooms largest first, each in its colour (by size
 * rank unless `colors` names it).
 * Room sums are unrounded, so a scan that rounds down to exactly a full van can add up to a hair more: then the
 * segments are scaled to fit and nothing is free.
 */
export function laderaum(
  items: Item[],
  totals: Totals,
  colors?: ReadonlyMap<string, string>,
  c: TotalsCoefficients = DEFAULT_COEFFICIENTS,
): Laderaum {
  const capacityM3 = vehicleCapacityM3(totals, c);
  const rooms = roomTotals(items)
    .map((r, i) => ({ ...r, i }))
    .sort((a, b) => b.vol - a.vol || a.i - b.i);
  const sum = rooms.reduce((s, r) => s + r.vol, 0);
  const scale = sum > capacityM3 ? capacityM3 / sum : 1;
  let at = 0;
  const segments = rooms.map((r, rank): Segment => {
    const width = (r.vol * scale) / capacityM3;
    const color = colors?.get(r.room) ?? roomPalette[rank % roomPalette.length]!;
    const s = { room: r.room, vol: r.vol, count: r.count, start: at, width, color };
    at += width;
    return s;
  });
  const freeStart = Math.min(1, at);
  return {
    vehicle: totals.vehicle,
    vehicleCount: totals.vehicleCount,
    capacityM3,
    volumeM3: totals.volumeM3,
    freeM3: Math.max(0, round1(capacityM3 - totals.volumeM3)),
    loadPct: loadPercent(totals, c),
    segments,
    freeStart,
    freeWidth: 1 - freeStart,
  };
}

/** Staggered motion: steps start `stagger` ms apart, squeezed so the last one finishes within `max` ms. */
export function segmentDelays(n: number, stagger = 100, grow = 300, max = 900): number[] {
  const step = n > 1 ? Math.min(stagger, (max - grow) / (n - 1)) : 0;
  return Array.from({ length: n }, (_, i) => i * step);
}

/** A legend that stays compact: up to `max` rooms, or `max - 1` and a count of the rest. */
export function legendRooms<T>(segs: T[], max = 6): { shown: T[]; more: number } {
  if (segs.length <= max) return { shown: segs, more: 0 };
  return { shown: segs.slice(0, max - 1), more: segs.length - (max - 1) };
}
