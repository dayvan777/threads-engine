import type { Item, Totals, Vehicle } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { DEFAULT_COEFFICIENTS, loadPercent, vehicleCapacityM3, type TotalsCoefficients } from "@/domain/totals";
import { segmentTones } from "~/theme";

export type Segment = {
  room: string;
  /** m³ in this room (unrounded). */
  vol: number;
  /** Pieces in this room. */
  count: number;
  /** Left edge and width as fractions of the load space (0–1). */
  start: number;
  width: number;
  tone: string;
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
 * The Laderaum bar: one bar as wide as the suggested vehicle's load space, filled by the rooms largest first.
 * Room sums are unrounded, so a scan that rounds down to exactly a full van can add up to a hair more: then the
 * segments are scaled to fit and nothing is free.
 */
export function laderaum(items: Item[], totals: Totals, c: TotalsCoefficients = DEFAULT_COEFFICIENTS): Laderaum {
  const capacityM3 = vehicleCapacityM3(totals, c);
  const rooms = roomTotals(items)
    .map((r, i) => ({ ...r, i }))
    .sort((a, b) => b.vol - a.vol || a.i - b.i);
  const sum = rooms.reduce((s, r) => s + r.vol, 0);
  const scale = sum > capacityM3 ? capacityM3 / sum : 1;
  let at = 0;
  const segments = rooms.map((r, rank): Segment => {
    const width = (r.vol * scale) / capacityM3;
    const s = { room: r.room, vol: r.vol, count: r.count, start: at, width, tone: segmentTones[Math.min(rank, segmentTones.length - 1)]! };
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

/** Average glyph width of the 13 pt label face, with a little room either side. */
const CHAR_PX = 6.8;
const PAD_PX = 4;

const textPx = (s: string) => s.length * CHAR_PX + PAD_PX;

/** What a direct label under a segment this wide can hold: name and m³, the m³ alone, or nothing. */
export function labelFit(widthPx: number, name: string, value: string): "full" | "value" | "none" {
  const fits = (s: string) => s.length * CHAR_PX + PAD_PX <= widthPx;
  if (!fits(value)) return "none";
  return fits(name) ? "full" : "value";
}

export type PlacedLabel = { x: number; width: number; fit: "full" | "value" };

/** How far right of its segment's end a label may be pushed before it would read as the next room's. */
const MAX_DRIFT_PX = 24;
const LABEL_GAP_PX = 12;

/**
 * Direct labels under the bar, left to right: each starts at its segment, or just after the previous label when
 * that one is wider than its segment. Names are tried for every room first (a label may run a little past a
 * narrow segment). If that does not fit, every room gets its m³ and names are added largest room first wherever
 * one costs no other room its label. A label that would drift past its segment or run off the bar is dropped;
 * `needsLegend` then tells the bar to name the rooms in a legend below.
 */
export function placeLabels(segs: LabelSeg[], totalPx: number): (PlacedLabel | null)[] {
  const all = layout(segs, totalPx, segs.map(() => "full"));
  if (all.every((p) => p !== null)) return all;
  const fits: PlacedLabel["fit"][] = segs.map(() => "value");
  let best = layout(segs, totalPx, fits);
  const shown = (ps: (PlacedLabel | null)[]) => ps.filter((p) => p !== null).length;
  // Segments come largest first, so this names the biggest rooms first.
  for (let i = 0; i < segs.length; i++) {
    const trial = fits.map((f, j) => (j === i ? "full" : f));
    const placed = layout(segs, totalPx, trial);
    if (placed[i] !== null && shown(placed) >= shown(best)) {
      fits[i] = "full";
      best = placed;
    }
  }
  return best;
}

/** True when a room under the bar is not named (only its m³, or no label): the bar adds a legend of names. */
export const needsLegend = (placed: (PlacedLabel | null)[]): boolean => placed.some((p) => p?.fit !== "full");

type LabelSeg = { start: number; width: number; name: string; value: string };

function layout(segs: LabelSeg[], totalPx: number, fits: PlacedLabel["fit"][]): (PlacedLabel | null)[] {
  let end = -Infinity;
  return segs.map((s, i) => {
    const fit = fits[i]!;
    const width = fit === "full" ? Math.max(textPx(s.name), textPx(s.value)) : textPx(s.value);
    const x = Math.max(s.start, end + LABEL_GAP_PX);
    if (x > s.start + s.width + MAX_DRIFT_PX || x + width > totalPx) return null;
    end = x + width;
    return { x, width, fit };
  });
}

/** Grow motion: segments start `stagger` ms apart, squeezed so the last one finishes within `max` ms. */
export function segmentDelays(n: number, stagger = 100, grow = 300, max = 900): number[] {
  const step = n > 1 ? Math.min(stagger, (max - grow) / (n - 1)) : 0;
  return Array.from({ length: n }, (_, i) => i * step);
}

/** A legend that stays compact: up to `max` rooms, or `max - 1` and a count of the rest. */
export function legendRooms<T>(segs: T[], max = 6): { shown: T[]; more: number } {
  if (segs.length <= max) return { shown: segs, more: 0 };
  return { shown: segs.slice(0, max - 1), more: segs.length - (max - 1) };
}
