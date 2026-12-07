import { z } from "zod";
import { roadKm } from "@/domain/geo";
import { ServiceError, tokenMatches } from "@/server/scans/service";
import type { BookingRow, OfferRow, QuoteRequestRow, ScanRow } from "@/server/store/types";
import { consentTextFor } from "@/domain/consent";
import { OFFER_VALID_MS, addDaysIso, firmQuote, isIsoDate, knownPlz, parseOrInvalid, toCents, todayIso, type OfferQuote } from "./common";
import type { MarketDeps } from "./types";

const Address = z.object({
  street: z.string().trim().min(3).max(120),
  plz: z.string().regex(/^\d{5}$/).refine(knownPlz),
  floor: z.number().int().min(0).max(30),
  elevator: z.boolean(),
  parkingPermit: z.boolean(),
});
const IsoDate = z.string().refine(isIsoDate);

export const QuoteRequestInputSchema = z.object({
  from: Address,
  to: Address,
  wantsBoxes: z.boolean(),
  window: z.object({ earliest: IsoDate, latest: IsoDate }),
  contact: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().regex(/^[0-9 +-]{6,30}$/),
    email: z.email().max(254),
  }),
  consent: z.literal(true),
  consentText: z.string().max(2000),
});

async function ownScanOf(deps: Pick<MarketDeps, "store">, scanId: string, editToken: string): Promise<ScanRow> {
  const scan = await deps.store.getScanById(scanId);
  if (!scan) throw new ServiceError("not_found");
  if (!tokenMatches(scan, editToken)) throw new ServiceError("forbidden");
  return scan;
}

async function ownRequest(deps: Pick<MarketDeps, "store">, requestId: string, editToken: string) {
  const request = await deps.store.getQuoteRequest(requestId);
  if (!request) throw new ServiceError("not_found");
  const scan = await ownScanOf(deps, request.scanId, editToken);
  return { request, scan };
}

export async function createQuoteRequest(
  deps: MarketDeps,
  input: { scanId: string; editToken: string; input: unknown },
): Promise<{ requestId: string; offersExpected: number }> {
  const scan = await ownScanOf(deps, input.scanId, input.editToken);
  const v = parseOrInvalid(QuoteRequestInputSchema.safeParse(input.input));
  if (v.consentText !== consentTextFor(scan.locale)) throw new ServiceError("invalid");
  const today = todayIso(deps.now());
  if (v.window.earliest < today || v.window.latest > addDaysIso(today, 365) || v.window.earliest > v.window.latest) {
    throw new ServiceError("invalid");
  }
  if (scan.status !== "done" || !scan.items || !scan.totals) throw new ServiceError("conflict");
  if ((await deps.store.listQuoteRequestsForScan(scan.id)).some((r) => r.status === "open")) throw new ServiceError("conflict");
  const fromToKm = roadKm(v.from.plz, v.to.plz);
  if (fromToKm === null) throw new ServiceError("invalid");

  const now = deps.now();
  const { street: fromStreet, plz: fromPlz, ...fromRest } = v.from;
  const { street: toStreet, plz: toPlz, ...toRest } = v.to;
  // The depot legs depend on the firm; every offer's quote carries its own. The request stores only the firm-independent leg.
  const details = {
    from: { ...fromRest, street: fromStreet, plz: fromPlz },
    to: { ...toRest, street: toStreet, plz: toPlz },
    depotToFromKm: 0, fromToKm, toToDepotKm: 0, wantsBoxes: v.wantsBoxes,
  };

  const request = await deps.store.insertQuoteRequest({
    scanId: scan.id, firmId: scan.firmId, details, moveWindow: v.window, contact: v.contact,
    consentText: v.consentText, consentAt: now,
  });

  const candidates = scan.firmId
    ? [await deps.store.getFirmById(scan.firmId)].filter((f) => f !== null)
    : (await deps.store.listFirmsForMatching()).filter((f) => {
        const km = roadKm(f.depotPlz, v.from.plz);
        return km !== null && km <= f.serviceRadiusKm;
      });
  const priced = candidates
    .map((firm) => ({ firm, quote: firmQuote(firm, { items: scan.items!, totals: scan.totals! }, details) }))
    .filter((c): c is { firm: typeof c.firm; quote: OfferQuote } => c.quote !== null)
    .sort((a, b) => a.quote.totalEur - b.quote.totalEur || +a.firm.createdAt - +b.firm.createdAt || a.firm.id.localeCompare(b.firm.id));
  const chosen = scan.firmId ? priced : priced.slice(0, 3);

  for (const { firm, quote } of chosen) {
    await deps.store.upsertOffer({
      requestId: request.id, firmId: firm.id, quote, totalCents: toCents(quote.totalEur), earliestDate: v.window.earliest,
      ...(firm.autoSend
        ? { status: "sent" as const, sentAt: now, validUntil: new Date(+now + OFFER_VALID_MS) }
        : { status: "draft" as const }),
    });
  }
  return { requestId: request.id, offersExpected: chosen.length };
}

export type PublicOffer = {
  id: string;
  firm: { name: string; city: string };
  status: "sent" | "accepted";
  quote: Omit<OfferQuote, "adjustedTotalEur">;
  /** true when the firm overrode the automatic total; `totalEur` is what counts */
  adjusted: boolean;
  totalEur: number;
  earliestDate: string | null;
  validUntil: string | null;
  expired: boolean;
  booking: { id: string; moveDate: string; status: BookingRow["status"] } | null;
};

export async function listOffers(deps: MarketDeps, input: { requestId: string; editToken: string }) {
  const { request } = await ownRequest(deps, input.requestId, input.editToken);
  const all = await deps.store.listOffersForRequest(request.id);
  const shown = all.filter((o): o is OfferRow & { status: "sent" | "accepted" } => o.status === "sent" || o.status === "accepted");
  const now = deps.now();
  const offers: PublicOffer[] = [];
  for (const o of shown) {
    const firm = await deps.store.getFirmById(o.firmId);
    if (!firm) continue;
    const booking = await deps.store.getBookingByOffer(o.id);
    const { adjustedTotalEur, ...quote } = o.quote as OfferQuote;
    offers.push({
      id: o.id,
      firm: { name: firm.name, city: firm.city },
      status: o.status,
      quote,
      adjusted: adjustedTotalEur !== undefined,
      totalEur: o.totalCents / 100,
      earliestDate: o.earliestDate,
      validUntil: o.validUntil ? o.validUntil.toISOString() : null,
      expired: o.status === "sent" && o.validUntil !== null && now > o.validUntil,
      booking: booking ? { id: booking.id, moveDate: booking.moveDate, status: booking.status } : null,
    });
  }
  offers.sort((a, b) => a.totalEur - b.totalEur);
  return {
    requestId: request.id,
    requestStatus: request.status,
    /** offers that were or still are in play (drafts of firms that have not answered yet included) */
    offersExpected: all.filter((o) => o.status === "draft" || o.status === "sent" || o.status === "accepted").length,
    offers,
  };
}

export async function bookOffer(
  deps: MarketDeps,
  input: { offerId: string; editToken: string; moveDate: string },
): Promise<BookingRow> {
  const offer = await deps.store.getOffer(input.offerId);
  if (!offer) throw new ServiceError("not_found");
  const { request } = await ownRequest(deps, offer.requestId, input.editToken);

  const existing = await deps.store.getBookingByOffer(offer.id);
  if (existing) return existing;

  if (!isIsoDate(input.moveDate)) throw new ServiceError("invalid");
  if (offer.status !== "sent") throw new ServiceError("conflict");
  if (request.status !== "open") throw new ServiceError("conflict");
  if (offer.validUntil && deps.now() > offer.validUntil) throw new ServiceError("conflict");
  if (input.moveDate < request.moveWindow.earliest || input.moveDate > request.moveWindow.latest) throw new ServiceError("invalid");
  if (input.moveDate < todayIso(deps.now()) || (offer.earliestDate && input.moveDate < offer.earliestDate)) throw new ServiceError("invalid");

  // The request's open -> booked transition is the lock: only one booking per request, whatever offer it is for.
  if (!(await deps.store.transitionQuoteRequest(request.id, "open", "booked"))) {
    const won = await deps.store.getBookingByOffer(offer.id);
    if (won) return won;
    throw new ServiceError("conflict");
  }
  let booking: BookingRow | null;
  try {
    booking = await deps.store.insertBooking({ offerId: offer.id, moveDate: input.moveDate });
  } catch (e) {
    await deps.store.transitionQuoteRequest(request.id, "booked", "open");
    throw e;
  }
  if (!booking) return (await deps.store.getBookingByOffer(offer.id)) ?? Promise.reject(new ServiceError("conflict"));
  await deps.store.updateOfferIfStatus(offer.id, ["sent"], { status: "accepted" });
  for (const o of await deps.store.listOffersForRequest(request.id)) {
    if (o.id !== offer.id) await deps.store.updateOfferIfStatus(o.id, ["draft", "sent"], { status: "declined" });
  }
  return booking;
}

export type { QuoteRequestRow };
