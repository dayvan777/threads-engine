import type { PriceGuide, Totals } from "./inventory";
import { computeTotals, priceGuideDE } from "./totals";

/**
 * Rule-of-thumb estimates for the public calculators, where there is no scan yet.
 * These are our own planning assumptions, stated on the pages as such — not measurements and not statistics.
 * They are kept on the same scale as the catalogue (src/domain/catalogue.ts) and computeTotals.
 */
export const ESTIMATE_RULES = {
  /** furniture and boxes per m² of living space */
  m3PerM2: { low: 0.25, high: 0.35 },
  /** per Zimmer (living room, bedroom, study, children's room) … */
  m3PerRoom: { low: 6, high: 9 },
  /** … plus kitchen, bathroom, hallway and cellar together */
  m3Base: { low: 3, high: 5 },
  /** carrying over stairs: extra person-hours per m³ and per floor without a lift (one address) */
  stairsPersonHoursPerM3PerFloor: 0.08,
  /** average speed of a loaded van, door to door */
  driveKmh: 50,
  /** from here on firms price per km, overnight stay and return trip: the hourly range is only a rough guide */
  longDistanceKm: 100,
  /** from here on no price range at all, only volume, crew and vehicle */
  noPriceKm: 300,
  /** moving boxes: per Zimmer plus per person living in the flat */
  boxesPerRoom: 8,
  boxesPerPerson: 12,
} as const;

export const LIMITS = { areaM2: [10, 400], rooms: [1, 10], floor: [0, 30], km: [0, 1000], persons: [1, 10] } as const;

const clamp = (n: number, [lo, hi]: readonly [number, number]) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : lo);
const round1 = (n: number) => Math.round(n * 10) / 10;
const ceilToHalf = (n: number) => Math.max(0, Math.ceil(n * 2 - 1e-9) / 2);

export type VolumeBasis = { areaM2: number } | { rooms: number };

/** m³ range of a household from its living space, or from its number of rooms. */
export function volumeRange(basis: VolumeBasis): { lowM3: number; highM3: number } {
  const R = ESTIMATE_RULES;
  if ("areaM2" in basis) {
    const a = clamp(basis.areaM2, LIMITS.areaM2);
    return { lowM3: round1(a * R.m3PerM2.low), highM3: round1(a * R.m3PerM2.high) };
  }
  const r = clamp(basis.rooms, LIMITS.rooms);
  return { lowM3: R.m3Base.low + r * R.m3PerRoom.low, highM3: R.m3Base.high + r * R.m3PerRoom.high };
}

export type Floor = { floor: number; elevator: boolean };
export type MoveEstimateInput = { basis: VolumeBasis; from: Floor; to: Floor; km: number };
export type MoveEstimate = {
  lowM3: number;
  highM3: number;
  /** crew, vehicle and hours for the low and the high end */
  low: Totals;
  high: Totals;
  /** floors walked without a lift, both addresses together */
  stairFloors: number;
  driveHours: number;
  /** local: hourly range applies; long (> 100 km): rough guide only; far (> 300 km): no range */
  distance: "local" | "long" | "far";
  /** null for "far" moves */
  price: PriceGuide | null;
};

export function distanceClass(km: number): MoveEstimate["distance"] {
  const k = clamp(km, LIMITS.km);
  return k > ESTIMATE_RULES.noPriceKm ? "far" : k > ESTIMATE_RULES.longDistanceKm ? "long" : "local";
}

/** Crew, vehicle and hours for a volume, by the same rules as a scan (computeTotals), plus stairs and driving. */
export function totalsForVolume(volumeM3: number, stairFloors: number, driveHours: number): Totals {
  // one aggregate line, so helpers, vehicle and base hours come from computeTotals unchanged
  const base = computeTotals([
    { id: "estimate", room: "", name: "", category: "other", qty: 1, volumeM3, weightKg: 0, fragile: false, needsDisassembly: false },
  ]);
  const stairs = (volumeM3 * ESTIMATE_RULES.stairsPersonHoursPerM3PerFloor * stairFloors) / base.helpers;
  return { ...base, itemCount: 0, weightKg: 0, crewHours: ceilToHalf(base.crewHours + stairs + driveHours) };
}

export function moveEstimate(input: MoveEstimateInput): MoveEstimate {
  const { lowM3, highM3 } = volumeRange(input.basis);
  const floors = (f: Floor) => (f.elevator ? 0 : clamp(f.floor, LIMITS.floor));
  const stairFloors = floors(input.from) + floors(input.to);
  const km = clamp(input.km, LIMITS.km);
  const driveHours = ceilToHalf(km / ESTIMATE_RULES.driveKmh);
  const low = totalsForVolume(lowM3, stairFloors, driveHours);
  const high = totalsForVolume(highM3, stairFloors, driveHours);
  const distance = distanceClass(km);
  return {
    lowM3, highM3, low, high, stairFloors, driveHours, distance,
    price: distance === "far" ? null : { lowEur: priceGuideDE(low).lowEur, highEur: priceGuideDE(high).highEur, excludesTravel: true },
  };
}

/** Moving boxes for a household: Zimmer × 8 + Personen × 12. */
export function boxEstimate(rooms: number, persons: number): { boxes: number; fromRooms: number; fromPersons: number } {
  const fromRooms = clamp(rooms, LIMITS.rooms) * ESTIMATE_RULES.boxesPerRoom;
  const fromPersons = clamp(persons, LIMITS.persons) * ESTIMATE_RULES.boxesPerPerson;
  return { boxes: fromRooms + fromPersons, fromRooms, fromPersons };
}
