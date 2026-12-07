import type {
  AdminSnapshot, BookOfferInput, BookOfferResult, BookingRow, BookingStatus, FirmPatch, FirmRow, NewBooking, NewFirm, NewOffer, NewQuoteRequest, NewScan, OfferPatch, OfferRow, OfferStatus,
  ProviderInterest, QuoteRequestPatch, QuoteRequestRow, RequestStatus, ScanCountKey, ScanPatch, ScanRow, Store, WaitlistEntry,
} from "./types";

/** Clone of a patch without `undefined` keys: like Supabase, an omitted field stays untouched. */
const definedOnly = <T extends object>(patch: T): Partial<T> =>
  structuredClone(Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as Partial<T>);

/** In-memory Store for tests and local fake mode. Single-threaded JS makes each method atomic. */
export class MemoryStore implements Store {
  scans = new Map<string, ScanRow>();
  spend = new Map<string, { spent: number; reserved: number }>();
  waitlist: (WaitlistEntry & { createdAt: Date })[] = [];
  providers: (ProviderInterest & { createdAt: Date })[] = [];
  admins = new Set<string>();
  firms = new Map<string, FirmRow>();
  quoteRequests = new Map<string, QuoteRequestRow>();
  offers = new Map<string, OfferRow>();
  bookings = new Map<string, BookingRow>();
  constructor(private now: () => Date = () => new Date()) {}

  async insertScan(s: NewScan): Promise<ScanRow> {
    const row: ScanRow = {
      ...s,
      frameRooms: s.frameRooms ?? null,
      firmId: s.firmId ?? null,
      id: crypto.randomUUID(),
      status: "created",
      failReason: null,
      items: null,
      totals: null,
      model: null,
      costMicroUsd: 0,
      notifyEmail: null,
      shareCount: 0,
      createdAt: this.now(),
      framesDeletedAt: null,
    };
    this.scans.set(row.id, row);
    return { ...row };
  }
  async getScanById(id: string) {
    const r = this.scans.get(id);
    return r ? structuredClone(r) : null;
  }
  async getScanBySlug(slug: string) {
    for (const r of this.scans.values()) if (r.shareSlug === slug) return structuredClone(r);
    return null;
  }
  async claimScanForAnalysis(id: string) {
    const r = this.scans.get(id);
    if (!r || !["created", "failed", "queued"].includes(r.status)) return false;
    r.status = "analyzing";
    return true;
  }
  async updateScan(id: string, patch: ScanPatch) {
    const r = this.scans.get(id);
    if (r) Object.assign(r, structuredClone(patch));
  }
  async incrementShare(id: string) {
    const r = this.scans.get(id);
    if (r) r.shareCount += 1;
  }
  async countScansSince(by: ScanCountKey, since: Date) {
    let n = 0;
    for (const r of this.scans.values()) {
      if (r.createdAt < since) continue;
      if ("deviceId" in by ? r.deviceId === by.deviceId : "ipHash" in by ? r.ipHash === by.ipHash : r.firmId === by.firmId) n++;
    }
    return n;
  }
  async reserveBudget(day: string, micro: number, cap: number) {
    const d = this.spend.get(day) ?? { spent: 0, reserved: 0 };
    this.spend.set(day, d);
    if (d.spent + d.reserved + micro > cap) return false;
    d.reserved += micro;
    return true;
  }
  async settleBudget(day: string, reserved: number, actual: number) {
    const d = this.spend.get(day) ?? { spent: 0, reserved: 0 };
    d.reserved = Math.max(0, d.reserved - reserved);
    d.spent += actual;
    this.spend.set(day, d);
  }
  async spentMicroUsd(day: string) {
    return { ...(this.spend.get(day) ?? { spent: 0, reserved: 0 }) };
  }
  async upsertWaitlist(w: WaitlistEntry) {
    const i = this.waitlist.findIndex((x) => x.email === w.email && x.country === w.country);
    const row = { ...w, createdAt: this.now() };
    if (i >= 0) this.waitlist[i] = row;
    else this.waitlist.push(row);
  }
  async upsertProviderInterest(p: ProviderInterest) {
    const i = this.providers.findIndex((x) => x.email === p.email);
    const row = { ...p, createdAt: this.now() };
    if (i >= 0) this.providers[i] = row;
    else this.providers.push(row);
  }
  async listScansForCleanup(before: Date, limit: number) {
    return [...this.scans.values()]
      .filter((r) => r.createdAt < before && r.framesDeletedAt === null)
      .slice(0, limit)
      .map((r) => structuredClone(r));
  }
  async listQueuedScans(limit: number) {
    return [...this.scans.values()]
      .filter((r) => r.status === "queued")
      .sort((a, b) => +a.createdAt - +b.createdAt)
      .slice(0, limit)
      .map((r) => structuredClone(r));
  }
  async isAdmin(userId: string) {
    return this.admins.has(userId);
  }
  async adminSnapshot(since: Date): Promise<AdminSnapshot> {
    const sinceDay = since.toISOString().slice(0, 10);
    return {
      scans: [...this.scans.values()]
        .filter((r) => r.createdAt >= since)
        .map(({ id, status, shareCount, country, createdAt }) => ({ id, status, shareCount, country, createdAt })),
      spend: [...this.spend.entries()]
        .filter(([day]) => day >= sinceDay)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([day, v]) => ({ day, microUsd: v.spent })),
      waitlist: this.waitlist.filter((w) => w.createdAt >= since).map(({ country, plz, scanId }) => ({ country, plz, scanId })),
      providers: this.providers.filter((p) => p.createdAt >= since).map(({ kind, plz }) => ({ kind, plz })),
    };
  }

  async insertFirm(f: NewFirm) {
    // the same checks as the table: slug format, at most 500 characters of cancellation terms
    if (!/^[a-z0-9-]{3,40}$/.test(f.slug)) throw new Error("memory: invalid firm slug");
    if (f.cancellationTerms != null && (f.cancellationTerms.length < 1 || f.cancellationTerms.length > 500)) {
      throw new Error("memory: invalid cancellation terms");
    }
    for (const x of this.firms.values()) {
      if (x.slug === f.slug) throw new Error("memory: duplicate firm slug");
      if (f.ownerUserId && x.ownerUserId === f.ownerUserId) throw new Error("memory: duplicate firm owner");
    }
    const now = this.now();
    const row: FirmRow = {
      ...structuredClone(f), autoSend: f.autoSend ?? true, ownerUserId: f.ownerUserId ?? null, approvedAt: f.approvedAt ?? null,
      cancellationTerms: f.cancellationTerms ?? null, id: crypto.randomUUID(), createdAt: now, updatedAt: now,
    };
    this.firms.set(row.id, row);
    return structuredClone(row);
  }
  async getFirmById(id: string) {
    const r = this.firms.get(id);
    return r ? structuredClone(r) : null;
  }
  async getFirmBySlug(slug: string) {
    for (const r of this.firms.values()) if (r.slug === slug) return structuredClone(r);
    return null;
  }
  async getFirmByOwner(userId: string) {
    for (const r of this.firms.values()) if (r.ownerUserId === userId) return structuredClone(r);
    return null;
  }
  async updateFirm(id: string, patch: FirmPatch) {
    const r = this.firms.get(id);
    if (!r) return;
    Object.assign(r, definedOnly(patch), { updatedAt: this.now() });
  }
  async listFirmsForMatching() {
    return [...this.firms.values()].filter((r) => r.approvedAt !== null).map((r) => structuredClone(r));
  }
  async listPendingFirms() {
    return [...this.firms.values()]
      .filter((r) => r.approvedAt === null)
      .sort((a, b) => +a.createdAt - +b.createdAt)
      .map((r) => structuredClone(r));
  }
  async approveFirm(id: string, at: Date) {
    const r = this.firms.get(id);
    if (!r || r.approvedAt !== null) return false;
    r.approvedAt = new Date(at);
    r.updatedAt = this.now();
    return true;
  }

  async insertQuoteRequest(q: NewQuoteRequest) {
    const status = q.status ?? "open";
    // like the partial unique index quote_requests_one_open
    if (status === "open" && [...this.quoteRequests.values()].some((r) => r.scanId === q.scanId && r.status === "open")) {
      throw new Error("memory: the scan already has an open request");
    }
    const row: QuoteRequestRow = {
      firmId: null, ...structuredClone(q), status, redactedAt: null, id: crypto.randomUUID(), createdAt: this.now(),
    };
    this.quoteRequests.set(row.id, row);
    return structuredClone(row);
  }
  async getQuoteRequest(id: string) {
    const r = this.quoteRequests.get(id);
    return r ? structuredClone(r) : null;
  }
  async updateQuoteRequest(id: string, patch: QuoteRequestPatch) {
    const r = this.quoteRequests.get(id);
    if (r) Object.assign(r, definedOnly(patch));
  }
  async transitionQuoteRequest(id: string, from: RequestStatus, to: RequestStatus) {
    const r = this.quoteRequests.get(id);
    if (!r || r.status !== from) return false;
    r.status = to;
    return true;
  }
  async listQuoteRequestsForScan(scanId: string) {
    return [...this.quoteRequests.values()]
      .filter((r) => r.scanId === scanId)
      .sort((a, b) => +b.createdAt - +a.createdAt)
      .map((r) => structuredClone(r));
  }
  async redactQuoteRequest(id: string, at: Date) {
    const r = this.quoteRequests.get(id);
    if (!r) return;
    r.contact = { name: "", phone: "", email: "" };
    r.details = { ...r.details, from: { ...r.details.from, street: "" }, to: { ...r.details.to, street: "" } };
    r.redactedAt ??= new Date(at);
  }
  async listQuoteRequestsForFirm(firmId: string, opts: { status?: RequestStatus } = {}) {
    const offered = new Set([...this.offers.values()].filter((o) => o.firmId === firmId).map((o) => o.requestId));
    return [...this.quoteRequests.values()]
      .filter((r) => (r.firmId === firmId || offered.has(r.id)) && (!opts.status || r.status === opts.status))
      .sort((a, b) => +b.createdAt - +a.createdAt)
      .map((r) => structuredClone(r));
  }

  async upsertOffer(o: NewOffer) {
    const fields = {
      earliestDate: null, status: "draft" as const, validUntil: null, sentAt: null, ...structuredClone(o),
    };
    for (const x of this.offers.values()) {
      if (x.requestId === o.requestId && x.firmId === o.firmId) {
        Object.assign(x, fields, { id: x.id, createdAt: x.createdAt });
        return structuredClone(x);
      }
    }
    const row: OfferRow = { ...fields, id: crypto.randomUUID(), createdAt: this.now() };
    this.offers.set(row.id, row);
    return structuredClone(row);
  }
  async getOffer(id: string) {
    const r = this.offers.get(id);
    return r ? structuredClone(r) : null;
  }
  async listOffersForRequest(requestId: string) {
    return [...this.offers.values()]
      .filter((o) => o.requestId === requestId)
      .sort((a, b) => +a.createdAt - +b.createdAt)
      .map((o) => structuredClone(o));
  }
  async updateOffer(id: string, patch: OfferPatch) {
    const r = this.offers.get(id);
    if (r) Object.assign(r, definedOnly(patch));
  }

  async updateOfferIfStatus(id: string, allowed: OfferStatus[], patch: OfferPatch) {
    const r = this.offers.get(id);
    if (!r || !allowed.includes(r.status)) return false;
    Object.assign(r, definedOnly(patch));
    return true;
  }

  async insertBooking(b: NewBooking) {
    for (const x of this.bookings.values()) if (x.offerId === b.offerId) return null;
    const row: BookingRow = { status: "requested", ...b, id: crypto.randomUUID(), createdAt: this.now() };
    this.bookings.set(row.id, row);
    return structuredClone(row);
  }
  async getBookingByOffer(offerId: string) {
    for (const x of this.bookings.values()) if (x.offerId === offerId) return structuredClone(x);
    return null;
  }
  /** Mirrors the book_offer function; nothing awaits in between, so it is one atomic step here. */
  async bookOffer(b: BookOfferInput): Promise<BookOfferResult> {
    const offer = this.offers.get(b.offerId);
    if (!offer) return { kind: "not_found" };
    for (const x of this.bookings.values()) if (x.offerId === offer.id) return { kind: "existing", booking: structuredClone(x) };
    if (offer.status !== "sent" || offer.totalCents !== b.totalCents || (offer.validUntil && offer.validUntil < b.now)) return { kind: "conflict" };
    const request = this.quoteRequests.get(offer.requestId);
    if (!request || request.status !== "open") return { kind: "conflict" };
    request.status = "booked";
    const booking: BookingRow = { id: crypto.randomUUID(), offerId: offer.id, moveDate: b.moveDate, status: "requested", createdAt: this.now() };
    this.bookings.set(booking.id, booking);
    offer.status = "accepted";
    for (const o of this.offers.values()) {
      if (o.requestId === offer.requestId && o.id !== offer.id && (o.status === "draft" || o.status === "sent")) o.status = "declined";
    }
    return { kind: "booked", booking: structuredClone(booking) };
  }
  async updateBookingIfStatus(id: string, allowed: BookingStatus[], status: BookingStatus) {
    const r = this.bookings.get(id);
    if (!r || !allowed.includes(r.status)) return false;
    r.status = status;
    return true;
  }
}
