import { z } from "zod";
import { roadKm } from "@/domain/geo";
import { ServiceError, tokenMatches } from "@/server/scans/service";
import type { BookingRow, FirmRow, OfferRow, QuoteRequestRow, RequestDetails, ScanRow } from "@/server/store/types";
import { consentTextFor } from "@/domain/consent";
import {
  OFFER_VALID_MS, addDaysIso, firmQuote, isExpired, isIsoDate, isLive, knownPlz, parseOrInvalid, requireId, toCents, todayIso, type OfferQuote,
} from "./common";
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
  const scan = await deps.store.getScanById(requireId(scanId));
  if (!scan) throw new ServiceError("not_found");
  if (!tokenMatches(scan, editToken)) throw new ServiceError("forbidden");
  return scan;
}

async function ownRequest(deps: Pick<MarketDeps, "store">, requestId: string, editToken: string) {
  const request = await deps.store.getQuoteRequest(requireId(requestId));
  if (!request) throw new ServiceError("not_found");
  const scan = await ownScanOf(deps, request.scanId, editToken);
  return { request, scan };
}

/**
 * Ends a request that is open (or already closed): open → closed, offers still in play expire, and contact and streets
 * are blanked, so no firm sees them any more. A booked request is not closed this way (conflict).
 */
export async function closeQuoteRequest(deps: Pick<MarketDeps, "store" | "now">, request: QuoteRequestRow): Promise<void> {
  if (request.status === "booked") throw new ServiceError("conflict");
  if (request.status === "open" && !(await deps.store.transitionQuoteRequest(request.id, "open", "closed"))) {
    // someone else moved it meanwhile: fine if it is closed now, a conflict if it was booked
    if ((await deps.store.getQuoteRequest(request.id))?.status !== "closed") throw new ServiceError("conflict");
  }
  for (const o of await deps.store.listOffersForRequest(request.id)) {
    if (o.status === "draft" || o.status === "sent") await deps.store.updateOfferIfStatus(o.id, ["draft", "sent"], { status: "expired" });
  }
  await deps.store.redactQuoteRequest(request.id, deps.now());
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
  const fromToKm = roadKm(v.from.plz, v.to.plz);
  if (fromToKm === null) throw new ServiceError("invalid");

  const now = deps.now();
  // An open request blocks a new one while it can still lead to a booking; one whose offers all expired or were
  // declined is closed first, so the customer can ask again (with new dates or addresses).
  const open = (await deps.store.listQuoteRequestsForScan(scan.id)).find((r) => r.status === "open");
  if (open) {
    if ((await deps.store.listOffersForRequest(open.id)).some((o) => isLive(o, open, now))) throw new ServiceError("conflict");
    await closeQuoteRequest(deps, open);
  }

  const { street: fromStreet, plz: fromPlz, ...fromRest } = v.from;
  const { street: toStreet, plz: toPlz, ...toRest } = v.to;
  // The depot legs depend on the firm; every offer's quote carries its own. The request stores only the firm-independent leg.
  const details: RequestDetails = {
    from: { ...fromRest, street: fromStreet, plz: fromPlz },
    to: { ...toRest, street: toStreet, plz: toPlz },
    depotToFromKm: 0, fromToKm, toToDepotKm: 0, wantsBoxes: v.wantsBoxes,
  };
  // The inventory as sent: every offer prices it, later edits of the scan do not change what was offered.
  const inventory = { items: scan.items, totals: scan.totals };

  let request: QuoteRequestRow;
  try {
    request = await deps.store.insertQuoteRequest({
      scanId: scan.id, firmId: scan.firmId, details, moveWindow: v.window, contact: v.contact, inventory,
      consentText: v.consentText, consentAt: now,
    });
  } catch (e) {
    // one open request per scan: a parallel submit won
    if ((await deps.store.listQuoteRequestsForScan(scan.id)).some((r) => r.status === "open")) throw new ServiceError("conflict");
    throw e;
  }

  // Only approved firms: the link firm (approved when the link was used) or the approved firms around the from PLZ.
  const candidates = scan.firmId
    ? [await deps.store.getFirmById(scan.firmId)].filter((f): f is FirmRow => f !== null && f.approvedAt !== null)
    : (await deps.store.listFirmsForMatching()).filter((f) => {
        const km = roadKm(f.depotPlz, v.from.plz);
        return f.approvedAt !== null && km !== null && km <= f.serviceRadiusKm;
      });
  const priced = candidates
    .map((firm) => ({ firm, quote: firmQuote(firm, inventory, details) }))
    .filter((c): c is { firm: typeof c.firm; quote: OfferQuote } => c.quote !== null)
    .sort((a, b) => a.quote.totalEur - b.quote.totalEur || +a.firm.createdAt - +b.firm.createdAt || a.firm.id.localeCompare(b.firm.id));
  const chosen = scan.firmId ? priced : priced.slice(0, 3);

  if (chosen.length === 0) {
    // nobody to ask: the request ends right away and keeps no contact data
    await closeQuoteRequest(deps, request);
    return { requestId: request.id, offersExpected: 0 };
  }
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

export type RequestSummary = {
  id: string;
  status: QuoteRequestRow["status"];
  createdAt: string;
  /** offers that were or still are in play */
  offersExpected: number;
  /** contact and streets were removed (withdrawn or closed) */
  redacted: boolean;
  from: RequestDetails["from"];
  to: RequestDetails["to"];
  window: QuoteRequestRow["moveWindow"];
  wantsBoxes: boolean;
};

/** The scan's newest request, for a device that lost track of it (other browser, cleared storage, reinstall). */
export async function latestQuoteRequest(
  deps: Pick<MarketDeps, "store">,
  input: { scanId: string; editToken: string },
): Promise<{ request: RequestSummary | null }> {
  const scan = await ownScanOf(deps, input.scanId, input.editToken);
  const r = (await deps.store.listQuoteRequestsForScan(scan.id))[0];
  if (!r) return { request: null };
  const offers = await deps.store.listOffersForRequest(r.id);
  return {
    request: {
      id: r.id, status: r.status, createdAt: r.createdAt.toISOString(),
      offersExpected: offers.filter((o) => o.status === "draft" || o.status === "sent" || o.status === "accepted").length,
      redacted: r.redactedAt !== null, from: r.details.from, to: r.details.to, window: r.moveWindow, wantsBoxes: r.details.wantsBoxes,
    },
  };
}

/** The customer withdraws the request (and with it the consent): it is closed and its contact and streets removed. */
export async function withdrawQuoteRequest(
  deps: Pick<MarketDeps, "store" | "now">,
  input: { requestId: string; editToken: string },
): Promise<{ ok: true }> {
  const { request } = await ownRequest(deps, input.requestId, input.editToken);
  // a booking is between the customer and the firm now; cancelling it goes through the firm
  if (request.status === "booked") throw new ServiceError("conflict");
  await closeQuoteRequest(deps, request);
  return { ok: true };
}

export type PublicOffer = {
  id: string;
  firm: { name: string; city: string; cancellationTerms: string | null };
  status: "sent" | "accepted";
  quote: Omit<OfferQuote, "adjustedTotalEur">;
  /** true when the firm overrode the automatic total; `totalEur` is what counts */
  adjusted: boolean;
  totalEur: number;
  /** the total in cents, sent back with a booking: the price the customer saw */
  totalCents: number;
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
      firm: { name: firm.name, city: firm.city, cancellationTerms: firm.cancellationTerms },
      status: o.status,
      quote,
      adjusted: adjustedTotalEur !== undefined,
      totalEur: o.totalCents / 100,
      totalCents: o.totalCents,
      earliestDate: o.earliestDate,
      validUntil: o.validUntil ? o.validUntil.toISOString() : null,
      expired: isExpired(o, now),
      booking: booking ? { id: booking.id, moveDate: booking.moveDate, status: booking.status } : null,
    });
  }
  offers.sort((a, b) => a.totalEur - b.totalEur);
  return {
    requestId: request.id,
    requestStatus: request.status,
    /** offers that were or still are in play (drafts of firms that have not answered yet included) */
    offersExpected: all.filter((o) => o.status === "draft" || o.status === "sent" || o.status === "accepted").length,
    /** a new request is possible: this one is closed, or nothing in it can still lead to a booking */
    renewable: request.status === "closed" || (request.status === "open" && !all.some((o) => isLive(o, request, now))),
    offers,
  };
}

const BookSchema = z.object({ moveDate: z.string().refine(isIsoDate), totalCents: z.number().int().min(0).max(100_000_000) });

export async function bookOffer(
  deps: MarketDeps,
  input: { offerId: string; editToken: string; moveDate: string; totalCents: number },
): Promise<BookingRow> {
  const offer = await deps.store.getOffer(requireId(input.offerId));
  if (!offer) throw new ServiceError("not_found");
  const { request } = await ownRequest(deps, offer.requestId, input.editToken);

  const existing = await deps.store.getBookingByOffer(offer.id);
  if (existing) return existing;

  const v = parseOrInvalid(BookSchema.safeParse({ moveDate: input.moveDate, totalCents: input.totalCents }));
  const now = deps.now();
  // the price the customer saw must still be the offer's price; a booking is only for a live, sent offer
  if (offer.status !== "sent" || request.status !== "open" || offer.totalCents !== v.totalCents || isExpired(offer, now)) {
    throw new ServiceError("conflict");
  }
  if (v.moveDate < request.moveWindow.earliest || v.moveDate > request.moveWindow.latest) throw new ServiceError("invalid");
  if (v.moveDate < todayIso(now) || (offer.earliestDate && v.moveDate < offer.earliestDate)) throw new ServiceError("invalid");

  // One transaction (book_offer): re-check, request open → booked (the lock), booking, accept, decline the others.
  const res = await deps.store.bookOffer({ offerId: offer.id, moveDate: v.moveDate, totalCents: v.totalCents, now });
  if (res.kind === "booked" || res.kind === "existing") return res.booking;
  throw new ServiceError(res.kind === "not_found" ? "not_found" : "conflict");
}

export type { QuoteRequestRow };
