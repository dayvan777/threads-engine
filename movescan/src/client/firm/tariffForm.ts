import type { Tariff } from "@/domain/quote";

/** The tariff fields the dashboard edits; the rest of the tariff (included km, box price, montage/parking included) is kept. */
export const RATE_FIELDS = [
  "pricePerM3Eur", "pricePerKmEur", "floorSurchargePerM3Eur", "disassemblyPerItemEur", "parkingPermitEur", "minimumPriceEur",
] as const;
export type RateField = (typeof RATE_FIELDS)[number];
export type TariffForm = Record<RateField, string> & { boxesOn: boolean; boxes: string };
export type TariffFormError = "number" | "positive" | "integer" | "minimum";

/** The lowest minimum price a firm can set (the server refuses less). */
export const MIN_MINIMUM_PRICE_EUR = 100;
export type TariffFormErrors = Partial<Record<RateField | "boxes", TariffFormError>>;

/** "2,40", "2.40", "1.234,5", "1 234" → number; null for anything that is not a plain non-negative amount (max. 2 decimals). */
export function parseDecimal(raw: string): number | null {
  let s = raw.trim().replace(/[\s ]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Whole euros without decimals, everything else with two: 48 → "48", 2.4 → "2,40". */
export const formatRate = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));

export function tariffToForm(t: Tariff): TariffForm {
  const f = Object.fromEntries(RATE_FIELDS.map((k) => [k, formatRate(t[k])])) as Record<RateField, string>;
  return { ...f, boxesOn: t.includes.boxes > 0, boxes: String(t.includes.boxes > 0 ? t.includes.boxes : 40) };
}

/**
 * Validates the form against `base`. `tariff` always holds a usable tariff: invalid fields keep the base value,
 * so the live example never jumps to nonsense while someone is typing.
 */
export function parseTariffForm(form: TariffForm, base: Tariff): { tariff: Tariff; errors: TariffFormErrors } {
  const errors: TariffFormErrors = {};
  const next: Tariff = structuredClone(base);
  for (const k of RATE_FIELDS) {
    const n = parseDecimal(form[k]);
    if (n === null) errors[k] = "number";
    else if (k === "pricePerM3Eur" && n <= 0) errors[k] = "positive";
    else if (k === "minimumPriceEur" && n < MIN_MINIMUM_PRICE_EUR) errors[k] = "minimum";
    else next[k] = n;
  }
  if (!form.boxesOn) next.includes = { ...next.includes, boxes: 0 };
  else {
    const n = parseDecimal(form.boxes);
    if (n === null || !Number.isInteger(n)) errors.boxes = n === null ? "number" : "integer";
    else next.includes = { ...next.includes, boxes: n };
  }
  return { tariff: next, errors };
}

export function sameTariff(a: Tariff, b: Tariff): boolean {
  return RATE_FIELDS.every((k) => a[k] === b[k]) && a.includedKm === b.includedKm && a.boxPriceEur === b.boxPriceEur &&
    a.includes.boxes === b.includes.boxes && a.includes.montage === b.includes.montage && a.includes.parking === b.includes.parking;
}
