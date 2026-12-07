import { z } from "zod";
import type { Item, Totals } from "@/domain/inventory";
import { ServiceError } from "@/server/scans/service";
import type { BookingRow, FirmRow, OfferRow, QuoteRequestRow, RequestDetails, RequestStatus, ScanRow } from "@/server/store/types";
import type { MoveDetails } from "@/domain/quote";
import { roadKm } from "@/domain/geo";
import { OFFER_VALID_MS, firmQuote, isIsoDate, parseOrInvalid, toCents, todayIso, type OfferQuote } from "./common";
import type { MarketDeps } from "./types";

/** Street name without the house number: the inbox is visible before a firm has committed to anything. */
const streetOnly = (s: string) => s.replace(/\s*\d+\s*[a-zA-Z]?(\s*[-–/]\s*\d+\s*[a-zA-Z]?)?\s*$/, "").trim();

export type InboxFilter = RequestStatus | "new" | "sent";
const FILTERS = new Set<string>(["open", "booked", "closed", "new", "sent"]);

export type InboxRow = {
  id: string;
  createdAt: string;
  origin: "link" | "market";
  requestStatus: RequestStatus;
  moveWindow: { earliest: string; latest: string };
  fromPlz: string;
  fromStreet: string;
  fromFloor: number;
  fromElevator: boolean;
  toPlz: string;
  toStreet: string;
  toFloor: number;
  toElevator: boolean;
  volumeM3: number;
  offerStatus: OfferRow["status"] | null;
  offerTotalEur: number | null;
};

const offerOf = (offers: OfferRow[], firmId: string) => offers.find((o) => o.firmId === firmId) ?? null;
const originOf = (r: QuoteRequestRow, firm: FirmRow) => (r.firmId === firm.id ? ("link" as const) : ("market" as const));

function toInboxRow(r: QuoteRequestRow, firm: FirmRow, scan: ScanRow | null, offer: OfferRow | null): InboxRow {
  const { from, to } = r.details;
  return {
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    origin: originOf(r, firm),
    requestStatus: r.status,
    moveWindow: r.moveWindow,
    fromPlz: from.plz, fromStreet: streetOnly(from.street), fromFloor: from.floor, fromElevator: from.elevator,
    toPlz: to.plz, toStreet: streetOnly(to.street), toFloor: to.floor, toElevator: to.elevator,
    volumeM3: scan?.totals?.volumeM3 ?? 0,
    offerStatus: offer?.status ?? null,
    offerTotalEur: offer ? offer.totalCents / 100 : null,
  };
}

/** Data minimisation: a firm that declined, or lost to another firm, no longer sees addresses, contact or frames. */
const loseAccess = (r: QuoteRequestRow, offer: OfferRow | null) =>
  offer?.status === "declined" || (r.status === "booked" && offer?.status !== "accepted");

export async function firmInbox(deps: MarketDeps, firm: FirmRow, opts: { status?: InboxFilter }) {
  if (opts.status !== undefined && !FILTERS.has(opts.status)) throw new ServiceError("invalid");
  const requests = await deps.store.listQuoteRequestsForFirm(firm.id);
  const rows: InboxRow[] = [];
  for (const r of requests) {
    const scan = await deps.store.getScanById(r.scanId);
    const offer = offerOf(await deps.store.listOffersForRequest(r.id), firm.id);
    rows.push(toInboxRow(r, firm, scan, offer));
  }
  const newCount = rows.filter((r) => r.requestStatus === "open" && r.offerStatus === "draft").length;
  const f = opts.status;
  const filtered = rows.filter((r) =>
    f === undefined ? true : f === "new" ? r.offerStatus === "draft" : f === "sent" ? r.offerStatus === "sent" : r.requestStatus === f,
  );
  return { requests: filtered, newCount };
}

/** A firm sees a request only through its own link or an offer it holds; anything else is forbidden. */
async function related(deps: MarketDeps, firm: FirmRow, requestId: string) {
  const request = await deps.store.getQuoteRequest(requestId);
  if (!request) throw new ServiceError("not_found");
  const offer = offerOf(await deps.store.listOffersForRequest(request.id), firm.id);
  if (request.firmId !== firm.id && !offer) throw new ServiceError("forbidden");
  const scan = await deps.store.getScanById(request.scanId);
  if (!scan) throw new ServiceError("not_found");
  return { request, offer, scan };
}

function scanContent(scan: ScanRow): { items: Item[]; totals: Totals } {
  if (!scan.items || !scan.totals) throw new ServiceError("conflict");
  return { items: scan.items, totals: scan.totals };
}

export async function firmRequestDetail(deps: MarketDeps, firm: FirmRow, requestId: string) {
  const { request, offer, scan } = await related(deps, firm, requestId);
  if (loseAccess(request, offer)) return { redacted: true as const, ...toInboxRow(request, firm, scan, offer) };
  const content = scanContent(scan);
  let frames: string[] = [];
  if (deps.frameUrls && !scan.framesDeletedAt) frames = await deps.frameUrls(scan.id, scan.frameCount).catch(() => []);
  const autoQuote = firmQuote(firm, content, request.details);
  if (!autoQuote) throw new ServiceError("conflict");
  const booking = offer?.status === "accepted" ? await deps.store.getBookingByOffer(offer.id) : null;
  return {
    redacted: false as const,
    id: request.id,
    createdAt: request.createdAt.toISOString(),
    status: request.status,
    origin: originOf(request, firm),
    moveWindow: request.moveWindow,
    details: request.details,
    contact: request.contact,
    items: content.items,
    totals: content.totals,
    frames,
    /** true once the 24 h cleanup removed the frames; an empty `frames` alone may also mean "none available" */
    framesDeleted: scan.framesDeletedAt !== null,
    autoQuote,
    booking: booking && { moveDate: booking.moveDate, status: booking.status },
    offer: offer && {
      id: offer.id, status: offer.status, totalEur: offer.totalCents / 100, earliestDate: offer.earliestDate,
      validUntil: offer.validUntil?.toISOString() ?? null, sentAt: offer.sentAt?.toISOString() ?? null, quote: offer.quote as OfferQuote,
    },
  };
}

const SendSchema = z.object({
  totalEur: z.number().finite().min(0).max(1_000_000).optional(),
  earliestDate: z.string().refine(isIsoDate),
});

export async function sendOffer(deps: MarketDeps, firm: FirmRow, requestId: string, input: unknown) {
  const v = parseOrInvalid(SendSchema.safeParse(input));
  if (v.earliestDate < todayIso(deps.now())) throw new ServiceError("invalid");
  const { request, offer, scan } = await related(deps, firm, requestId);
  if (request.status !== "open") throw new ServiceError("conflict");
  if (offer && offer.status !== "draft" && offer.status !== "sent") throw new ServiceError("conflict");

  // keep the quote the offer was made with; only a link request without any offer yet is priced now
  const base = offer ? { ...(offer.quote as OfferQuote) } : firmQuote(firm, scanContent(scan), request.details);
  if (!base) throw new ServiceError("conflict");
  delete base.adjustedTotalEur;
  const quote: OfferQuote = v.totalEur === undefined ? base : { ...base, adjustedTotalEur: v.totalEur };
  const totalEur = v.totalEur ?? base.totalEur;
  const now = deps.now();
  const fields = {
    quote, totalCents: toCents(totalEur), earliestDate: v.earliestDate,
    status: "sent" as const, sentAt: now, validUntil: new Date(+now + OFFER_VALID_MS),
  };
  // conditional on the status read above: a concurrent booking (accepted/declined) must not be flipped back
  let row: { id: string };
  if (offer) {
    if (!(await deps.store.updateOfferIfStatus(offer.id, ["draft", "sent"], fields))) throw new ServiceError("conflict");
    row = offer;
  } else {
    row = await deps.store.upsertOffer({ requestId: request.id, firmId: firm.id, ...fields });
  }
  return { id: row.id, status: "sent" as const, totalEur, earliestDate: v.earliestDate, validUntil: fields.validUntil.toISOString() };
}

export async function declineRequest(deps: MarketDeps, firm: FirmRow, requestId: string): Promise<{ ok: true }> {
  const { request, offer, scan } = await related(deps, firm, requestId);
  if (offer) {
    if (offer.status === "declined") return { ok: true };
    if (offer.status !== "draft" && offer.status !== "sent") throw new ServiceError("conflict");
    if (!(await deps.store.updateOfferIfStatus(offer.id, ["draft", "sent"], { status: "declined" }))) throw new ServiceError("conflict");
    return { ok: true };
  }
  if (request.status !== "open") throw new ServiceError("conflict");
  const quote = firmQuote(firm, scanContent(scan), request.details);
  if (!quote) throw new ServiceError("conflict");
  await deps.store.upsertOffer({ requestId: request.id, firmId: firm.id, quote, totalCents: toCents(quote.totalEur), status: "declined" });
  return { ok: true };
}

export type FirmBooking = {
  requestId: string;
  bookedAt: string;
  moveDate: string;
  status: BookingRow["status"];
  origin: "link" | "market";
  from: RequestDetails["from"];
  to: RequestDetails["to"];
  fromToKm: number;
  volumeM3: number;
  itemCount: number;
  totalEur: number;
  contact: QuoteRequestRow["contact"];
};

/** Accepted offers of this firm with their booking, soonest move first. The firm won these, so it sees addresses and contact. */
export async function firmBookings(deps: MarketDeps, firm: FirmRow): Promise<FirmBooking[]> {
  const out: FirmBooking[] = [];
  for (const r of await deps.store.listQuoteRequestsForFirm(firm.id)) {
    const offer = offerOf(await deps.store.listOffersForRequest(r.id), firm.id);
    if (offer?.status !== "accepted") continue;
    const booking = await deps.store.getBookingByOffer(offer.id);
    if (!booking) continue;
    const scan = await deps.store.getScanById(r.scanId);
    out.push({
      requestId: r.id, bookedAt: booking.createdAt.toISOString(), moveDate: booking.moveDate, status: booking.status, origin: originOf(r, firm),
      from: r.details.from, to: r.details.to, fromToKm: r.details.fromToKm,
      volumeM3: scan?.totals?.volumeM3 ?? 0, itemCount: scan?.totals?.itemCount ?? 0,
      totalEur: offer.totalCents / 100, contact: r.contact,
    });
  }
  return out.sort((a, b) => a.moveDate.localeCompare(b.moveDate) || a.requestId.localeCompare(b.requestId));
}

export type TariffExample = { createdAt: string; items: Item[]; totals: Totals; details: MoveDetails };

/**
 * The input for the live "Beispiel" next to the tariff editor: the newest request this firm may still see in full,
 * with the firm's own depot legs filled in, so the client can re-run computeQuote while the tariff is edited.
 */
export async function tariffExample(deps: MarketDeps, firm: FirmRow): Promise<TariffExample | null> {
  for (const r of await deps.store.listQuoteRequestsForFirm(firm.id)) {
    const offer = offerOf(await deps.store.listOffersForRequest(r.id), firm.id);
    if (loseAccess(r, offer)) continue;
    const scan = await deps.store.getScanById(r.scanId);
    if (!scan?.items || !scan.totals) continue;
    const depotToFromKm = roadKm(firm.depotPlz, r.details.from.plz);
    const toToDepotKm = roadKm(r.details.to.plz, firm.depotPlz);
    if (depotToFromKm === null || toToDepotKm === null) continue;
    const { from, to, fromToKm, wantsBoxes } = r.details;
    return {
      createdAt: r.createdAt.toISOString(),
      items: scan.items,
      totals: scan.totals,
      details: {
        from: { floor: from.floor, elevator: from.elevator, parkingPermit: from.parkingPermit },
        to: { floor: to.floor, elevator: to.elevator, parkingPermit: to.parkingPermit },
        depotToFromKm, fromToKm, toToDepotKm, wantsBoxes,
      },
    };
  }
  return null;
}
