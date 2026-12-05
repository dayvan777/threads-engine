import type { Item, Totals, Vehicle } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { DEFAULT_COEFFICIENTS, loadPercent, vehicleCapacityM3, type TotalsCoefficients } from "@/domain/totals";

/**
 * Segment fills: one sand family, strongest for the largest room, lighter for smaller ones. Identity comes from
 * the labels, not the colour, so rooms past the fifth reuse the lightest tone.
 */
export const SEGMENT_TONES = ["#d9a56e", "#e8bd8c", "#eecda7", "#f3dcc0", "#f6e8d6"] as const;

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
    const s = { room: r.room, vol: r.vol, count: r.count, start: at, width, tone: SEGMENT_TONES[Math.min(rank, SEGMENT_TONES.length - 1)]! };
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
 * narrow segment), so the bar does not name small rooms and leave big ones unnamed. If that does not fit, a
 * segment too narrow for its name gets the m³ only, and a label that would drift past its segment or run off the
 * bar is dropped (the room is still in the Räume list).
 */
export function placeLabels(segs: { start: number; width: number; name: string; value: string }[], totalPx: number): (PlacedLabel | null)[] {
  const all = layout(segs, totalPx, () => "full");
  if (all.every((p) => p !== null)) return all;
  return layout(segs, totalPx, (s) => (textPx(s.name) <= s.width ? "full" : "value"));
}

function layout(
  segs: { start: number; width: number; name: string; value: string }[],
  totalPx: number,
  fitOf: (s: { width: number; name: string }) => PlacedLabel["fit"],
): (PlacedLabel | null)[] {
  let end = -Infinity;
  return segs.map((s) => {
    const fit = fitOf(s);
    const width = fit === "full" ? Math.max(textPx(s.name), textPx(s.value)) : textPx(s.value);
    const x = Math.max(s.start, end + LABEL_GAP_PX);
    if (x > s.start + s.width + MAX_DRIFT_PX || x + width > totalPx) return null;
    end = x + width;
    return { x, width, fit };
  });
}
