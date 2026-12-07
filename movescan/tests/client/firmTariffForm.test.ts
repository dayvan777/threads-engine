import { describe, expect, it } from "vitest";
import { DEFAULT_TARIFF } from "@/server/market/defaults";
import { formatRate, parseDecimal, parseTariffForm, tariffToForm, sameTariff } from "@/client/firm/tariffForm";

describe("parseDecimal", () => {
  it("reads German and plain decimals", () => {
    expect(parseDecimal("2,40")).toBe(2.4);
    expect(parseDecimal("2.40")).toBe(2.4);
    expect(parseDecimal(" 48 ")).toBe(48);
    expect(parseDecimal("1.234,5")).toBe(1234.5);
    expect(parseDecimal("1 234")).toBe(1234);
    expect(parseDecimal("0")).toBe(0);
  });
  it("rejects anything else", () => {
    for (const s of ["", " ", "abc", "-3", "2,4,0", "1e3", "2,345", "∞", "12€"]) expect(parseDecimal(s)).toBeNull();
  });
});

describe("tariff form", () => {
  it("round-trips the default tariff through German strings", () => {
    const form = tariffToForm(DEFAULT_TARIFF);
    expect(form).toMatchObject({ pricePerM3Eur: "48", pricePerKmEur: "2,40", floorSurchargePerM3Eur: "2,50", boxesOn: true, boxes: "40" });
    const r = parseTariffForm(form, DEFAULT_TARIFF);
    expect(r.errors).toEqual({});
    expect(sameTariff(r.tariff, DEFAULT_TARIFF)).toBe(true);
  });

  it("applies edits and keeps fields the form does not show", () => {
    const base = { ...DEFAULT_TARIFF, includedKm: 10, boxPriceEur: 3.5, includes: { montage: true, boxes: 40, parking: false } };
    const r = parseTariffForm({ ...tariffToForm(base), pricePerKmEur: "1,9", minimumPriceEur: "450" }, base);
    expect(r.errors).toEqual({});
    expect(r.tariff).toMatchObject({ pricePerKmEur: 1.9, minimumPriceEur: 450, includedKm: 10, boxPriceEur: 3.5 });
    expect(r.tariff.includes).toEqual({ montage: true, boxes: 40, parking: false });
    expect(sameTariff(r.tariff, base)).toBe(false);
  });

  it("a minimum price below 100 € is refused, as on the server", () => {
    const form = tariffToForm(DEFAULT_TARIFF);
    expect(parseTariffForm({ ...form, minimumPriceEur: "99" }, DEFAULT_TARIFF).errors).toEqual({ minimumPriceEur: "minimum" });
    expect(parseTariffForm({ ...form, minimumPriceEur: "0" }, DEFAULT_TARIFF).tariff.minimumPriceEur).toBe(DEFAULT_TARIFF.minimumPriceEur);
    expect(parseTariffForm({ ...form, minimumPriceEur: "100" }, DEFAULT_TARIFF).errors).toEqual({});
  });

  it("switching boxes off includes none; the count must be a whole number", () => {
    const form = tariffToForm(DEFAULT_TARIFF);
    expect(parseTariffForm({ ...form, boxesOn: false }, DEFAULT_TARIFF).tariff.includes.boxes).toBe(0);
    expect(parseTariffForm({ ...form, boxesOn: false, boxes: "abc" }, DEFAULT_TARIFF).errors).toEqual({});
    expect(parseTariffForm({ ...form, boxes: "2,5" }, DEFAULT_TARIFF).errors).toEqual({ boxes: "integer" });
  });

  it("reports invalid fields and keeps the last valid value for the live example", () => {
    const form = tariffToForm(DEFAULT_TARIFF);
    const r = parseTariffForm({ ...form, pricePerM3Eur: "0", pricePerKmEur: "x", parkingPermitEur: "" }, DEFAULT_TARIFF);
    expect(r.errors).toEqual({ pricePerM3Eur: "positive", pricePerKmEur: "number", parkingPermitEur: "number" });
    expect(r.tariff.pricePerM3Eur).toBe(48);
    expect(r.tariff.pricePerKmEur).toBe(2.4);
  });

  it("formats rates the German way", () => {
    expect(formatRate(2.4)).toBe("2,40");
    expect(formatRate(48)).toBe("48");
    expect(formatRate(1234.5)).toBe("1234,50");
  });
});
