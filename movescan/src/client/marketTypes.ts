import type { Item, Totals } from "@/domain/inventory";
import type { MoveDetails, Quote } from "@/domain/quote";

/** Wire types of the consumer marketplace endpoints (no server imports, usable from web and mobile). */
export type QuoteAddressInput = { street: string; plz: string; floor: number; elevator: boolean; parkingPermit: boolean };

export type QuoteRequestInput = {
  from: QuoteAddressInput;
  to: QuoteAddressInput;
  wantsBoxes: boolean;
  /** ISO dates YYYY-MM-DD */
  window: { earliest: string; latest: string };
  contact: { name: string; phone: string; email: string };
  consent: true;
  /** exactly CONSENT_TEXT_DE / CONSENT_TEXT_EN of the scan's locale */
  consentText: string;
};

export type QuoteRequestCreated = { requestId: string; offersExpected: number };

export type OfferBooking = { id: string; moveDate: string; status: "requested" | "confirmed" | "cancelled" };

export type MarketOffer = {
  id: string;
  /** cancellationTerms: the firm's own words, null when it entered none */
  firm: { name: string; city: string; cancellationTerms: string | null };
  status: "sent" | "accepted";
  quote: Quote;
  adjusted: boolean;
  totalEur: number;
  /** sent back with a booking: the server refuses it (409) when the offer's price is no longer this */
  totalCents: number;
  earliestDate: string | null;
  validUntil: string | null;
  expired: boolean;
  booking: OfferBooking | null;
};

export type OffersResponse = {
  requestId: string;
  requestStatus: "open" | "booked" | "closed";
  offersExpected: number;
  /** a new request is possible: this one is closed, or nothing in it can still lead to a booking */
  renewable: boolean;
  offers: MarketOffer[];
};

/** GET /api/scans/{id}/quote-requests: the scan's newest request, for a device that lost its record. */
export type QuoteRequestSummary = {
  id: string;
  status: "open" | "booked" | "closed";
  createdAt: string;
  offersExpected: number;
  /** contact and streets were removed (withdrawn or closed) */
  redacted: boolean;
  from: QuoteAddressInput;
  to: QuoteAddressInput;
  window: { earliest: string; latest: string };
  wantsBoxes: boolean;
};
export type LatestRequestResponse = { request: QuoteRequestSummary | null };

export type BookingResult = { id: string; offerId: string; moveDate: string; status: OfferBooking["status"]; createdAt: string };

export type FirmPublic = { name: string; city: string };

/* ───────── Firm dashboard (session-authenticated /api/firm/* and the /firma pages) ───────── */

export type FirmOfferStatus = "draft" | "sent" | "accepted" | "declined" | "expired";
export type FirmRequestStatus = "open" | "booked" | "closed";
type Window = { earliest: string; latest: string };
type FirmAddress = { street: string; plz: string; floor: number; elevator: boolean; parkingPermit: boolean };

/** One inbox row: streets without house numbers, no contact. */
export type FirmInboxRow = {
  id: string;
  createdAt: string;
  origin: "link" | "market";
  requestStatus: FirmRequestStatus;
  moveWindow: Window;
  fromPlz: string;
  fromStreet: string;
  fromFloor: number;
  fromElevator: boolean;
  toPlz: string;
  toStreet: string;
  toFloor: number;
  toElevator: boolean;
  volumeM3: number;
  offerStatus: FirmOfferStatus | null;
  offerTotalEur: number | null;
};

export type FirmRequestFull = {
  redacted: false;
  id: string;
  createdAt: string;
  status: FirmRequestStatus;
  origin: "link" | "market";
  moveWindow: Window;
  details: MoveDetails & { from: FirmAddress; to: FirmAddress };
  contact: { name: string; phone: string; email: string };
  items: Item[];
  totals: Totals;
  frames: string[];
  framesDeleted: boolean;
  autoQuote: Quote;
  booking: { moveDate: string; status: OfferBooking["status"] } | null;
  offer: {
    id: string; status: FirmOfferStatus; totalEur: number; earliestDate: string | null; validUntil: string | null; sentAt: string | null;
    quote: Quote & { adjustedTotalEur?: number };
  } | null;
};
/** A firm that declined or lost sees only the inbox summary (DSGVO data minimisation). */
export type FirmRequestRedacted = { redacted: true } & FirmInboxRow;
export type FirmRequestDetail = FirmRequestFull | FirmRequestRedacted;

export type FirmBookingRow = {
  requestId: string;
  bookedAt: string;
  moveDate: string;
  status: OfferBooking["status"];
  origin: "link" | "market";
  from: FirmAddress;
  to: FirmAddress;
  fromToKm: number;
  volumeM3: number;
  itemCount: number;
  totalEur: number;
  /** null once the booking was cancelled */
  contact: { name: string; phone: string; email: string } | null;
};

/** Input for the live tariff example: computeQuote runs on it in the browser. */
export type FirmTariffExample = { createdAt: string; items: Item[]; totals: Totals; details: MoveDetails };
