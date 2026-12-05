import { getDictionary } from "@/lib/i18n";
import { ConfigError } from "~/lib/config";
import { initialCountry, invalidFields, maskEmail, upcomingMonths, waitlistError } from "~/lib/waitlist";

const ok = { email: "a@b.de", country: "DE", plz: "10115", locale: "de" as const, consent: true };

test("invalidFields names the fields the web's WaitlistSchema rejects", () => {
  expect(invalidFields(ok)).toEqual(new Set());
  expect(invalidFields({ ...ok, email: "nope", consent: false })).toEqual(new Set(["email", "consent"]));
  expect(invalidFields({ ...ok, plz: "123" })).toEqual(new Set(["plz"]));
  expect(invalidFields({ ...ok, country: "AT", plz: "" })).toEqual(new Set());
});

test("upcomingMonths lists this month and the next eleven as YYYY-MM", () => {
  const m = upcomingMonths(new Date(2026, 11, 5));
  expect(m).toHaveLength(12);
  expect(m[0]).toEqual({ value: "2026-12", month: 11, year: 2026 });
  expect(m[1]).toEqual({ value: "2027-01", month: 0, year: 2027 });
});

test("initialCountry: Germany when the server priced the move, else the device region if offered", () => {
  expect(initialCountry(true, "AT")).toBe("DE");
  expect(initialCountry(false, "at")).toBe("AT");
  expect(initialCountry(false, "JP")).toBe("DE");
  expect(initialCountry(false, null)).toBe("DE");
});

test("waitlistError: a missing API URL gets the readable config text, anything else the generic one", () => {
  const t = getDictionary("de");
  expect(waitlistError(new ConfigError("EXPO_PUBLIC_API_URL is not set"), t)).toBe(t.app.failed.config);
  expect(waitlistError(new Error("network"), t)).toBe(t.errors.generic);
  expect(waitlistError(undefined, t)).toBe(t.errors.generic);
});

test("maskEmail keeps the first letter and the domain, so a typo in the domain is still visible", () => {
  expect(maskEmail("anna@example.de")).toBe("a…@example.de");
  expect(maskEmail(" Bo@mail.com ")).toBe("B…@mail.com");
  expect(maskEmail("x@y.de")).toBe("x…@y.de");
  expect(maskEmail("nope")).toBe("nope");
});
