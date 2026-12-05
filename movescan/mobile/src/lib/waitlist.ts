import { COUNTRIES, WaitlistSchema, type WaitlistInput } from "@/domain/forms";

/** The form's values: consent is a checkbox, so it can be false until the schema accepts it. */
export type WaitlistDraft = Omit<WaitlistInput, "consent"> & { consent: boolean };

/** Fields the web's WaitlistSchema rejects for these values. */
export function invalidFields(values: WaitlistDraft): Set<string> {
  const r = WaitlistSchema.safeParse(values);
  return new Set(r.success ? [] : r.error.issues.map((i) => String(i.path[0])));
}

/** This month and the next eleven, as the YYYY-MM values `moveMonth` takes. */
export function upcomingMonths(now: Date, count = 12) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const month = d.getMonth();
    return { value: `${d.getFullYear()}-${String(month + 1).padStart(2, "0")}`, month, year: d.getFullYear() };
  });
}

/** Germany when the server priced the move (it does that for DE only), else the device region if we list it. */
export function initialCountry(priced: boolean, region: string | null | undefined): string {
  if (priced) return "DE";
  const r = region?.toUpperCase();
  return r && (COUNTRIES as readonly string[]).includes(r) ? r : "DE";
}
