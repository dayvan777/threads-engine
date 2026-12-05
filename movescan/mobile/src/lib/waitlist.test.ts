import { initialCountry, invalidFields, upcomingMonths } from "~/lib/waitlist";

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
