import { ServiceError } from "@/server/scans/service";
import { roadKm } from "@/domain/geo";
import { computeQuote, type Quote } from "@/domain/quote";
import type { Item, Totals } from "@/domain/inventory";
import { z } from "zod";
import type { FirmRow, OfferRow, QuoteRequestRow, RequestDetails } from "@/server/store/types";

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
const BERLIN_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
/** Calendar date (YYYY-MM-DD) in Germany, where moves and windows are meant. */
export const todayIso = (now: Date) => BERLIN_DAY.format(now);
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

const Uuid = z.uuid();
/** Ids in paths are uuids; anything else is bad input (400), never a database error. */
export function requireId(id: string): string {
  if (!Uuid.safeParse(id).success) throw new ServiceError("invalid");
  return id;
}

/** A sent offer whose validity has run out. */
export const isExpired = (o: Pick<OfferRow, "status" | "validUntil">, now: Date) => o.status === "sent" && o.validUntil !== null && now > o.validUntil;

/**
 * Whether an offer can still lead to a booking: accepted, sent and still valid, or a draft the firm can still send
 * (within the 72 h an offer is valid, counted from the request).
 */
export function isLive(o: OfferRow, request: Pick<QuoteRequestRow, "createdAt">, now: Date): boolean {
  if (o.status === "accepted") return true;
  if (o.status === "sent") return !isExpired(o, now);
  if (o.status === "draft") return +now < +request.createdAt + OFFER_VALID_MS;
  return false;
}

/** The status a firm or customer should see: a sent offer past its validity reads as expired. */
export const shownStatus = (o: OfferRow, now: Date): OfferRow["status"] => (isExpired(o, now) ? "expired" : o.status);
