import { z } from "zod";
import { TariffSchema, type Tariff } from "@/domain/quote";
import { ServiceError } from "@/server/scans/service";
import type { FirmRow } from "@/server/store/types";
import { DEFAULT_TARIFF } from "./defaults";
import { knownPlz, parseOrInvalid, todayIso } from "./common";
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
const OnboardSchema = z.object({
  name: z.string().trim().min(2).max(80),
  legalName: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  depotPlz: z.string().regex(/^\d{5}$/).refine(knownPlz),
  serviceRadiusKm: Radius,
});

export function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 40).replace(/-+$/, "");
  return s || "firma";
}

export async function onboardFirm(deps: StoreDeps, userId: string, input: unknown): Promise<FirmRow> {
  const v = parseOrInvalid(OnboardSchema.safeParse(input));
  if (await deps.store.getFirmByOwner(userId)) throw new ServiceError("conflict");
  const base = slugify(v.name);
  for (let n = 1; n <= 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (await deps.store.getFirmBySlug(slug)) continue;
    try {
      return await deps.store.insertFirm({
        slug, name: v.name, legalName: v.legalName, city: v.city, depotPlz: v.depotPlz, serviceRadiusKm: v.serviceRadiusKm,
        tariff: structuredClone(DEFAULT_TARIFF), autoSend: true, ownerUserId: userId,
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
  const t = parseOrInvalid(TariffSchema.safeParse(tariff));
  await deps.store.updateFirm(firm.id, { tariff: t });
  return t;
}

const SettingsSchema = z
  .object({ autoSend: z.boolean().optional(), serviceRadiusKm: Radius.optional() })
  .refine((s) => s.autoSend !== undefined || s.serviceRadiusKm !== undefined);

export async function updateFirmSettings(deps: StoreDeps, firm: FirmRow, input: unknown) {
  const s = parseOrInvalid(SettingsSchema.safeParse(input));
  await deps.store.updateFirm(firm.id, {
    ...(s.autoSend !== undefined ? { autoSend: s.autoSend } : {}),
    ...(s.serviceRadiusKm !== undefined ? { serviceRadiusKm: s.serviceRadiusKm } : {}),
  });
  return { autoSend: s.autoSend ?? firm.autoSend, serviceRadiusKm: s.serviceRadiusKm ?? firm.serviceRadiusKm };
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
