import type { Item, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import type { MoveDetails, Quote, Tariff } from "@/domain/quote";

export const SCAN_STATUSES = ["created", "analyzing", "done", "failed", "queued"] as const;
export type ScanStatus = (typeof SCAN_STATUSES)[number];
export type FailReason = "refused" | "no_items" | "invalid_output" | "frames_missing" | "frames_expired" | "ai_error";

export type ScanRow = {
  id: string;
  shareSlug: string;
  editTokenHash: string;
  deviceId: string;
  ipHash: string;
  locale: Locale;
  country: string | null;
  status: ScanStatus;
  failReason: FailReason | null;
  frameCount: number;
  /** optional user room tag per frame (same length as frameCount), null = no hint */
  frameRooms: (string | null)[] | null;
  /** firm whose customer link started this scan, if any */
  firmId: string | null;
  items: Item[] | null;
  totals: Totals | null;
  model: string | null;
  /** integer micro-USD */
  costMicroUsd: number;
  notifyEmail: string | null;
  shareCount: number;
  createdAt: Date;
  framesDeletedAt: Date | null;
};

export type NewScan = Pick<
  ScanRow,
  "shareSlug" | "editTokenHash" | "deviceId" | "ipHash" | "locale" | "country" | "frameCount"
> & { frameRooms?: (string | null)[] | null; firmId?: string | null };

export type ScanPatch = Partial<
  Pick<ScanRow, "status" | "failReason" | "items" | "totals" | "model" | "costMicroUsd" | "notifyEmail" | "country" | "framesDeletedAt">
>;

export type ScanCountKey = { deviceId: string } | { ipHash: string } | { firmId: string };

export type WaitlistEntry = {
  email: string;
  country: string;
  plz: string | null;
  moveMonth: string | null;
  locale: Locale;
  scanId: string | null;
};

export type ProviderInterest = {
  kind: "helper" | "driver" | "company";
  name: string;
  email: string;
  phone: string;
  plz: string;
  vehicle: "car" | "van_3_5t" | "truck_7_5t" | "truck_over_7_5t" | null;
};

export type AdminSnapshot = {
  scans: Array<Pick<ScanRow, "status" | "shareCount" | "country" | "createdAt" | "id">>;
  spend: Array<{ day: string; microUsd: number }>;
  waitlist: Array<Pick<WaitlistEntry, "country" | "plz" | "scanId">>;
  providers: Array<Pick<ProviderInterest, "kind" | "plz">>;
};

export type FirmRow = {
  id: string;
  slug: string;
  name: string;
  legalName: string;
  city: string;
  depotPlz: string;
  serviceRadiusKm: number;
  tariff: Tariff;
  autoSend: boolean;
  ownerUserId: string | null;
  /** set by an admin; until then the firm gets no requests, no customer link and no public page */
  approvedAt: Date | null;
  /** the firm's own short cancellation terms, shown on the booking sheet; null = none entered */
  cancellationTerms: string | null;
  createdAt: Date;
  updatedAt: Date;
};
export type NewFirm = Omit<FirmRow, "id" | "createdAt" | "updatedAt" | "autoSend" | "ownerUserId" | "approvedAt" | "cancellationTerms"> & {
  autoSend?: boolean;
  ownerUserId?: string | null;
  approvedAt?: Date | null;
  cancellationTerms?: string | null;
};
/** Approval is not a patch: only approveFirm sets it. */
export type FirmPatch = Partial<Omit<FirmRow, "id" | "createdAt" | "updatedAt" | "approvedAt">>;

export type RequestAddress = { street: string; plz: string };
/** MoveDetails plus the postal addresses of both ends. */
export type RequestDetails = MoveDetails & { from: MoveDetails["from"] & RequestAddress; to: MoveDetails["to"] & RequestAddress };
/** ISO dates, YYYY-MM-DD. */
export type MoveWindow = { earliest: string; latest: string };
export type RequestContact = { name: string; phone: string; email: string };
/** The inventory as it was when the request was sent: every offer prices this, whatever the scan says later. */
export type RequestInventory = { items: Item[]; totals: Totals };
export const REQUEST_STATUSES = ["open", "booked", "closed"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type QuoteRequestRow = {
  id: string;
  scanId: string;
  firmId: string | null;
  details: RequestDetails;
  moveWindow: MoveWindow;
  contact: RequestContact;
  inventory: RequestInventory;
  consentText: string;
  consentAt: Date;
  status: RequestStatus;
  /** when contact and streets were removed (withdrawn or closed); null while they are there */
  redactedAt: Date | null;
  createdAt: Date;
};
export type NewQuoteRequest = Omit<QuoteRequestRow, "id" | "createdAt" | "status" | "firmId" | "redactedAt"> & {
  firmId?: string | null;
  status?: RequestStatus;
};

export type QuoteRequestPatch = Partial<Pick<QuoteRequestRow, "status">>;

export const OFFER_STATUSES = ["draft", "sent", "accepted", "declined", "expired"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];
export type OfferRow = {
  id: string;
  requestId: string;
  firmId: string;
  quote: Quote;
  totalCents: number;
  /** ISO date, YYYY-MM-DD */
  earliestDate: string | null;
  status: OfferStatus;
  validUntil: Date | null;
  createdAt: Date;
  sentAt: Date | null;
};
export type NewOffer = Pick<OfferRow, "requestId" | "firmId" | "quote" | "totalCents"> &
  Partial<Pick<OfferRow, "earliestDate" | "status" | "validUntil" | "sentAt">>;
export type OfferPatch = Partial<Pick<OfferRow, "quote" | "totalCents" | "earliestDate" | "status" | "validUntil" | "sentAt">>;

export const BOOKING_STATUSES = ["requested", "confirmed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type BookingRow = {
  id: string;
  offerId: string;
  /** ISO date, YYYY-MM-DD */
  moveDate: string;
  status: BookingStatus;
  createdAt: Date;
};
export type NewBooking = Pick<BookingRow, "offerId" | "moveDate"> & Partial<Pick<BookingRow, "status">>;

/**
 * One transaction: re-checks the offer (still `sent`, same total, not expired at `now`), moves the request open → booked,
 * inserts the booking, accepts the offer and declines the request's other draft/sent offers. A booking that already
 * exists for the offer is returned as `existing`.
 */
export type BookOfferInput = { offerId: string; moveDate: string; totalCents: number; now: Date };
export type BookOfferResult =
  | { kind: "booked" | "existing"; booking: BookingRow }
  | { kind: "conflict" }
  | { kind: "not_found" };

export interface Store {
  insertScan(s: NewScan): Promise<ScanRow>;
  getScanById(id: string): Promise<ScanRow | null>;
  getScanBySlug(slug: string): Promise<ScanRow | null>;
  /** Atomically moves created|failed|queued → analyzing. */
  claimScanForAnalysis(id: string): Promise<boolean>;
  updateScan(id: string, patch: ScanPatch): Promise<void>;
  incrementShare(id: string): Promise<void>;
  /** Scans since a date by device, IP hash, or the firm whose customer link started them. */
  countScansSince(by: ScanCountKey, since: Date): Promise<number>;
  /** Atomic: true if spent+reserved+amount <= cap. Amounts in micro-USD. */
  reserveBudget(day: string, microUsd: number, capMicroUsd: number): Promise<boolean>;
  settleBudget(day: string, reservedMicroUsd: number, actualMicroUsd: number): Promise<void>;
  spentMicroUsd(day: string): Promise<{ spent: number; reserved: number }>;
  upsertWaitlist(w: WaitlistEntry): Promise<void>;
  upsertProviderInterest(p: ProviderInterest): Promise<void>;
  listScansForCleanup(createdBefore: Date, limit: number): Promise<ScanRow[]>;
  listQueuedScans(limit: number): Promise<ScanRow[]>;
  isAdmin(userId: string): Promise<boolean>;
  adminSnapshot(since: Date): Promise<AdminSnapshot>;

  insertFirm(f: NewFirm): Promise<FirmRow>;
  getFirmById(id: string): Promise<FirmRow | null>;
  getFirmBySlug(slug: string): Promise<FirmRow | null>;
  getFirmByOwner(userId: string): Promise<FirmRow | null>;
  updateFirm(id: string, patch: FirmPatch): Promise<void>;
  /** All approved firms with their tariff; the matching itself lives in the domain layer. */
  listFirmsForMatching(): Promise<FirmRow[]>;
  /** Firms waiting for approval, oldest first. */
  listPendingFirms(): Promise<FirmRow[]>;
  /** Sets approvedAt once; false when the firm is unknown or already approved. */
  approveFirm(id: string, at: Date): Promise<boolean>;

  /** Throws when the scan already has an open request (one open request per scan). */
  insertQuoteRequest(r: NewQuoteRequest): Promise<QuoteRequestRow>;
  getQuoteRequest(id: string): Promise<QuoteRequestRow | null>;
  updateQuoteRequest(id: string, patch: QuoteRequestPatch): Promise<void>;
  /** Atomic compare-and-set of the request status; true only for the caller that changed it. */
  transitionQuoteRequest(id: string, from: RequestStatus, to: RequestStatus): Promise<boolean>;
  listQuoteRequestsForScan(scanId: string): Promise<QuoteRequestRow[]>;
  /** Blanks contact and both streets and sets redactedAt (kept if already set); PLZ, floors, window and inventory stay. */
  redactQuoteRequest(id: string, at: Date): Promise<void>;
  /** Requests that have an offer from this firm or came via its link; newest first. */
  listQuoteRequestsForFirm(firmId: string, opts?: { status?: RequestStatus }): Promise<QuoteRequestRow[]>;

  /** Insert or replace the offer for (requestId, firmId); id and createdAt of an existing offer are kept. */
  upsertOffer(o: NewOffer): Promise<OfferRow>;
  getOffer(id: string): Promise<OfferRow | null>;
  listOffersForRequest(requestId: string): Promise<OfferRow[]>;
  updateOffer(id: string, patch: OfferPatch): Promise<void>;
  /** Applies the patch only while the offer's status is one of `allowed`; false when it was not (or the offer is gone). */
  updateOfferIfStatus(id: string, allowed: OfferStatus[], patch: OfferPatch): Promise<boolean>;

  /** Returns null (and changes nothing) when the offer already has a booking. */
  insertBooking(b: NewBooking): Promise<BookingRow | null>;
  getBookingByOffer(offerId: string): Promise<BookingRow | null>;
  /** See BookOfferInput. */
  bookOffer(b: BookOfferInput): Promise<BookOfferResult>;
  /** Sets the booking status only while it is one of `allowed`; false otherwise. */
  updateBookingIfStatus(id: string, allowed: BookingStatus[], status: BookingStatus): Promise<boolean>;
}
