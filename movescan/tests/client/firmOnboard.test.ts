import { describe, expect, it } from "vitest";
import { validateStart } from "@/client/firm/onboard";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary("de").firma.start;
const ok = { name: "Umzüge Nord", legalName: "Umzüge Nord GmbH", city: "Berlin", depotPlz: "13187", serviceRadiusKm: "40" };

describe("onboarding form", () => {
  it("accepts a complete firm", () => expect(validateStart(ok, t)).toEqual({}));
  it("flags short names, bad PLZ and radius out of range", () => {
    expect(validateStart({ ...ok, name: " A ", depotPlz: "1318", serviceRadiusKm: "200" }, t)).toEqual({
      name: t.errors.name, depotPlz: t.errors.plz, serviceRadiusKm: t.errors.radius,
    });
    expect(validateStart({ ...ok, serviceRadiusKm: "" }, t).serviceRadiusKm).toBe(t.errors.radius);
    expect(validateStart({ ...ok, serviceRadiusKm: "12.5" }, t).serviceRadiusKm).toBe(t.errors.radius);
  });
});
