import { ServiceError } from "@/server/scans/service";
import { roadKm } from "@/domain/geo";
import { computeQuote, type Quote } from "@/domain/quote";
import type { Item, Totals } from "@/domain/inventory";
import type { FirmRow, RequestDetails } from "@/server/store/types";

export const OFFER_VALID_MS = 72 * 3_600_000;
const DAY_MS = 86_400_000;

/** A quote as stored on an offer; `adjustedTotalEur` is set when the firm overrode the automatic total. */
export type OfferQuote = Quote & { adjustedTotalEur?: number };

export const knownPlz = (plz: string) => roadKm(plz, plz) !== null;

export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
export const todayIso = (now: Date) => now.toISOString().slice(0, 10);
export const addDaysIso = (iso: string, days: number) => new Date(+new Date(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

export function parseOrInvalid<T>(r: { success: true; data: T } | { success: false }): T {
  if (!r.success) throw new ServiceError("invalid");
  return r.data;
}

/** The firm's own quote: distances depot→from and to→depot are the firm's, from→to is the request's. null if a PLZ is unknown. */
export function firmQuote(firm: FirmRow, scan: { items: Item[]; totals: Totals }, details: RequestDetails): OfferQuote | null {
  const depotToFromKm = roadKm(firm.depotPlz, details.from.plz);
  const toToDepotKm = roadKm(details.to.plz, firm.depotPlz);
  if (depotToFromKm === null || toToDepotKm === null) return null;
  return computeQuote({ items: scan.items, totals: scan.totals, details: { ...details, depotToFromKm, toToDepotKm }, tariff: firm.tariff });
}

export const toCents = (eur: number) => Math.round(eur * 100);
