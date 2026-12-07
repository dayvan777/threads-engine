import type { Quote } from "@/domain/quote";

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
  firm: { name: string; city: string };
  status: "sent" | "accepted";
  quote: Quote;
  adjusted: boolean;
  totalEur: number;
  earliestDate: string | null;
  validUntil: string | null;
  expired: boolean;
  booking: OfferBooking | null;
};

export type OffersResponse = {
  requestId: string;
  requestStatus: "open" | "booked" | "closed";
  offersExpected: number;
  offers: MarketOffer[];
};

export type BookingResult = { id: string; offerId: string; moveDate: string; status: OfferBooking["status"]; createdAt: string };

export type FirmPublic = { name: string; city: string };
