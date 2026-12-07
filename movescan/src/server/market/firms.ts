import { z } from "zod";
import { TariffSchema, type Tariff } from "@/domain/quote";
import { ServiceError } from "@/server/scans/service";
import type { FirmRow } from "@/server/store/types";
import { DEFAULT_TARIFF } from "./defaults";
import { knownPlz, parseOrInvalid, requireId, todayIso } from "./common";
import type { MarketDeps } from "./types";

type StoreDeps = Pick<MarketDeps, "store">;

/** The firm of a signed-in user. No session → unauthorized, signed in without a firm → forbidden. */
export async function requireFirm(deps: StoreDeps, userId: string | null): Promise<FirmRow> {
  if (!userId) throw new ServiceError("unauthorized");
  const firm = await deps.store.getFirmByOwner(userId);
  if (!firm) throw new ServiceError("forbidden");
  return firm;
}

const Radius = z.number().int().min(5).max(150);
export const CANCELLATION_TERMS_MAX = 500;
/** Optional, in the firm's own words; empty means none (the booking sheet then says the firm sends them). */
const CancellationTerms = z
  .string()
  .trim()
  .max(CANCELLATION_TERMS_MAX)
  .transform((s) => (s === "" ? null : s));
const OnboardSchema = z.object({
  name: z.string().trim().min(2).max(80),
  legalName: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  depotPlz: z.string().regex(/^\d{5}$/).refine(knownPlz),
  serviceRadiusKm: Radius,
  cancellationTerms: CancellationTerms.optional(),
});

/** A firm's tariff: the domain schema plus a floor for the minimum price, so nobody tops the ranking by dumping prices. */
export const MIN_MINIMUM_PRICE_EUR = 100;
export const FirmTariffSchema = TariffSchema.extend({ minimumPriceEur: z.number().finite().min(MIN_MINIMUM_PRICE_EUR) });

const SLUG_MAX = 40;
const SLUG_MIN = 3;

/** URL slug of a firm name: 3 to 40 of a-z, 0-9 and "-", like the table's check. */
export function slugify(name: string): string {
  let s = name
    .toLowerCase()
    .replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX).replace(/-+$/, "");
  if (s.length < SLUG_MIN) s = s ? `${s}-firma` : "firma";
  return s;
}

/** The n-th candidate slug: the base, then base-2, base-3 …, the base shortened so the suffix still fits. */
export function slugCandidate(base: string, n: number): string {
  if (n === 1) return base;
  const suffix = `-${n}`;
  return `${base.slice(0, SLUG_MAX - suffix.length).replace(/-+$/, "")}${suffix}`;
}

export async function onboardFirm(deps: StoreDeps, userId: string, input: unknown): Promise<FirmRow> {
  const v = parseOrInvalid(OnboardSchema.safeParse(input));
  if (await deps.store.getFirmByOwner(userId)) throw new ServiceError("conflict");
  const base = slugify(v.name);
  for (let n = 1; n <= 50; n++) {
    const slug = slugCandidate(base, n);
    if (await deps.store.getFirmBySlug(slug)) continue;
    try {
      return await deps.store.insertFirm({
        slug, name: v.name, legalName: v.legalName, city: v.city, depotPlz: v.depotPlz, serviceRadiusKm: v.serviceRadiusKm,
        tariff: structuredClone(DEFAULT_TARIFF), autoSend: true, ownerUserId: userId, cancellationTerms: v.cancellationTerms ?? null,
        // a new firm waits for an admin before it gets requests or a public page
        approvedAt: null,
      });
    } catch (e) {
      // lost a race for the slug: the next suffix; a duplicate owner means a parallel onboarding
      if (await deps.store.getFirmByOwner(userId)) throw new ServiceError("conflict");
      if (n === 50) throw e;
    }
  }
  throw new ServiceError("conflict");
}

export async function updateTariff(deps: StoreDeps, firm: FirmRow, tariff: unknown): Promise<Tariff> {
  const t = parseOrInvalid(FirmTariffSchema.safeParse(tariff));
  await deps.store.updateFirm(firm.id, { tariff: t });
  return t;
}

const SettingsSchema = z
  .object({ autoSend: z.boolean().optional(), serviceRadiusKm: Radius.optional(), cancellationTerms: CancellationTerms.optional() })
  .refine((s) => s.autoSend !== undefined || s.serviceRadiusKm !== undefined || s.cancellationTerms !== undefined);

export async function updateFirmSettings(deps: StoreDeps, firm: FirmRow, input: unknown) {
  const s = parseOrInvalid(SettingsSchema.safeParse(input));
  await deps.store.updateFirm(firm.id, {
    ...(s.autoSend !== undefined ? { autoSend: s.autoSend } : {}),
    ...(s.serviceRadiusKm !== undefined ? { serviceRadiusKm: s.serviceRadiusKm } : {}),
    ...(s.cancellationTerms !== undefined ? { cancellationTerms: s.cancellationTerms } : {}),
  });
  return {
    autoSend: s.autoSend ?? firm.autoSend,
    serviceRadiusKm: s.serviceRadiusKm ?? firm.serviceRadiusKm,
    cancellationTerms: s.cancellationTerms !== undefined ? s.cancellationTerms : firm.cancellationTerms,
  };
}

/* ---------- Approval (admin) ---------- */

export type PendingFirm = {
  id: string; name: string; legalName: string; city: string; depotPlz: string; serviceRadiusKm: number;
  pricePerM3Eur: number; minimumPriceEur: number; createdAt: string;
};

/** Firms waiting for approval, oldest first, with what an admin checks before approving. */
export async function pendingFirms(deps: StoreDeps): Promise<PendingFirm[]> {
  return (await deps.store.listPendingFirms()).map((f) => ({
    id: f.id, name: f.name, legalName: f.legalName, city: f.city, depotPlz: f.depotPlz, serviceRadiusKm: f.serviceRadiusKm,
    pricePerM3Eur: f.tariff.pricePerM3Eur, minimumPriceEur: f.tariff.minimumPriceEur, createdAt: f.createdAt.toISOString(),
  }));
}

/** Approves a firm (idempotent). The caller has checked that an admin is signed in. */
export async function approveFirm(deps: Pick<MarketDeps, "store" | "now">, firmId: string): Promise<{ ok: true }> {
  requireId(firmId);
  if (await deps.store.approveFirm(firmId, deps.now())) return { ok: true };
  if (!(await deps.store.getFirmById(firmId))) throw new ServiceError("not_found");
  return { ok: true };
}

/** UTC instant of 00:00 in Berlin on the given calendar date (YYYY-MM-DD). */
export function berlinMidnight(isoDate: string): Date {
  const utc = new Date(`${isoDate}T00:00:00Z`);
  const wall = new Date(utc.toLocaleString("en-US", { timeZone: "Europe/Berlin" }));
  const asUtc = new Date(utc.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(+utc - (+wall - +asUtc));
}

/** Scans started from the firm's customer link in the current calendar month (Berlin). */
export async function linkScansThisMonth(deps: Pick<MarketDeps, "store" | "now">, firm: FirmRow): Promise<number> {
  const today = todayIso(deps.now());
  return deps.store.countScansSince({ firmId: firm.id }, berlinMidnight(`${today.slice(0, 7)}-01`));
}
