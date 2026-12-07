import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AdminSnapshot, BookOfferInput, BookOfferResult, BookingRow, BookingStatus, FirmPatch, FirmRow, NewBooking, NewFirm, NewOffer, NewQuoteRequest, NewScan, OfferPatch, OfferRow, OfferStatus,
  ProviderInterest, QuoteRequestPatch, QuoteRequestRow, RequestStatus, ScanCountKey, ScanPatch, ScanRow, Store, WaitlistEntry,
} from "./types";

type DbScan = {
  id: string; share_slug: string; edit_token_hash: string; device_id: string; ip_hash: string;
  locale: ScanRow["locale"]; country: string | null; status: ScanRow["status"]; fail_reason: ScanRow["failReason"];
  frame_count: number; frame_rooms: (string | null)[] | null; firm_id: string | null; items: ScanRow["items"]; totals: ScanRow["totals"]; model: string | null;
  cost_usd: string | number; notify_email: string | null; share_count: number; created_at: string;
  frames_deleted_at: string | null;
};

const toUsd = (micro: number) => (micro / 1_000_000).toFixed(6);
const toMicro = (usd: string | number) => Math.round(Number(usd) * 1_000_000);

function fromDb(r: DbScan): ScanRow {
  return {
    id: r.id, shareSlug: r.share_slug, editTokenHash: r.edit_token_hash, deviceId: r.device_id,
    ipHash: r.ip_hash, locale: r.locale, country: r.country, status: r.status, failReason: r.fail_reason,
    frameCount: r.frame_count, frameRooms: r.frame_rooms ?? null, firmId: r.firm_id ?? null, items: r.items, totals: r.totals, model: r.model,
    costMicroUsd: toMicro(r.cost_usd), notifyEmail: r.notify_email, shareCount: r.share_count,
    createdAt: new Date(r.created_at), framesDeletedAt: r.frames_deleted_at ? new Date(r.frames_deleted_at) : null,
  };
}

function patchToDb(p: ScanPatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (p.status !== undefined) out.status = p.status;
  if (p.failReason !== undefined) out.fail_reason = p.failReason;
  if (p.items !== undefined) out.items = p.items;
  if (p.totals !== undefined) out.totals = p.totals;
  if (p.model !== undefined) out.model = p.model;
  if (p.costMicroUsd !== undefined) out.cost_usd = toUsd(p.costMicroUsd);
  if (p.notifyEmail !== undefined) out.notify_email = p.notifyEmail;
  if (p.country !== undefined) out.country = p.country;
  if (p.framesDeletedAt !== undefined) out.frames_deleted_at = p.framesDeletedAt?.toISOString() ?? null;
  return out;
}

type DbFirm = {
  id: string; slug: string; name: string; legal_name: string; city: string; depot_plz: string; service_radius_km: number;
  tariff: FirmRow["tariff"]; auto_send: boolean; owner_user_id: string | null; approved_at: string | null;
  cancellation_terms: string | null; created_at: string; updated_at: string;
};
type DbQuoteRequest = {
  id: string; scan_id: string; firm_id: string | null; details: QuoteRequestRow["details"]; move_window: QuoteRequestRow["moveWindow"];
  contact: QuoteRequestRow["contact"]; inventory: QuoteRequestRow["inventory"]; consent_text: string; consent_at: string;
  status: QuoteRequestRow["status"]; redacted_at: string | null; created_at: string;
};
type DbOffer = {
  id: string; request_id: string; firm_id: string; quote: OfferRow["quote"]; total_cents: number; earliest_date: string | null;
  status: OfferRow["status"]; valid_until: string | null; created_at: string; sent_at: string | null;
};
type DbBooking = { id: string; offer_id: string; move_date: string; status: BookingRow["status"]; created_at: string };

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);
const date = (s: string | null) => (s ? new Date(s) : null);

function firmFromDb(r: DbFirm): FirmRow {
  return {
    id: r.id, slug: r.slug, name: r.name, legalName: r.legal_name, city: r.city, depotPlz: r.depot_plz,
    serviceRadiusKm: r.service_radius_km, tariff: r.tariff, autoSend: r.auto_send, ownerUserId: r.owner_user_id,
    approvedAt: date(r.approved_at), cancellationTerms: r.cancellation_terms ?? null,
    createdAt: new Date(r.created_at), updatedAt: new Date(r.updated_at),
  };
}
function firmPatchToDb(p: FirmPatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (p.slug !== undefined) out.slug = p.slug;
  if (p.name !== undefined) out.name = p.name;
  if (p.legalName !== undefined) out.legal_name = p.legalName;
  if (p.city !== undefined) out.city = p.city;
  if (p.depotPlz !== undefined) out.depot_plz = p.depotPlz;
  if (p.serviceRadiusKm !== undefined) out.service_radius_km = p.serviceRadiusKm;
  if (p.tariff !== undefined) out.tariff = p.tariff;
  if (p.autoSend !== undefined) out.auto_send = p.autoSend;
  if (p.ownerUserId !== undefined) out.owner_user_id = p.ownerUserId;
  if (p.cancellationTerms !== undefined) out.cancellation_terms = p.cancellationTerms;
  return out;
}
function requestFromDb(r: DbQuoteRequest): QuoteRequestRow {
  return {
    id: r.id, scanId: r.scan_id, firmId: r.firm_id, details: r.details, moveWindow: r.move_window, contact: r.contact,
    inventory: r.inventory, consentText: r.consent_text, consentAt: new Date(r.consent_at), status: r.status,
    redactedAt: date(r.redacted_at), createdAt: new Date(r.created_at),
  };
}
function offerFromDb(r: DbOffer): OfferRow {
  return {
    id: r.id, requestId: r.request_id, firmId: r.firm_id, quote: r.quote, totalCents: r.total_cents,
    earliestDate: r.earliest_date, status: r.status, validUntil: date(r.valid_until), createdAt: new Date(r.created_at),
    sentAt: date(r.sent_at),
  };
}
function offerPatchToDb(p: OfferPatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (p.quote !== undefined) out.quote = p.quote;
  if (p.totalCents !== undefined) out.total_cents = p.totalCents;
  if (p.earliestDate !== undefined) out.earliest_date = p.earliestDate;
  if (p.status !== undefined) out.status = p.status;
  if (p.validUntil !== undefined) out.valid_until = iso(p.validUntil);
  if (p.sentAt !== undefined) out.sent_at = iso(p.sentAt);
  return out;
}
function bookingFromDb(r: DbBooking): BookingRow {
  return { id: r.id, offerId: r.offer_id, moveDate: r.move_date, status: r.status, createdAt: new Date(r.created_at) };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`supabase: ${res.error.message}`);
  return res.data;
}

export class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  get client() {
    return this.db;
  }

  static fromServiceKey(url: string, serviceKey: string) {
    return new SupabaseStore(createClient(url, serviceKey, { auth: { persistSession: false } }));
  }

  async insertScan(s: NewScan) {
    const row = check(await this.db.from("scans").insert({
      share_slug: s.shareSlug, edit_token_hash: s.editTokenHash, device_id: s.deviceId, ip_hash: s.ipHash,
      locale: s.locale, country: s.country, frame_count: s.frameCount,
      frame_rooms: s.frameRooms ?? null,
      firm_id: s.firmId ?? null,
    }).select().single());
    return fromDb(row as DbScan);
  }
  async getScanById(id: string) {
    const r = check(await this.db.from("scans").select().eq("id", id).maybeSingle());
    return r ? fromDb(r as DbScan) : null;
  }
  async getScanBySlug(slug: string) {
    const r = check(await this.db.from("scans").select().eq("share_slug", slug).maybeSingle());
    return r ? fromDb(r as DbScan) : null;
  }
  async claimScanForAnalysis(id: string) {
    return Boolean(check(await this.db.rpc("claim_scan_for_analysis", { p_id: id })));
  }
  async updateScan(id: string, patch: ScanPatch) {
    check(await this.db.from("scans").update(patchToDb(patch)).eq("id", id));
  }
  async incrementShare(id: string) {
    check(await this.db.rpc("increment_share", { p_id: id }));
  }
  async countScansSince(by: ScanCountKey, since: Date) {
    const q = this.db.from("scans").select("id", { count: "exact", head: true }).gte("created_at", since.toISOString());
    const res =
      "deviceId" in by ? await q.eq("device_id", by.deviceId) : "ipHash" in by ? await q.eq("ip_hash", by.ipHash) : await q.eq("firm_id", by.firmId);
    if (res.error) throw new Error(`supabase: ${res.error.message}`);
    return res.count ?? 0;
  }
  async reserveBudget(day: string, micro: number, capMicro: number) {
    return Boolean(check(await this.db.rpc("reserve_ai_budget", { p_day: day, p_amount: toUsd(micro), p_cap: toUsd(capMicro) })));
  }
  async settleBudget(day: string, reserved: number, actual: number) {
    check(await this.db.rpc("settle_ai_budget", { p_day: day, p_reserved: toUsd(reserved), p_actual: toUsd(actual) }));
  }
  async spentMicroUsd(day: string) {
    const r = check(await this.db.from("ai_spend").select().eq("day", day).maybeSingle()) as
      { usd: string; reserved_usd: string } | null;
    return { spent: r ? toMicro(r.usd) : 0, reserved: r ? toMicro(r.reserved_usd) : 0 };
  }
  async upsertWaitlist(w: WaitlistEntry) {
    check(await this.db.from("waitlist").upsert({
      email: w.email, country: w.country, plz: w.plz, move_month: w.moveMonth, locale: w.locale, scan_id: w.scanId,
    }, { onConflict: "email,country" }));
  }
  async upsertProviderInterest(p: ProviderInterest) {
    check(await this.db.from("provider_interest").upsert({
      kind: p.kind, name: p.name, email: p.email, phone: p.phone, plz: p.plz, vehicle: p.vehicle,
    }, { onConflict: "email" }));
  }
  async listScansForCleanup(before: Date, limit: number) {
    const rows = check(await this.db.from("scans").select().lt("created_at", before.toISOString())
      .is("frames_deleted_at", null).limit(limit));
    return (rows as DbScan[]).map(fromDb);
  }
  async listQueuedScans(limit: number) {
    const rows = check(await this.db.from("scans").select().eq("status", "queued")
      .order("created_at", { ascending: true }).limit(limit));
    return (rows as DbScan[]).map(fromDb);
  }
  async isAdmin(userId: string) {
    return Boolean(check(await this.db.from("admins").select("user_id").eq("user_id", userId).maybeSingle()));
  }
  async adminSnapshot(since: Date): Promise<AdminSnapshot> {
    const iso = since.toISOString();
    const [scans, spend, waitlist, providers] = await Promise.all([
      this.db.from("scans").select("id,status,share_count,country,created_at").gte("created_at", iso).limit(50_000),
      this.db.from("ai_spend").select("day,usd").gte("day", iso.slice(0, 10)).order("day"),
      this.db.from("waitlist").select("country,plz,scan_id").gte("created_at", iso).limit(50_000),
      this.db.from("provider_interest").select("kind,plz").gte("created_at", iso).limit(50_000),
    ]);
    return {
      scans: (check(scans) as { id: string; status: ScanRow["status"]; share_count: number; country: string | null; created_at: string }[])
        .map((r) => ({ id: r.id, status: r.status, shareCount: r.share_count, country: r.country, createdAt: new Date(r.created_at) })),
      spend: (check(spend) as { day: string; usd: string }[]).map((r) => ({ day: r.day, microUsd: toMicro(r.usd) })),
      waitlist: (check(waitlist) as { country: string; plz: string | null; scan_id: string | null }[])
        .map((r) => ({ country: r.country, plz: r.plz, scanId: r.scan_id })),
      providers: check(providers) as { kind: ProviderInterest["kind"]; plz: string }[],
    };
  }

  async insertFirm(f: NewFirm) {
    const row = check(await this.db.from("firms").insert({
      slug: f.slug, name: f.name, legal_name: f.legalName, city: f.city, depot_plz: f.depotPlz,
      service_radius_km: f.serviceRadiusKm, tariff: f.tariff, auto_send: f.autoSend ?? true,
      owner_user_id: f.ownerUserId ?? null, approved_at: iso(f.approvedAt), cancellation_terms: f.cancellationTerms ?? null,
    }).select().single());
    return firmFromDb(row as DbFirm);
  }
  async getFirmById(id: string) {
    const r = check(await this.db.from("firms").select().eq("id", id).maybeSingle());
    return r ? firmFromDb(r as DbFirm) : null;
  }
  async getFirmBySlug(slug: string) {
    const r = check(await this.db.from("firms").select().eq("slug", slug).maybeSingle());
    return r ? firmFromDb(r as DbFirm) : null;
  }
  async getFirmByOwner(userId: string) {
    const r = check(await this.db.from("firms").select().eq("owner_user_id", userId).maybeSingle());
    return r ? firmFromDb(r as DbFirm) : null;
  }
  async updateFirm(id: string, patch: FirmPatch) {
    check(await this.db.from("firms").update(firmPatchToDb(patch)).eq("id", id));
  }
  async listFirmsForMatching() {
    const rows = check(await this.db.from("firms").select().not("approved_at", "is", null).order("created_at", { ascending: true }).limit(5_000));
    return (rows as DbFirm[]).map(firmFromDb);
  }
  async listPendingFirms() {
    const rows = check(await this.db.from("firms").select().is("approved_at", null).order("created_at", { ascending: true }).limit(500));
    return (rows as DbFirm[]).map(firmFromDb);
  }
  async approveFirm(id: string, at: Date) {
    const rows = check(await this.db.from("firms").update({ approved_at: at.toISOString() }).eq("id", id).is("approved_at", null).select("id"));
    return Array.isArray(rows) && rows.length > 0;
  }

  async insertQuoteRequest(q: NewQuoteRequest) {
    const row = check(await this.db.from("quote_requests").insert({
      scan_id: q.scanId, firm_id: q.firmId ?? null, details: q.details, move_window: q.moveWindow, contact: q.contact,
      inventory: q.inventory, consent_text: q.consentText, consent_at: q.consentAt.toISOString(), status: q.status ?? "open",
    }).select().single());
    return requestFromDb(row as DbQuoteRequest);
  }
  async getQuoteRequest(id: string) {
    const r = check(await this.db.from("quote_requests").select().eq("id", id).maybeSingle());
    return r ? requestFromDb(r as DbQuoteRequest) : null;
  }
  async updateQuoteRequest(id: string, patch: QuoteRequestPatch) {
    if (patch.status === undefined) return;
    check(await this.db.from("quote_requests").update({ status: patch.status }).eq("id", id));
  }
  async transitionQuoteRequest(id: string, from: RequestStatus, to: RequestStatus) {
    const rows = check(await this.db.from("quote_requests").update({ status: to }).eq("id", id).eq("status", from).select("id"));
    return Array.isArray(rows) && rows.length > 0;
  }
  async listQuoteRequestsForScan(scanId: string) {
    const rows = check(await this.db.from("quote_requests").select().eq("scan_id", scanId).order("created_at", { ascending: false }).limit(100));
    return (rows as DbQuoteRequest[]).map(requestFromDb);
  }
  async redactQuoteRequest(id: string, at: Date) {
    check(await this.db.rpc("redact_quote_request", { p_id: id, p_at: at.toISOString() }));
  }
  async listQuoteRequestsForFirm(firmId: string, opts: { status?: RequestStatus } = {}) {
    const offered = (check(await this.db.from("offers").select("request_id").eq("firm_id", firmId)) as { request_id: string }[])
      .map((o) => o.request_id);
    // ids come from our own uuid column, so interpolating them into the filter is safe
    const filter = [`firm_id.eq.${firmId}`, ...(offered.length ? [`id.in.(${offered.join(",")})`] : [])].join(",");
    let q = this.db.from("quote_requests").select().or(filter);
    if (opts.status) q = q.eq("status", opts.status);
    const rows = check(await q.order("created_at", { ascending: false }).limit(1_000));
    return (rows as DbQuoteRequest[]).map(requestFromDb);
  }

  async upsertOffer(o: NewOffer) {
    const row = check(await this.db.from("offers").upsert({
      request_id: o.requestId, firm_id: o.firmId, quote: o.quote, total_cents: o.totalCents,
      earliest_date: o.earliestDate ?? null, status: o.status ?? "draft", valid_until: iso(o.validUntil), sent_at: iso(o.sentAt),
    }, { onConflict: "request_id,firm_id" }).select().single());
    return offerFromDb(row as DbOffer);
  }
  async getOffer(id: string) {
    const r = check(await this.db.from("offers").select().eq("id", id).maybeSingle());
    return r ? offerFromDb(r as DbOffer) : null;
  }
  async listOffersForRequest(requestId: string) {
    const rows = check(await this.db.from("offers").select().eq("request_id", requestId).order("created_at", { ascending: true }));
    return (rows as DbOffer[]).map(offerFromDb);
  }
  async updateOffer(id: string, patch: OfferPatch) {
    check(await this.db.from("offers").update(offerPatchToDb(patch)).eq("id", id));
  }

  async updateOfferIfStatus(id: string, allowed: OfferStatus[], patch: OfferPatch) {
    const rows = check(await this.db.from("offers").update(offerPatchToDb(patch)).eq("id", id).in("status", allowed).select("id"));
    return Array.isArray(rows) && rows.length > 0;
  }

  async insertBooking(b: NewBooking) {
    const res = await this.db.from("bookings").insert({
      offer_id: b.offerId, move_date: b.moveDate, status: b.status ?? "requested",
    }).select().single();
    // unique_violation on offer_id: the offer is already booked
    if (res.error?.code === "23505") return null;
    return bookingFromDb(check(res) as DbBooking);
  }
  async getBookingByOffer(offerId: string) {
    const r = check(await this.db.from("bookings").select().eq("offer_id", offerId).maybeSingle());
    return r ? bookingFromDb(r as DbBooking) : null;
  }
  async bookOffer(b: BookOfferInput): Promise<BookOfferResult> {
    const r = check(await this.db.rpc("book_offer", {
      p_offer: b.offerId, p_move_date: b.moveDate, p_total_cents: b.totalCents, p_now: b.now.toISOString(),
    })) as { kind: BookOfferResult["kind"]; booking?: DbBooking } | null;
    if (!r) throw new Error("supabase: book_offer returned nothing");
    if ((r.kind === "booked" || r.kind === "existing") && r.booking) return { kind: r.kind, booking: bookingFromDb(r.booking) };
    if (r.kind === "conflict" || r.kind === "not_found") return { kind: r.kind };
    throw new Error(`supabase: unexpected book_offer result ${JSON.stringify(r.kind)}`);
  }
  async updateBookingIfStatus(id: string, allowed: BookingStatus[], status: BookingStatus) {
    const rows = check(await this.db.from("bookings").update({ status }).eq("id", id).in("status", allowed).select("id"));
    return Array.isArray(rows) && rows.length > 0;
  }
}
