import { z } from "zod";

/** Countries offered in the waitlist and result country pickers. */
export const COUNTRIES = ["DE", "AT", "CH", "NL", "BE", "PL", "FR", "GB", "US"] as const;

export const PLZ = /^\d{5}$/;
export const PHONE = /^\+?[0-9 ]{7,20}$/;
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const WaitlistSchema = z
  .object({
    email,
    country: z.string().regex(/^[A-Z]{2}$/),
    plz: z.string().trim().optional(),
    moveMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
    locale: z.enum(["de", "en"]),
    consent: z.literal(true),
    scanId: z.uuid().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.country === "DE" && !PLZ.test(v.plz ?? "")) ctx.addIssue({ code: "custom", path: ["plz"], message: "plz" });
  })
  .transform((v) => ({ ...v, plz: v.plz && PLZ.test(v.plz) ? v.plz : null }));
export type WaitlistInput = z.input<typeof WaitlistSchema>;

export const PROVIDER_VEHICLES = ["car", "van_3_5t", "truck_7_5t", "truck_over_7_5t"] as const;

export const ProviderInterestSchema = z
  .object({
    kind: z.enum(["helper", "driver", "company"]),
    name: z.string().trim().min(1).max(80),
    email,
    phone: z.string().trim().regex(PHONE),
    plz: z.string().trim().regex(PLZ),
    vehicle: z.enum(PROVIDER_VEHICLES).optional(),
    consent: z.literal(true),
  })
  .superRefine((v, ctx) => {
    if (v.kind !== "helper" && !v.vehicle) ctx.addIssue({ code: "custom", path: ["vehicle"], message: "vehicle" });
  })
  .transform((v) => ({ ...v, vehicle: v.kind === "helper" ? null : (v.vehicle ?? null) }));
export type ProviderInput = z.input<typeof ProviderInterestSchema>;
