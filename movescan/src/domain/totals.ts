import type { Item, PriceGuide, Totals, Vehicle } from "./inventory";

/** Starting coefficients — tune with real data. */
export const DEFAULT_COEFFICIENTS = {
  carMaxM3: 1.5,
  vanMaxM3: 16,
  truckCapacityM3: 38,
  helperSteps: [
    { maxM3: 1.5, helpers: 1 },
    { maxM3: 10, helpers: 2 },
    { maxM3: 25, helpers: 3 },
  ],
  maxHelpers: 4,
  personHoursPerM3: 0.8,
  heavyItemKg: 60,
  personHoursPerHeavyUnit: 0.25,
};
export type TotalsCoefficients = typeof DEFAULT_COEFFICIENTS;

export const DEFAULT_RATES = {
  helperHourLowEur: 35,
  helperHourHighEur: 55,
  vehicleDayEur: {
    car: { low: 0, high: 0 },
    van_3_5t: { low: 60, high: 120 },
    truck_7_5t: { low: 150, high: 250 },
  } satisfies Record<Vehicle, { low: number; high: number }>,
};
export type PriceRates = typeof DEFAULT_RATES;

const round1 = (n: number) => Math.round(n * 10) / 10;
const ceilToHalf = (n: number) => Math.ceil(n * 2 - 1e-9) / 2;
const round10 = (n: number) => Math.round(n / 10) * 10;

export function computeTotals(items: Item[], c: TotalsCoefficients = DEFAULT_COEFFICIENTS): Totals {
  let volume = 0, weight = 0, boxes = 0, count = 0, heavyUnits = 0;
  for (const it of items) {
    volume += it.qty * it.volumeM3;
    weight += it.qty * it.weightKg;
    count += it.qty;
    if (it.category === "box") boxes += it.qty;
    if (it.weightKg > c.heavyItemKg) heavyUnits += it.qty;
  }
  const volumeM3 = round1(volume);

  let vehicle: Vehicle = "car";
  let vehicleCount = 1;
  if (volumeM3 > c.vanMaxM3) {
    vehicle = "truck_7_5t";
    vehicleCount = Math.ceil(volumeM3 / c.truckCapacityM3);
  } else if (volumeM3 > c.carMaxM3) {
    vehicle = "van_3_5t";
  }

  const helpers = c.helperSteps.find((s) => volumeM3 <= s.maxM3)?.helpers ?? c.maxHelpers;
  const personHours = volumeM3 * c.personHoursPerM3 + heavyUnits * c.personHoursPerHeavyUnit;
  const crewHours = Math.max(1, ceilToHalf(personHours / helpers));

  return {
    itemCount: count,
    volumeM3,
    weightKg: Math.round(weight),
    boxes,
    vehicle,
    vehicleCount,
    helpers,
    crewHours,
  };
}

export function priceGuideDE(t: Totals, r: PriceRates = DEFAULT_RATES): PriceGuide {
  const labour = t.crewHours * t.helpers;
  const day = r.vehicleDayEur[t.vehicle];
  return {
    lowEur: round10(labour * r.helperHourLowEur + day.low * t.vehicleCount),
    highEur: round10(labour * r.helperHourHighEur + day.high * t.vehicleCount),
    excludesTravel: true,
  };
}

/** Load space of the suggested vehicle(s) in m³ (all trucks together when several are needed). */
export function vehicleCapacityM3(t: Pick<Totals, "vehicle" | "vehicleCount">, c: TotalsCoefficients = DEFAULT_COEFFICIENTS): number {
  return t.vehicle === "car" ? c.carMaxM3 : t.vehicle === "van_3_5t" ? c.vanMaxM3 : c.truckCapacityM3 * t.vehicleCount;
}

/** How full the suggested vehicle(s) get, 0–100. */
export function loadPercent(t: Totals, c: TotalsCoefficients = DEFAULT_COEFFICIENTS): number {
  return Math.min(100, Math.round((t.volumeM3 / vehicleCapacityM3(t, c)) * 100));
}
