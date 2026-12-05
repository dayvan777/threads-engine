import type { Totals, Vehicle } from "@/domain/inventory";
import { DEFAULT_COEFFICIENTS, DEFAULT_RATES, priceGuideDE, type PriceRates, type TotalsCoefficients } from "@/domain/totals";

type Range = { low: number; high: number };

export type PriceBreakdown = {
  helpers: number;
  hours: number;
  rateLow: number;
  rateHigh: number;
  labour: Range;
  /** Vehicle days; null when the vehicle costs nothing (a car). */
  vehicle: (Range & { vehicle: Vehicle; count: number }) | null;
  total: Range;
  personHoursPerM3: number;
  heavyItemKg: number;
  personHoursPerHeavyUnit: number;
};

/**
 * The "So rechnen wir" table: helpers × hours × hourly rate, plus vehicle days, adding up to `priceGuideDE`.
 * The guide rounds its sum to 10 €, so the labour row is the total minus the vehicle days (whole tens already):
 * the rows always add up to the figure on the result.
 */
export function priceBreakdown(t: Totals, r: PriceRates = DEFAULT_RATES, c: TotalsCoefficients = DEFAULT_COEFFICIENTS): PriceBreakdown {
  const guide = priceGuideDE(t, r);
  const day = r.vehicleDayEur[t.vehicle];
  const vehicle = day.high > 0 ? { vehicle: t.vehicle, count: t.vehicleCount, low: day.low * t.vehicleCount, high: day.high * t.vehicleCount } : null;
  return {
    helpers: t.helpers,
    hours: t.crewHours,
    rateLow: r.helperHourLowEur,
    rateHigh: r.helperHourHighEur,
    labour: { low: guide.lowEur - (vehicle?.low ?? 0), high: guide.highEur - (vehicle?.high ?? 0) },
    vehicle,
    total: { low: guide.lowEur, high: guide.highEur },
    personHoursPerM3: c.personHoursPerM3,
    heavyItemKg: c.heavyItemKg,
    personHoursPerHeavyUnit: c.personHoursPerHeavyUnit,
  };
}
