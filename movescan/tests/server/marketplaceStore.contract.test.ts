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
    const scan = await s.insertScan(newScan());
    const own = await s.insertQuoteRequest(newRequest(scan.id, { firmId: f.id }));
    now = new Date("2026-12-02T00:00:00Z");
    const offered = await s.insertQuoteRequest(newRequest(scan.id));
    now = new Date("2026-12-03T00:00:00Z");
    const unrelated = await s.insertQuoteRequest(newRequest(scan.id));
    const foreign = await s.insertQuoteRequest(newRequest(scan.id, { firmId: other.id }));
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
