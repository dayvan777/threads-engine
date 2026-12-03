import { describe, expect, it } from "vitest";
import { ProviderInterestSchema, WaitlistSchema } from "@/domain/forms";

const wl = { email: "a@b.de", country: "DE", plz: "10115", locale: "de", consent: true };
const pr = { kind: "driver", name: "Max", email: "m@x.de", phone: "+49 170 1234567", plz: "10115", vehicle: "van_3_5t", consent: true };
const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => i.path.join("."));

describe("WaitlistSchema", () => {
  it("DE without PLZ → plz error", () => expect(paths(WaitlistSchema.safeParse({ ...wl, plz: undefined }))).toEqual(["plz"]));
  it("DE with a bad PLZ → plz error", () => expect(paths(WaitlistSchema.safeParse({ ...wl, plz: "1234" }))).toEqual(["plz"]));
  it("AT without PLZ → ok", () => expect(WaitlistSchema.safeParse({ ...wl, country: "AT", plz: undefined }).success).toBe(true));
  it("consent false → error", () => expect(paths(WaitlistSchema.safeParse({ ...wl, consent: false }))).toEqual(["consent"]));
  it("moveMonth must be YYYY-MM", () => {
    expect(WaitlistSchema.safeParse({ ...wl, moveMonth: "2027-02" }).success).toBe(true);
    expect(WaitlistSchema.safeParse({ ...wl, moveMonth: "Feb" }).success).toBe(false);
  });
});

describe("ProviderInterestSchema", () => {
  it("driver without vehicle → vehicle error", () =>
    expect(paths(ProviderInterestSchema.safeParse({ ...pr, vehicle: undefined }))).toEqual(["vehicle"]));
  it("helper without vehicle → ok, vehicle null", () => {
    const r = ProviderInterestSchema.safeParse({ ...pr, kind: "helper", vehicle: undefined });
    expect(r.success && r.data.vehicle).toBe(null);
  });
  it("consent false → error", () => expect(paths(ProviderInterestSchema.safeParse({ ...pr, consent: false }))).toEqual(["consent"]));
  it("phone must look like a phone", () => expect(paths(ProviderInterestSchema.safeParse({ ...pr, phone: "abc" }))).toEqual(["phone"]));
});
