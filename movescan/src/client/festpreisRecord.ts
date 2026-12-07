import type { QuoteRequestInput, QuoteRequestSummary } from "./marketTypes";

/** The key every scan's record used before records were kept per scan (still read once, then moved). */
export const FESTPREIS_KEY = "movescan.festpreis";

/** Where one scan's record is kept (letters, digits, "." and "-" only: fine for the iOS keychain and localStorage). */
export const festpreisKey = (scanId: string) => `${FESTPREIS_KEY}.${scanId}`;

type Address = QuoteRequestInput["from"];

/**
 * What the device remembers about the Festpreis request of one scan (the app keeps it in the keychain, the web in
 * localStorage, always with the scan's id): the request id to poll, how many offers were expected, the addresses and window as sent (the offers
 * endpoint does not return them) and, once booked, the booking. Contact details are not kept.
 */
export type FestpreisRecord = {
  scanId: string;
  requestId: string;
  offersExpected: number;
  /** ms */
  requestedAt: number;
  from: Address;
  to: Address;
  window: { earliest: string; latest: string };
  wantsBoxes: boolean;
  booking: { offerId: string; moveDate: string; firm: string; totalEur: number } | null;
};

export function recordFor(scanId: string, input: QuoteRequestInput, created: { requestId: string; offersExpected: number }, now: number): FestpreisRecord {
  return {
    scanId, requestId: created.requestId, offersExpected: created.offersExpected, requestedAt: now,
    from: input.from, to: input.to, window: input.window, wantsBoxes: input.wantsBoxes, booking: null,
  };
}

/**
 * A record rebuilt from the server's copy of the scan's newest request (a new device, cleared site data). Null when
 * there is nothing to pick up again: no request, or one whose addresses were removed (withdrawn or ended).
 */
export function recordFromSummary(scanId: string, s: QuoteRequestSummary | null): FestpreisRecord | null {
  if (!s || s.redacted) return null;
  const requestedAt = Date.parse(s.createdAt);
  if (!Number.isFinite(requestedAt)) return null;
  return {
    scanId, requestId: s.id, offersExpected: s.offersExpected, requestedAt,
    from: s.from, to: s.to, window: s.window, wantsBoxes: s.wantsBoxes, booking: null,
  };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown): v is string => typeof v === "string" && v !== "";
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function address(v: unknown): Address | null {
  const a = v as Record<string, unknown> | null;
  if (!a || typeof a.street !== "string" || typeof a.plz !== "string" || !num(a.floor)) return null;
  return { street: a.street, plz: a.plz, floor: a.floor, elevator: a.elevator === true, parkingPermit: a.parkingPermit === true };
}

/** The saved record, or null when there is none or it is unreadable (then the card offers a new request). */
export function parseRecord(raw: string | null | undefined): FestpreisRecord | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const from = address(v.from);
    const to = address(v.to);
    const w = v.window as Record<string, unknown> | null;
    if (!str(v.scanId) || !str(v.requestId) || !num(v.offersExpected) || !num(v.requestedAt) || !from || !to) return null;
    if (!w || typeof w.earliest !== "string" || !ISO.test(w.earliest) || typeof w.latest !== "string" || !ISO.test(w.latest)) return null;
    const b = v.booking as Record<string, unknown> | null | undefined;
    const booking = b && str(b.offerId) && typeof b.moveDate === "string" && ISO.test(b.moveDate) && str(b.firm) && num(b.totalEur)
      ? { offerId: b.offerId, moveDate: b.moveDate, firm: b.firm, totalEur: b.totalEur }
      : null;
    return {
      scanId: v.scanId, requestId: v.requestId, offersExpected: v.offersExpected, requestedAt: v.requestedAt,
      from, to, window: { earliest: w.earliest, latest: w.latest }, wantsBoxes: v.wantsBoxes === true, booking,
    };
  } catch {
    return null;
  }
}
