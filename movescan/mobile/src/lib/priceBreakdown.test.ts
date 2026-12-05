import { sampleInventory } from "@/content/sampleInventory";
import { DEFAULT_COEFFICIENTS, DEFAULT_RATES, computeTotals, priceGuideDE } from "@/domain/totals";
import { priceBreakdown } from "~/lib/priceBreakdown";

test("the sample flat: helpers and van rows add up to the price guide", () => {
  const t = computeTotals(sampleInventory("de"));
  const b = priceBreakdown(t);
  const guide = priceGuideDE(t);
  expect(b.helpers).toBe(t.helpers);
  expect(b.hours).toBe(t.crewHours);
  expect(b.rateLow).toBe(DEFAULT_RATES.helperHourLowEur);
  expect(b.rateHigh).toBe(DEFAULT_RATES.helperHourHighEur);
  expect(b.vehicle).toEqual({ vehicle: "van_3_5t", count: 1, low: 60, high: 120 });
  expect(b.labour.low + b.vehicle!.low).toBe(guide.lowEur);
  expect(b.labour.high + b.vehicle!.high).toBe(guide.highEur);
  expect(b.total).toEqual({ low: guide.lowEur, high: guide.highEur });
  expect(b.labour).toEqual({ low: 370, high: 580 });
});

test("two trucks are two vehicle days", () => {
  const items = Array.from({ length: 4 }, (_, i) => ({
    id: `${i}`, room: "r", name: "n", category: "other" as const, qty: 1, volumeM3: 12, weightKg: 10, fragile: false, needsDisassembly: false,
  }));
  const t = computeTotals(items);
  expect(t.vehicleCount).toBe(2);
  const b = priceBreakdown(t);
  const day = DEFAULT_RATES.vehicleDayEur.truck_7_5t;
  expect(b.vehicle).toEqual({ vehicle: "truck_7_5t", count: 2, low: day.low * 2, high: day.high * 2 });
  expect(b.labour.low + b.vehicle!.low).toBe(priceGuideDE(t).lowEur);
});

test("a car costs no vehicle day, so there is no vehicle row", () => {
  const t = computeTotals([{ id: "a", room: "r", name: "n", category: "box", qty: 3, volumeM3: 0.06, weightKg: 10, fragile: false, needsDisassembly: false }]);
  const b = priceBreakdown(t);
  expect(b.vehicle).toBeNull();
  expect(b.labour).toEqual(b.total);
});

test("it carries the coefficients behind the hours", () => {
  const b = priceBreakdown(computeTotals(sampleInventory("de")));
  expect(b.personHoursPerM3).toBe(DEFAULT_COEFFICIENTS.personHoursPerM3);
  expect(b.heavyItemKg).toBe(DEFAULT_COEFFICIENTS.heavyItemKg);
  expect(b.personHoursPerHeavyUnit).toBe(DEFAULT_COEFFICIENTS.personHoursPerHeavyUnit);
});
