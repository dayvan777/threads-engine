import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { newFirm, newRequest, newScan, QUOTE } from "../fixtures";

const offerOf = (requestId: string, firmId: string, o = {}) => ({ requestId, firmId, quote: QUOTE, totalCents: 40000, ...o });

describe("MemoryStore marketplace contract", () => {
  it("stores a firm and finds it by id, slug and owner", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm({ slug: "mueller", ownerUserId: "u1" }));
    expect(f.autoSend).toBe(true);
    expect(await s.getFirmById(f.id)).toEqual(f);
    expect((await s.getFirmBySlug("mueller"))!.id).toBe(f.id);
    expect((await s.getFirmByOwner("u1"))!.id).toBe(f.id);
    expect(await s.getFirmBySlug("nope")).toBeNull();
    expect(await s.getFirmByOwner("u2")).toBeNull();
  });

  it("rejects a duplicate slug or owner", async () => {
    const s = new MemoryStore();
    await s.insertFirm(newFirm({ slug: "mueller", ownerUserId: "u1" }));
    await expect(s.insertFirm(newFirm({ slug: "mueller" }))).rejects.toThrow();
    await expect(s.insertFirm(newFirm({ ownerUserId: "u1" }))).rejects.toThrow();
  });

  it("patches a firm and bumps updatedAt", async () => {
    let now = new Date("2026-12-01T00:00:00Z");
    const s = new MemoryStore(() => now);
    const f = await s.insertFirm(newFirm());
    now = new Date("2026-12-02T00:00:00Z");
    await s.updateFirm(f.id, { autoSend: false, serviceRadiusKm: 80 });
    const g = (await s.getFirmById(f.id))!;
    expect(g.autoSend).toBe(false);
    expect(g.serviceRadiusKm).toBe(80);
    expect(g.name).toBe(f.name);
    expect(g.updatedAt).toEqual(now);
    expect(g.createdAt).toEqual(f.createdAt);
  });

  it("lists all firms with tariffs for matching", async () => {
    const s = new MemoryStore();
    await s.insertFirm(newFirm());
    await s.insertFirm(newFirm());
    const all = await s.listFirmsForMatching();
    expect(all).toHaveLength(2);
    expect(all[0]!.tariff.pricePerM3Eur).toBe(40);
  });

  it("tags a scan with the firm that sent the customer", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm());
    const a = await s.insertScan(newScan({ firmId: f.id }));
    const b = await s.insertScan(newScan());
    expect((await s.getScanById(a.id))!.firmId).toBe(f.id);
    expect((await s.getScanById(b.id))!.firmId).toBeNull();
  });

  it("round-trips a quote request with consent and defaults to open", async () => {
    const s = new MemoryStore();
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    expect(r.status).toBe("open");
    expect(r.firmId).toBeNull();
    const got = (await s.getQuoteRequest(r.id))!;
    expect(got.consentAt).toEqual(new Date("2026-12-07T10:00:00Z"));
    expect(got.consentText).toContain("zu");
    expect(got.details.from.street).toBe("Kaiserstr. 1");
    expect(await s.getQuoteRequest(crypto.randomUUID())).toBeNull();
  });

  it("lists requests for a firm by own link or offer, newest first, filtered by status", async () => {
    let now = new Date("2026-12-01T00:00:00Z");
    const s = new MemoryStore(() => now);
    const f = await s.insertFirm(newFirm());
    const other = await s.insertFirm(newFirm());
    // one open request per scan: each request has its own scan
    const scan = async () => (await s.insertScan(newScan())).id;
    const own = await s.insertQuoteRequest(newRequest(await scan(), { firmId: f.id }));
    now = new Date("2026-12-02T00:00:00Z");
    const offered = await s.insertQuoteRequest(newRequest(await scan()));
    now = new Date("2026-12-03T00:00:00Z");
    const unrelated = await s.insertQuoteRequest(newRequest(await scan()));
    const foreign = await s.insertQuoteRequest(newRequest(await scan(), { firmId: other.id }));
    await s.upsertOffer(offerOf(offered.id, f.id));
    await s.upsertOffer(offerOf(unrelated.id, other.id));
    expect((await s.listQuoteRequestsForFirm(f.id)).map((r) => r.id)).toEqual([offered.id, own.id]);
    await s.upsertOffer(offerOf(own.id, f.id)); // own request with offer is not duplicated
    expect(await s.listQuoteRequestsForFirm(f.id)).toHaveLength(2);
    expect((await s.listQuoteRequestsForFirm(other.id)).map((r) => r.id).sort()).toEqual([unrelated.id, foreign.id].sort());
    expect(await s.listQuoteRequestsForFirm(f.id, { status: "booked" })).toEqual([]);
  });

  it("upserts one offer per request and firm", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm());
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const a = await s.upsertOffer(offerOf(r.id, f.id, { status: "draft" }));
    expect(a.status).toBe("draft");
    expect(a.sentAt).toBeNull();
    expect(a.earliestDate).toBeNull();
    const b = await s.upsertOffer(offerOf(r.id, f.id, { totalCents: 45000, status: "sent", sentAt: new Date("2026-12-07T11:00:00Z") }));
    expect(b.id).toBe(a.id);
    expect(b.createdAt).toEqual(a.createdAt);
    expect(b.totalCents).toBe(45000);
    expect(await s.listOffersForRequest(r.id)).toHaveLength(1);
    expect((await s.getOffer(a.id))!.status).toBe("sent");
  });

  it("updates an offer", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm());
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const o = await s.upsertOffer(offerOf(r.id, f.id, { status: "draft" }));
    await s.updateOffer(o.id, { status: "sent", sentAt: new Date("2026-12-07T12:00:00Z"), earliestDate: "2027-01-12" });
    const got = (await s.getOffer(o.id))!;
    expect(got.status).toBe("sent");
    expect(got.earliestDate).toBe("2027-01-12");
    expect(got.totalCents).toBe(40000);
  });

  it("books an offer once", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm());
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const o = await s.upsertOffer(offerOf(r.id, f.id, { status: "sent" }));
    const b = await s.insertBooking({ offerId: o.id, moveDate: "2027-01-12" });
    expect(b!.status).toBe("requested");
    expect(await s.insertBooking({ offerId: o.id, moveDate: "2027-01-13" })).toBeNull();
    expect((await s.getBookingByOffer(o.id))!.moveDate).toBe("2027-01-12");
    expect(await s.getBookingByOffer(crypto.randomUUID())).toBeNull();
  });

  it("leaves fields untouched when a patch key is undefined (like Supabase)", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm({ name: "Keep" }));
    await s.updateFirm(f.id, { name: undefined, autoSend: false });
    expect((await s.getFirmById(f.id))!.name).toBe("Keep");
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const o = await s.upsertOffer(offerOf(r.id, f.id, { status: "sent", earliestDate: "2027-01-12" }));
    await s.updateOffer(o.id, { status: undefined, earliestDate: undefined, totalCents: 1 });
    const got = (await s.getOffer(o.id))!;
    expect(got.status).toBe("sent");
    expect(got.earliestDate).toBe("2027-01-12");
    expect(got.totalCents).toBe(1);
  });

  it("updates the status of a quote request", async () => {
    const s = new MemoryStore();
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    await s.updateQuoteRequest(r.id, { status: undefined });
    expect((await s.getQuoteRequest(r.id))!.status).toBe("open");
    await s.updateQuoteRequest(r.id, { status: "booked" });
    expect((await s.getQuoteRequest(r.id))!.status).toBe("booked");
  });

  it("transitions a request status only from the expected one", async () => {
    const s = new MemoryStore();
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    expect(await s.transitionQuoteRequest(r.id, "open", "booked")).toBe(true);
    expect(await s.transitionQuoteRequest(r.id, "open", "booked")).toBe(false);
    expect((await s.getQuoteRequest(r.id))!.status).toBe("booked");
    expect(await s.transitionQuoteRequest(crypto.randomUUID(), "open", "booked")).toBe(false);
    expect((await s.listQuoteRequestsForScan(scan.id)).map((x) => x.id)).toEqual([r.id]);
  });

  it("updates an offer only while its status is allowed", async () => {
    const s = new MemoryStore();
    const f = await s.insertFirm(newFirm());
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const o = await s.upsertOffer(offerOf(r.id, f.id, { status: "accepted" }));
    expect(await s.updateOfferIfStatus(o.id, ["draft", "sent"], { status: "declined", totalCents: 1 })).toBe(false);
    expect((await s.getOffer(o.id))!).toMatchObject({ status: "accepted", totalCents: 40000 });
    expect(await s.updateOfferIfStatus(o.id, ["accepted"], { status: "declined", totalCents: undefined })).toBe(true);
    expect((await s.getOffer(o.id))!).toMatchObject({ status: "declined", totalCents: 40000 });
    expect(await s.updateOfferIfStatus(crypto.randomUUID(), ["draft"], { status: "sent" })).toBe(false);
  });
});

describe("MemoryStore marketplace contract (approval, snapshot, redaction, atomic booking)", () => {
  const NOW = new Date("2026-12-07T10:00:00Z");
  const sentOffer = (requestId: string, firmId: string, o = {}) =>
    offerOf(requestId, firmId, { status: "sent", sentAt: NOW, validUntil: new Date("2026-12-10T10:00:00Z"), ...o });

  it("matches only approved firms; pending firms are listed oldest first and approved once", async () => {
    let now = new Date("2026-12-01T00:00:00Z");
    const s = new MemoryStore(() => now);
    const ok = await s.insertFirm(newFirm());
    const a = await s.insertFirm(newFirm({ approvedAt: null }));
    now = new Date("2026-12-02T00:00:00Z");
    const b = await s.insertFirm(newFirm({ approvedAt: undefined }));
    expect(b.approvedAt).toBeNull();
    expect((await s.listFirmsForMatching()).map((f) => f.id)).toEqual([ok.id]);
    expect((await s.listPendingFirms()).map((f) => f.id)).toEqual([a.id, b.id]);
    expect(await s.approveFirm(a.id, NOW)).toBe(true);
    expect(await s.approveFirm(a.id, new Date("2027-01-01T00:00:00Z"))).toBe(false);
    expect(await s.approveFirm(crypto.randomUUID(), NOW)).toBe(false);
    expect((await s.getFirmById(a.id))!.approvedAt).toEqual(NOW);
    expect((await s.listFirmsForMatching()).map((f) => f.id).sort()).toEqual([ok.id, a.id].sort());
    expect((await s.listPendingFirms()).map((f) => f.id)).toEqual([b.id]);
  });

  it("checks the slug format and the length of cancellation terms like the table", async () => {
    const s = new MemoryStore();
    await expect(s.insertFirm(newFirm({ slug: "ab" }))).rejects.toThrow();
    await expect(s.insertFirm(newFirm({ slug: "a".repeat(41) }))).rejects.toThrow();
    await expect(s.insertFirm(newFirm({ cancellationTerms: "x".repeat(501) }))).rejects.toThrow();
    const f = await s.insertFirm(newFirm({ cancellationTerms: "Kostenlos bis 14 Tage vorher." }));
    expect(f.cancellationTerms).toBe("Kostenlos bis 14 Tage vorher.");
    expect((await s.insertFirm(newFirm())).cancellationTerms).toBeNull();
    await s.updateFirm(f.id, { cancellationTerms: null });
    expect((await s.getFirmById(f.id))!.cancellationTerms).toBeNull();
  });

  it("keeps the inventory snapshot of a request and allows one open request per scan", async () => {
    const s = new MemoryStore();
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    expect(r.inventory.items).toHaveLength(3);
    expect(r.redactedAt).toBeNull();
    await expect(s.insertQuoteRequest(newRequest(scan.id))).rejects.toThrow();
    expect(await s.transitionQuoteRequest(r.id, "open", "closed")).toBe(true);
    expect((await s.insertQuoteRequest(newRequest(scan.id))).status).toBe("open");
  });

  it("redacts contact and streets, keeps the rest and the first redaction time", async () => {
    const s = new MemoryStore();
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    await s.redactQuoteRequest(r.id, NOW);
    await s.redactQuoteRequest(r.id, new Date("2027-01-01T00:00:00Z"));
    const got = (await s.getQuoteRequest(r.id))!;
    expect(got.contact).toEqual({ name: "", phone: "", email: "" });
    expect(got.details.from).toMatchObject({ street: "", plz: "76131", floor: 2 });
    expect(got.details.to).toMatchObject({ street: "", plz: "76829" });
    expect(got.inventory.items).toHaveLength(3);
    expect(got.redactedAt).toEqual(NOW);
  });

  it("books atomically: request booked, offer accepted, other offers declined; a repeat returns the booking", async () => {
    const s = new MemoryStore(() => NOW);
    const [f1, f2, f3] = [await s.insertFirm(newFirm()), await s.insertFirm(newFirm()), await s.insertFirm(newFirm())];
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const a = await s.upsertOffer(sentOffer(r.id, f1.id));
    const b = await s.upsertOffer(sentOffer(r.id, f2.id));
    const c = await s.upsertOffer(offerOf(r.id, f3.id, { status: "draft" }));
    const res = await s.bookOffer({ offerId: a.id, moveDate: "2027-01-12", totalCents: 40000, now: NOW });
    expect(res.kind).toBe("booked");
    if (res.kind !== "booked") return;
    expect(res.booking).toMatchObject({ offerId: a.id, moveDate: "2027-01-12", status: "requested" });
    expect((await s.getQuoteRequest(r.id))!.status).toBe("booked");
    expect((await s.getOffer(a.id))!.status).toBe("accepted");
    expect((await s.getOffer(b.id))!.status).toBe("declined");
    expect((await s.getOffer(c.id))!.status).toBe("declined");
    const again = await s.bookOffer({ offerId: a.id, moveDate: "2027-01-13", totalCents: 1, now: NOW });
    expect(again).toEqual({ kind: "existing", booking: res.booking });
    expect(await s.bookOffer({ offerId: b.id, moveDate: "2027-01-12", totalCents: 40000, now: NOW })).toEqual({ kind: "conflict" });
    expect(await s.bookOffer({ offerId: crypto.randomUUID(), moveDate: "2027-01-12", totalCents: 40000, now: NOW })).toEqual({ kind: "not_found" });
  });

  it("refuses a booking at another total, after expiry, of a draft, or of a request that is not open", async () => {
    const s = new MemoryStore(() => NOW);
    const f = await s.insertFirm(newFirm());
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const o = await s.upsertOffer(sentOffer(r.id, f.id));
    const go = (over: Partial<{ totalCents: number; now: Date }> = {}) =>
      s.bookOffer({ offerId: o.id, moveDate: "2027-01-12", totalCents: 40000, now: NOW, ...over });
    expect(await go({ totalCents: 40100 })).toEqual({ kind: "conflict" });
    expect(await go({ now: new Date("2026-12-10T10:00:01Z") })).toEqual({ kind: "conflict" });
    await s.updateOffer(o.id, { status: "draft" });
    expect(await go()).toEqual({ kind: "conflict" });
    await s.updateOffer(o.id, { status: "sent" });
    await s.transitionQuoteRequest(r.id, "open", "closed");
    expect(await go()).toEqual({ kind: "conflict" });
    expect(s.bookings.size).toBe(0);
    expect((await s.getOffer(o.id))!.status).toBe("sent");
  });

  it("changes a booking's status only from an allowed one", async () => {
    const s = new MemoryStore(() => NOW);
    const f = await s.insertFirm(newFirm());
    const scan = await s.insertScan(newScan());
    const r = await s.insertQuoteRequest(newRequest(scan.id));
    const o = await s.upsertOffer(sentOffer(r.id, f.id));
    const res = await s.bookOffer({ offerId: o.id, moveDate: "2027-01-12", totalCents: 40000, now: NOW });
    if (res.kind !== "booked") throw new Error("expected a booking");
    expect(await s.updateBookingIfStatus(res.booking.id, ["requested"], "confirmed")).toBe(true);
    expect(await s.updateBookingIfStatus(res.booking.id, ["requested"], "cancelled")).toBe(false);
    expect((await s.getBookingByOffer(o.id))!.status).toBe("confirmed");
    expect(await s.updateBookingIfStatus(crypto.randomUUID(), ["requested"], "confirmed")).toBe(false);
  });
});
