import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { computeTotals } from "@/domain/totals";
import { ServiceError } from "@/server/scans/service";
import {
  CONSENT_TEXT_DE, CONSENT_TEXT_EN, bookOffer, createQuoteRequest, declineRequest, firmInbox, firmRequestDetail, listOffers,
  onboardFirm, requireFirm, sendOffer, updateFirmSettings, updateTariff, ensureDemoFirms, DEFAULT_TARIFF, type MarketDeps,
  firmBookings, tariffExample, linkScansThisMonth, berlinMidnight, approveFirm, pendingFirms, withdrawQuoteRequest,
  latestQuoteRequest, respondToBooking, slugify, slugCandidate,
} from "@/server/market";
import { FIXTURE, newScan } from "../fixtures";
import { TARIFF, newFirm } from "../fixtures";

const NOW = new Date("2026-12-07T10:00:00Z");
const TOKEN = "edit-token";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

function mk(over: Partial<MarketDeps> = {}) {
  const store = new MemoryStore(() => NOW);
  const deps: MarketDeps = { store, now: () => NOW, ...over };
  return { store, deps };
}

async function doneScan(store: MemoryStore, o: Parameters<typeof newScan>[0] = {}) {
  const s = await store.insertScan(newScan({ editTokenHash: sha(TOKEN), ...o }));
  await store.updateScan(s.id, { status: "done", items: FIXTURE, totals: computeTotals(FIXTURE) });
  return s;
}

const addr = (plz: string, o = {}) => ({ street: "Kaiserstraße 12", plz, floor: 2, elevator: false, parkingPermit: false, ...o });
const baseInput = (o: Record<string, unknown> = {}) => ({
  from: addr("76131"),
  to: addr("76829", { street: "Hauptstraße 5", floor: 0, elevator: true }),
  wantsBoxes: false,
  window: { earliest: "2026-12-20", latest: "2026-12-30" },
  contact: { name: "Anna Beispiel", phone: "+49 721 000000", email: "anna@example.de" },
  consent: true,
  consentText: CONSENT_TEXT_DE,
  ...o,
});

const firmAt = (store: MemoryStore, depotPlz: string, pricePerM3Eur: number, o = {}) =>
  store.insertFirm(newFirm({ depotPlz, tariff: { ...TARIFF, pricePerM3Eur }, ...o }));

const full = async (p: ReturnType<typeof firmRequestDetail>) => {
  const d = await p;
  if (d.redacted) throw new Error("expected full detail");
  return d;
};
/** Books with the offer's current total, as the clients send it. */
const book = async (deps: MarketDeps, offerId: string, moveDate: string, editToken = TOKEN) =>
  bookOffer(deps, { offerId, editToken, moveDate, totalCents: (await deps.store.getOffer(offerId).catch(() => null))?.totalCents ?? 0 });
const code = (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof ServiceError ? e.code : "other"));

describe("firm onboarding and settings", () => {
  const input = { name: "Umzüge Süd & Söhne", legalName: "Süd GmbH", city: "Karlsruhe", depotPlz: "76131", serviceRadiusKm: 40 };

  it("creates a firm with derived slug, default tariff and autoSend on", async () => {
    const { deps, store } = mk();
    const f = await onboardFirm(deps, "u1", input);
    expect(f.slug).toBe("umzuege-sued-soehne");
    expect(f.ownerUserId).toBe("u1");
    expect(f.tariff).toEqual(DEFAULT_TARIFF);
    expect(f.autoSend).toBe(true);
    expect((await store.getFirmByOwner("u1"))!.id).toBe(f.id);
  });

  it("makes the slug unique with a numeric suffix", async () => {
    const { deps } = mk();
    await onboardFirm(deps, "u1", input);
    const b = await onboardFirm(deps, "u2", input);
    const c = await onboardFirm(deps, "u3", input);
    expect(b.slug).toBe("umzuege-sued-soehne-2");
    expect(c.slug).toBe("umzuege-sued-soehne-3");
  });

  it("rejects a second firm for the same user, unknown PLZ and bad radius", async () => {
    const { deps } = mk();
    await onboardFirm(deps, "u1", input);
    expect(await code(onboardFirm(deps, "u1", input))).toBe("conflict");
    expect(await code(onboardFirm(deps, "u2", { ...input, depotPlz: "00000" }))).toBe("invalid");
    expect(await code(onboardFirm(deps, "u2", { ...input, serviceRadiusKm: 4 }))).toBe("invalid");
    expect(await code(onboardFirm(deps, "u2", { ...input, serviceRadiusKm: 151 }))).toBe("invalid");
    expect(await code(onboardFirm(deps, "u2", { ...input, name: "x" }))).toBe("invalid");
  });

  it("requireFirm returns the firm or forbidden", async () => {
    const { deps } = mk();
    const f = await onboardFirm(deps, "u1", input);
    expect((await requireFirm(deps, "u1")).id).toBe(f.id);
    expect(await code(requireFirm(deps, "u2"))).toBe("forbidden");
    expect(await code(requireFirm(deps, null))).toBe("unauthorized");
  });

  it("updates the tariff (validated) and settings", async () => {
    const { deps, store } = mk();
    const f = await onboardFirm(deps, "u1", input);
    const t = await updateTariff(deps, f, { ...DEFAULT_TARIFF, pricePerM3Eur: 55 });
    expect(t.pricePerM3Eur).toBe(55);
    expect((await store.getFirmById(f.id))!.tariff.pricePerM3Eur).toBe(55);
    expect(await code(updateTariff(deps, f, { pricePerM3Eur: -1 }))).toBe("invalid");
    const s = await updateFirmSettings(deps, f, { autoSend: false, serviceRadiusKm: 80 });
    expect(s).toEqual({ autoSend: false, serviceRadiusKm: 80, cancellationTerms: null });
    expect((await store.getFirmById(f.id))!.autoSend).toBe(false);
    expect(await code(updateFirmSettings(deps, f, { serviceRadiusKm: 3 }))).toBe("invalid");
    expect(await code(updateFirmSettings(deps, f, {}))).toBe("invalid");
  });
});

describe("demo firms", () => {
  it("seeds three firms once", async () => {
    const { store } = mk();
    await ensureDemoFirms(store);
    await ensureDemoFirms(store);
    const all = await store.listFirmsForMatching();
    expect(all.map((f) => f.slug).sort()).toEqual(["hansen-soehne", "kiez-transporte", "umzuege-nord"]);
    const nord = all.find((f) => f.slug === "umzuege-nord")!;
    expect(nord).toMatchObject({ depotPlz: "13187", serviceRadiusKm: 40, ownerUserId: "demo-firm" });
    expect(nord.tariff).toEqual({
      pricePerM3Eur: 48, includedKm: 0, pricePerKmEur: 2.4, floorSurchargePerM3Eur: 2.5, disassemblyPerItemEur: 60,
      parkingPermitEur: 105, boxPriceEur: expect.any(Number), minimumPriceEur: 390, includes: { montage: false, boxes: 40, parking: false },
    });
    const kiez = all.find((f) => f.slug === "kiez-transporte")!;
    expect(kiez.depotPlz).toBe("12047");
    expect(kiez.tariff.pricePerM3Eur).toBeLessThan(48);
    expect(kiez.tariff.includes).toMatchObject({ montage: false, parking: false });
    const hansen = all.find((f) => f.slug === "hansen-soehne")!;
    expect(hansen.depotPlz).toBe("10247");
    expect(hansen.tariff.pricePerM3Eur).toBeGreaterThan(48);
    expect(hansen.tariff.includes).toEqual({ montage: true, boxes: 50, parking: true });
  });

  it("gives three offers for a Berlin move", async () => {
    const { store, deps } = mk();
    await ensureDemoFirms(store);
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, {
      scanId: scan.id, editToken: TOKEN, input: baseInput({ from: addr("10405"), to: addr("13187", { floor: 0 }) }),
    });
    expect(r.offersExpected).toBe(3);
  });
});

describe("createQuoteRequest", () => {
  it("validates ownership: wrong token forbidden, unknown scan not_found", async () => {
    const { store, deps } = mk();
    const scan = await doneScan(store);
    expect(await code(createQuoteRequest(deps, { scanId: scan.id, editToken: "bad", input: baseInput() }))).toBe("forbidden");
    expect(await code(createQuoteRequest(deps, { scanId: crypto.randomUUID(), editToken: TOKEN, input: baseInput() }))).toBe("not_found");
  });

  it("requires a finished scan", async () => {
    const { store, deps } = mk();
    const s = await store.insertScan(newScan({ editTokenHash: sha(TOKEN) }));
    expect(await code(createQuoteRequest(deps, { scanId: s.id, editToken: TOKEN, input: baseInput() }))).toBe("conflict");
  });

  it("requires consent: literal true and the exact text of the scan locale", async () => {
    const { store, deps } = mk();
    const scan = await doneScan(store);
    const go = (o: Record<string, unknown>) => code(createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput(o) }));
    expect(await go({ consent: false })).toBe("invalid");
    expect(await go({ consentText: "Ich stimme zu" })).toBe("invalid");
    expect(await go({ consentText: CONSENT_TEXT_EN })).toBe("invalid"); // de scan
    const en = await doneScan(store, { locale: "en" });
    expect(await code(createQuoteRequest(deps, { scanId: en.id, editToken: TOKEN, input: baseInput({ consentText: CONSENT_TEXT_EN }) }))).toBe("ok");
    expect(await code(createQuoteRequest(deps, { scanId: en.id, editToken: TOKEN, input: baseInput() }))).toBe("invalid");
  });

  it("validates addresses, window and contact", async () => {
    const { store, deps } = mk();
    const scan = await doneScan(store);
    const go = (o: Record<string, unknown>) => code(createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput(o) }));
    expect(await go({ from: addr("00000") })).toBe("invalid");
    expect(await go({ from: addr("76131", { street: "ab" }) })).toBe("invalid");
    expect(await go({ from: addr("76131", { floor: 31 }) })).toBe("invalid");
    expect(await go({ window: { earliest: "2026-12-06", latest: "2026-12-30" } })).toBe("invalid"); // past
    expect(await go({ window: { earliest: "2026-12-20", latest: "2028-01-01" } })).toBe("invalid"); // > 365 d
    expect(await go({ window: { earliest: "2026-12-30", latest: "2026-12-20" } })).toBe("invalid");
    expect(await go({ window: { earliest: "2026-02-31", latest: "2026-12-20" } })).toBe("invalid");
    expect(await go({ window: { earliest: "2026-12-07", latest: "2026-12-07" } })).toBe("ok");
    expect(await go({ contact: { name: "A", phone: "+49 721 000000", email: "a@b.de" } })).toBe("invalid");
    expect(await go({ contact: { name: "Anna", phone: "abc", email: "a@b.de" } })).toBe("invalid");
    expect(await go({ contact: { name: "Anna", phone: "+49 721 000000", email: "nope" } })).toBe("invalid");
  });

  it("matches only firms whose depot is within their radius of the from PLZ", async () => {
    const { store, deps } = mk();
    const near = await firmAt(store, "76131", 40);
    await firmAt(store, "10115", 30); // Berlin: far away
    await firmAt(store, "76829", 45, { serviceRadiusKm: 5 }); // Landau, radius too small for 76131
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    expect(r.offersExpected).toBe(1);
    const offers = await store.listOffersForRequest(r.requestId);
    expect(offers.map((o) => o.firmId)).toEqual([near.id]);
  });

  it("takes the 3 cheapest of 4 matching firms", async () => {
    const { store, deps } = mk();
    const prices = [60, 30, 50, 40];
    const firms = [];
    for (const p of prices) firms.push(await firmAt(store, "76131", p));
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    expect(r.offersExpected).toBe(3);
    const offers = await store.listOffersForRequest(r.requestId);
    expect(offers.map((o) => o.firmId).sort()).toEqual([firms[1]!.id, firms[2]!.id, firms[3]!.id].sort());
    expect(offers.every((o) => o.totalCents === Math.round(o.quote.totalEur * 100))).toBe(true);
  });

  it("uses each firm's own distances", async () => {
    const { store, deps } = mk();
    const a = await firmAt(store, "76131", 40, { tariff: { ...TARIFF, pricePerM3Eur: 40, pricePerKmEur: 5 } });
    const b = await firmAt(store, "68161", 40, { tariff: { ...TARIFF, pricePerM3Eur: 40, pricePerKmEur: 5 }, serviceRadiusKm: 150 });
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    const offers = await store.listOffersForRequest(r.requestId);
    const km = (id: string) => offers.find((o) => o.firmId === id)!.quote.lines.find((l) => l.key === "distance")!.qty;
    expect(km(a.id)).not.toBe(km(b.id));
  });

  it("sends a link firm's request only to that firm, ignoring radius and other firms", async () => {
    const { store, deps } = mk();
    const link = await firmAt(store, "10115", 90); // Berlin depot, far from Karlsruhe
    await firmAt(store, "76131", 30);
    const scan = await doneScan(store, { firmId: link.id });
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    expect(r.offersExpected).toBe(1);
    const offers = await store.listOffersForRequest(r.requestId);
    expect(offers.map((o) => o.firmId)).toEqual([link.id]);
    expect((await store.getQuoteRequest(r.requestId))!.firmId).toBe(link.id);
  });

  it("autoSend creates sent offers valid 72 h, otherwise drafts", async () => {
    const { store, deps } = mk();
    const auto = await firmAt(store, "76131", 40);
    const manual = await firmAt(store, "76131", 45, { autoSend: false });
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    const offers = await store.listOffersForRequest(r.requestId);
    const a = offers.find((o) => o.firmId === auto.id)!;
    const m = offers.find((o) => o.firmId === manual.id)!;
    expect(a.status).toBe("sent");
    expect(a.sentAt).toEqual(NOW);
    expect(a.validUntil).toEqual(new Date("2026-12-10T10:00:00Z"));
    expect(a.earliestDate).toBe("2026-12-20");
    expect(m.status).toBe("draft");
    expect(m.sentAt).toBeNull();
    expect(m.validUntil).toBeNull();
  });

  it("stores the request with consent, window and contact", async () => {
    const { store, deps } = mk();
    await firmAt(store, "76131", 40);
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    const row = (await store.getQuoteRequest(r.requestId))!;
    expect(row.consentText).toBe(CONSENT_TEXT_DE);
    expect(row.consentAt).toEqual(NOW);
    expect(row.moveWindow).toEqual({ earliest: "2026-12-20", latest: "2026-12-30" });
    expect(row.details.from.plz).toBe("76131");
    expect(row.details.fromToKm).toBeGreaterThan(0);
    expect(row.status).toBe("open");
  });

  it("reports 0 expected offers when no firm matches", async () => {
    const { store, deps } = mk();
    const scan = await doneScan(store);
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    expect(r.offersExpected).toBe(0);
  });
});

async function setup() {
  const { store, deps } = mk();
  const f1 = await firmAt(store, "76131", 40, { name: "Billig", city: "Karlsruhe", ownerUserId: "u1" });
  const f2 = await firmAt(store, "76131", 50, { name: "Teuer", city: "Ettlingen", ownerUserId: "u2", autoSend: false });
  const scan = await doneScan(store);
  const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
  return { store, deps, f1, f2, scan, requestId: r.requestId };
}

describe("listOffers", () => {
  it("returns only sent/accepted offers with public firm info, no drafts, no contact data", async () => {
    const { deps, requestId, f1 } = await setup();
    const res = await listOffers(deps, { requestId, editToken: TOKEN });
    expect(res.offers).toHaveLength(1);
    const o = res.offers[0]!;
    expect(o.firm).toEqual({ name: "Billig", city: "Karlsruhe", cancellationTerms: null });
    expect(o.totalEur).toBeGreaterThan(0);
    expect(o.totalCents).toBe(Math.round(o.totalEur * 100));
    expect(res.renewable).toBe(false);
    expect(o.quote.totalEur).toBe(o.totalEur);
    expect(o.earliestDate).toBe("2026-12-20");
    expect(o.validUntil).toBe("2026-12-10T10:00:00.000Z");
    expect(o.booking).toBeNull();
    expect(o.expired).toBe(false);
    const json = JSON.stringify(res);
    expect(json).not.toContain(f1.legalName);
    expect(json).not.toContain(f1.depotPlz);
    expect(json).not.toContain("Teuer");
    expect(res.requestStatus).toBe("open");
    expect(res.offersExpected).toBe(2);
  });

  it("owner check", async () => {
    const { deps, requestId } = await setup();
    expect(await code(listOffers(deps, { requestId, editToken: "bad" }))).toBe("forbidden");
    expect(await code(listOffers(deps, { requestId: crypto.randomUUID(), editToken: TOKEN }))).toBe("not_found");
  });

  it("flags expired offers", async () => {
    const { store, requestId } = await setup();
    const later: MarketDeps = { store, now: () => new Date("2026-12-11T00:00:00Z") };
    const res = await listOffers(later, { requestId, editToken: TOKEN });
    expect(res.offers[0]!.expired).toBe(true);
  });
});

describe("bookOffer", () => {
  it("books, accepts the offer, declines the others, closes the request", async () => {
    const { store, deps, requestId, f2 } = await setup();
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
    // the other firm sends its manual offer too
    await sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" });
    const b = await book(deps, sent.id, "2026-12-22", TOKEN);
    expect(b).toMatchObject({ offerId: sent.id, moveDate: "2026-12-22", status: "requested" });
    const offers = await store.listOffersForRequest(requestId);
    expect(offers.find((o) => o.id === sent.id)!.status).toBe("accepted");
    expect(offers.filter((o) => o.id !== sent.id).every((o) => o.status === "declined")).toBe(true);
    expect((await store.getQuoteRequest(requestId))!.status).toBe("booked");
    const listed = await listOffers(deps, { requestId, editToken: TOKEN });
    expect(listed.offers).toHaveLength(1);
    expect(listed.offers[0]!.booking).toMatchObject({ moveDate: "2026-12-22" });
  });

  it("is idempotent on repeat", async () => {
    const { store, deps, requestId } = await setup();
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
    const a = await book(deps, sent.id, "2026-12-22", TOKEN);
    const b = await book(deps, sent.id, "2026-12-22", TOKEN);
    expect(b).toEqual(a);
    const c = await book(deps, sent.id, "2026-12-23", TOKEN);
    expect(c.id).toBe(a.id);
    expect(c.moveDate).toBe("2026-12-22");
  });

  it("owner check, window, expiry, drafts and declined offers", async () => {
    const { store, deps, requestId } = await setup();
    const offers = await store.listOffersForRequest(requestId);
    const sent = offers.find((o) => o.status === "sent")!;
    const draft = offers.find((o) => o.status === "draft")!;
    expect(await code(book(deps, sent.id, "2026-12-22", "bad"))).toBe("forbidden");
    expect(await code(book(deps, crypto.randomUUID(), "2026-12-22", TOKEN))).toBe("not_found");
    expect(await code(book(deps, sent.id, "2026-12-19", TOKEN))).toBe("invalid");
    expect(await code(book(deps, sent.id, "2026-12-31", TOKEN))).toBe("invalid");
    expect(await code(book(deps, sent.id, "garbage", TOKEN))).toBe("invalid");
    expect(await code(book(deps, draft.id, "2026-12-22", TOKEN))).toBe("conflict");
    const late: MarketDeps = { store, now: () => new Date("2026-12-10T10:00:01Z") };
    expect(await code(book(late, sent.id, "2026-12-22", TOKEN))).toBe("conflict");
    expect(await code(book(deps, sent.id, "2026-12-20", TOKEN))).toBe("ok");
    // the other offer is now declined and cannot be booked
    expect(await code(book(deps, draft.id, "2026-12-22", TOKEN))).toBe("conflict");
  });

  it("a second offer of an already booked request cannot be booked", async () => {
    const { store, deps, f2, requestId } = await setup();
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
    await book(deps, sent.id, "2026-12-22", TOKEN);
    expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" }))).toBe("conflict");
  });
});

describe("firm side", () => {
  it("inbox lists own offers and link requests with summaries and filters", async () => {
    const { store, deps, f1, f2, requestId } = await setup();
    const link = await doneScan(store, { firmId: f2.id });
    const lr = await createQuoteRequest(deps, { scanId: link.id, editToken: TOKEN, input: baseInput() });
    const inbox1 = await firmInbox(deps, f1, {});
    expect(inbox1.requests.map((r) => r.id)).toEqual([requestId]);
    const row = inbox1.requests[0]!;
    expect(row).toMatchObject({ origin: "market", offerStatus: "sent", requestStatus: "open", fromPlz: "76131", toPlz: "76829" });
    expect(row.offerTotalEur).toBeGreaterThan(0);
    expect(row.volumeM3).toBeCloseTo(computeTotals(FIXTURE).volumeM3);
    expect(JSON.stringify(row)).not.toContain("Anna");
    expect(row.fromStreet).toBe("Kaiserstraße"); // no house number
    const inbox2 = await firmInbox(deps, f2, {});
    expect(inbox2.requests.map((r) => r.id).sort()).toEqual([requestId, lr.requestId].sort());
    expect(inbox2.requests.find((r) => r.id === lr.requestId)!.origin).toBe("link");
    expect(inbox2.newCount).toBe(2); // two drafts
    expect((await firmInbox(deps, f2, { status: "new" })).requests).toHaveLength(2);
    expect((await firmInbox(deps, f1, { status: "new" })).requests).toHaveLength(0);
    expect((await firmInbox(deps, f1, { status: "sent" })).requests).toHaveLength(1);
    expect((await firmInbox(deps, f1, { status: "booked" })).requests).toHaveLength(0);
  });

  it("detail shows full addresses, contact, inventory only to related firms", async () => {
    const { store, deps, f1, requestId } = await setup();
    const outsider = await firmAt(store, "76131", 45, { ownerUserId: "u9" });
    const d = await full(firmRequestDetail(deps, f1, requestId));
    expect(d.contact).toMatchObject({ name: "Anna Beispiel", email: "anna@example.de" });
    expect(d.details.from).toMatchObject({ street: "Kaiserstraße 12", plz: "76131" });
    expect(d.items).toHaveLength(FIXTURE.length);
    expect(d.totals.volumeM3).toBeCloseTo(computeTotals(FIXTURE).volumeM3);
    expect(d.offer).toMatchObject({ status: "sent" });
    expect(d.autoQuote.totalEur).toBeGreaterThan(0);
    expect(d.frames).toEqual([]);
    expect(await code(firmRequestDetail(deps, outsider, requestId))).toBe("forbidden");
    expect(await code(firmRequestDetail(deps, f1, crypto.randomUUID()))).toBe("not_found");
  });

  it("detail includes frame URLs only while the frames exist", async () => {
    const calls: string[] = [];
    const { store, deps, f1, requestId, scan } = await (async () => {
      const s = await setup();
      return s;
    })();
    const withFrames: MarketDeps = { ...deps, frameUrls: async (id, n) => { calls.push(id); return Array.from({ length: n }, (_, i) => `https://f/${i}`); } };
    expect((await full(firmRequestDetail(withFrames, f1, requestId))).frames).toHaveLength(3);
    await store.updateScan(scan.id, { framesDeletedAt: NOW });
    calls.length = 0;
    expect((await full(firmRequestDetail(withFrames, f1, requestId))).frames).toEqual([]);
    expect(calls).toEqual([]);
    const broken: MarketDeps = { ...deps, frameUrls: async () => { throw new Error("x"); } };
    await store.updateScan(scan.id, { framesDeletedAt: null });
    expect((await full(firmRequestDetail(broken, f1, requestId))).frames).toEqual([]);
  });

  it("contact stays hidden from a link firm's competitors: detail forbidden without offer or link", async () => {
    const { store, deps } = await setup();
    const link = await firmAt(store, "76131", 41, { ownerUserId: "u7" });
    const other = await firmAt(store, "10115", 41, { ownerUserId: "u8" });
    const scan = await doneScan(store, { firmId: link.id });
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    expect((await full(firmRequestDetail(deps, link, r.requestId))).contact.name).toBe("Anna Beispiel");
    expect(await code(firmRequestDetail(deps, other, r.requestId))).toBe("forbidden");
  });

  it("sendOffer sends a draft, optionally with an adjusted total", async () => {
    const { store, deps, f2, requestId } = await setup();
    const o = await sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21", totalEur: 777 });
    expect(o).toMatchObject({ status: "sent", totalEur: 777, earliestDate: "2026-12-21" });
    const row = (await store.listOffersForRequest(requestId)).find((x) => x.firmId === f2.id)!;
    expect(row.status).toBe("sent");
    expect(row.totalCents).toBe(77700);
    expect((row.quote as { adjustedTotalEur?: number }).adjustedTotalEur).toBe(777);
    expect(row.quote.totalEur).not.toBe(777); // the auto quote is kept as is
    expect(row.sentAt).toEqual(NOW);
    expect(row.validUntil).toEqual(new Date("2026-12-10T10:00:00Z"));
    const listed = await listOffers(deps, { requestId, editToken: TOKEN });
    expect(listed.offers.find((x) => x.firm.name === "Teuer")!.totalEur).toBe(777);
  });

  it("sendOffer without override uses the auto quote; validates input; owner relation", async () => {
    const { store, deps, f2, requestId } = await setup();
    const outsider = await firmAt(store, "76131", 45, { ownerUserId: "u9" });
    expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21", totalEur: -1 }))).toBe("invalid");
    expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "nope" }))).toBe("invalid");
    expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-01" }))).toBe("invalid");
    expect(await code(sendOffer(deps, outsider, requestId, { earliestDate: "2026-12-21" }))).toBe("forbidden");
    const o = await sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" });
    const auto = (await store.listOffersForRequest(requestId)).find((x) => x.firmId === f2.id)!;
    expect(o.totalEur).toBe(auto.quote.totalEur);
    expect((auto.quote as { adjustedTotalEur?: number }).adjustedTotalEur).toBeUndefined();
  });

  it("sendOffer never re-prices a sent offer and cannot send a declined one", async () => {
    const { store, deps, f1, f2, requestId } = await setup();
    const before = (await store.listOffersForRequest(requestId)).find((x) => x.firmId === f1.id)!;
    expect(await code(sendOffer(deps, f1, requestId, { earliestDate: "2026-12-22", totalEur: 600 }))).toBe("conflict");
    const after = (await store.getOffer(before.id))!;
    expect(after.totalCents).toBe(before.totalCents);
    expect(after.earliestDate).toBe(before.earliestDate);
    await declineRequest(deps, f2, requestId);
    expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" }))).toBe("conflict");
  });

  it("declineRequest declines the firm's offer and hides it from the consumer", async () => {
    const { store, deps, f1, requestId } = await setup();
    await declineRequest(deps, f1, requestId);
    expect((await store.listOffersForRequest(requestId)).find((x) => x.firmId === f1.id)!.status).toBe("declined");
    expect((await listOffers(deps, { requestId, editToken: TOKEN })).offers).toHaveLength(0);
    const outsider = await firmAt(store, "76131", 45, { ownerUserId: "u9" });
    expect(await code(declineRequest(deps, outsider, requestId))).toBe("forbidden");
  });

  it("declineRequest on a link request without an offer records a declined offer", async () => {
    const { store, deps } = mk();
    const f = await firmAt(store, "76131", 40, { ownerUserId: "u1" });
    const scan = await doneScan(store, { firmId: f.id });
    const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
    await declineRequest(deps, f, r.requestId);
    expect((await store.listOffersForRequest(r.requestId))[0]!.status).toBe("declined");
  });
});

describe("fix round 1", () => {
  it("two concurrent bookings of different offers yield exactly one booking", async () => {
    const { store, deps, f2, requestId } = await setup();
    await sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" });
    const [a, b] = await store.listOffersForRequest(requestId);
    const res = await Promise.allSettled([
      book(deps, a!.id, "2026-12-22", TOKEN),
      book(deps, b!.id, "2026-12-23", TOKEN),
    ]);
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const lost = res.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(lost.reason).toBeInstanceOf(ServiceError);
    expect((lost.reason as ServiceError).code).toBe("conflict");
    expect([...store.bookings.values()]).toHaveLength(1);
    const offers = await store.listOffersForRequest(requestId);
    expect(offers.filter((o) => o.status === "accepted")).toHaveLength(1);
    expect(offers.filter((o) => o.status === "declined")).toHaveLength(1);
  });

  it("a failed booking transaction changes nothing and can be retried", async () => {
    const { store, deps, requestId } = await setup();
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
    const orig = store.bookOffer.bind(store);
    store.bookOffer = async () => { throw new Error("db down"); };
    await expect(book(deps, sent.id, "2026-12-22", TOKEN)).rejects.toThrow("db down");
    expect((await store.getQuoteRequest(requestId))!.status).toBe("open");
    expect((await store.getOffer(sent.id))!.status).toBe("sent");
    store.bookOffer = orig;
    expect(await code(book(deps, sent.id, "2026-12-22", TOKEN))).toBe("ok");
  });

  // Simulates the firm acting on a stale read: the offer is accepted between related() and the write.
  const staleAfterRead = (store: MemoryStore, offerId: string) => {
    const orig = store.listOffersForRequest.bind(store);
    let done = false;
    store.listOffersForRequest = async (id: string) => {
      const res = await orig(id);
      if (!done) { done = true; await store.updateOffer(offerId, { status: "accepted" }); }
      return res;
    };
  };

  it("sendOffer cannot flip an offer that was accepted meanwhile", async () => {
    const { store, deps, f1, requestId } = await setup();
    const o = (await store.listOffersForRequest(requestId)).find((x) => x.firmId === f1.id)!;
    staleAfterRead(store, o.id);
    expect(await code(sendOffer(deps, f1, requestId, { earliestDate: "2026-12-22", totalEur: 1 }))).toBe("conflict");
    const got = (await store.getOffer(o.id))!;
    expect(got.status).toBe("accepted");
    expect(got.totalCents).toBe(o.totalCents);
  });

  it("declineRequest cannot flip an offer that was accepted meanwhile", async () => {
    const { store, deps, f1, requestId } = await setup();
    const o = (await store.listOffersForRequest(requestId)).find((x) => x.firmId === f1.id)!;
    staleAfterRead(store, o.id);
    expect(await code(declineRequest(deps, f1, requestId))).toBe("conflict");
    expect((await store.getOffer(o.id))!.status).toBe("accepted");
  });

  it("uses the Berlin calendar date: 23:30 UTC is already tomorrow", async () => {
    const { store } = mk();
    await firmAt(store, "76131", 40);
    const scan = await doneScan(store);
    const late: MarketDeps = { store, now: () => new Date("2026-12-07T23:30:00Z") };
    const win = (d: string) => baseInput({ window: { earliest: d, latest: "2026-12-30" } });
    expect(await code(createQuoteRequest(late, { scanId: scan.id, editToken: TOKEN, input: win("2026-12-07") }))).toBe("invalid");
    expect(await code(createQuoteRequest(late, { scanId: scan.id, editToken: TOKEN, input: win("2026-12-08") }))).toBe("ok");
  });

  it("bookOffer rejects dates before today (Berlin) and before the offer's earliest date", async () => {
    const { store, deps, f1, requestId } = await setup();
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
    await store.updateOffer(sent.id, { status: "draft" });
    await sendOffer(deps, f1, requestId, { earliestDate: "2026-12-24" });
    expect(await code(book(deps, sent.id, "2026-12-22", TOKEN))).toBe("invalid");
    expect(await code(book(deps, sent.id, "2026-12-24", TOKEN))).toBe("ok");
    // today in Berlin passed the window start of a fresh request
    const s2 = await setup();
    const sent2 = (await s2.store.listOffersForRequest(s2.requestId)).find((o) => o.status === "sent")!;
    await s2.store.updateOffer(sent2.id, { validUntil: new Date("2026-12-31T00:00:00Z"), earliestDate: null });
    Object.assign(s2.store.quoteRequests.get(s2.requestId)!.moveWindow, { earliest: "2026-12-07" });
    const late: MarketDeps = { store: s2.store, now: () => new Date("2026-12-07T23:30:00Z") };
    expect(await code(book(late, sent2.id, "2026-12-07", TOKEN))).toBe("invalid");
    expect(await code(book(late, sent2.id, "2026-12-08", TOKEN))).toBe("ok");
  });

  it("a firm that lost or declined sees only the redacted summary", async () => {
    const { store, deps, f1, f2, requestId } = await setup();
    await sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" });
    const open = await firmRequestDetail(deps, f2, requestId);
    expect(open.redacted).toBe(false);
    const f1Offer = (await store.listOffersForRequest(requestId)).find((o) => o.firmId === f1.id)!;
    await book(deps, f1Offer.id, "2026-12-22", TOKEN);
    const lost = await firmRequestDetail(deps, f2, requestId);
    expect(lost.redacted).toBe(true);
    const json = JSON.stringify(lost);
    for (const secret of ["Anna", "anna@example.de", "000000", "Hauptstraße 5", "Kaiserstraße 12", "frames", "contact", "items"]) {
      expect(json).not.toContain(secret);
    }
    expect(lost).toMatchObject({ fromPlz: "76131", offerStatus: "declined", requestStatus: "booked" });
    expect((await full(firmRequestDetail(deps, f1, requestId))).contact.name).toBe("Anna Beispiel");
  });

  it("a firm that declined loses access to the details too", async () => {
    const { deps, f1, requestId } = await setup();
    await declineRequest(deps, f1, requestId);
    const d = await firmRequestDetail(deps, f1, requestId);
    expect(d.redacted).toBe(true);
    expect(JSON.stringify(d)).not.toContain("anna@example.de");
  });

  it("refuses a second quote request while one is open for the scan", async () => {
    const { store, deps, scan, requestId } = await setup();
    expect(await code(createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() }))).toBe("conflict");
    expect((await store.listQuoteRequestsForScan(scan.id)).map((r) => r.id)).toEqual([requestId]);
    await store.updateQuoteRequest(requestId, { status: "closed" });
    expect(await code(createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() }))).toBe("ok");
  });
});

describe("firm dashboard data (MK-5)", () => {
  it("detail says when frames were deleted and carries the booking once accepted", async () => {
    const { store, deps, f1, requestId, scan } = await setup();
    const before = await full(firmRequestDetail(deps, f1, requestId));
    expect(before.framesDeleted).toBe(false);
    expect(before.booking).toBeNull();
    await store.updateScan(scan.id, { framesDeletedAt: NOW });
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.firmId === f1.id)!;
    await book(deps, sent.id, "2026-12-22", TOKEN);
    const after = await full(firmRequestDetail(deps, f1, requestId));
    expect(after.framesDeleted).toBe(true);
    expect(after.booking).toEqual({ moveDate: "2026-12-22", status: "requested" });
  });

  it("lists only the firm's own bookings with contact and full addresses", async () => {
    const { store, deps, f1, f2, requestId } = await setup();
    expect(await firmBookings(deps, f1)).toEqual([]);
    const sent = (await store.listOffersForRequest(requestId)).find((o) => o.firmId === f1.id)!;
    await book(deps, sent.id, "2026-12-22", TOKEN);
    const rows = await firmBookings(deps, f1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      requestId, moveDate: "2026-12-22", status: "requested", origin: "market", totalEur: sent.totalCents / 100,
      contact: { name: "Anna Beispiel" }, from: { street: "Kaiserstraße 12", plz: "76131" },
    });
    expect(rows[0]!.itemCount).toBe(computeTotals(FIXTURE).itemCount);
    expect(await firmBookings(deps, f2)).toEqual([]);
  });

  it("tariff example: newest visible request with the firm's own depot legs; none when all are redacted", async () => {
    const { deps, f1, requestId } = await setup();
    const ex = await tariffExample(deps, f1);
    expect(ex).not.toBeNull();
    expect(ex!.items).toHaveLength(FIXTURE.length);
    expect(ex!.details.depotToFromKm).toBe(2); // depot 76131 = from PLZ
    expect(ex!.details.toToDepotKm).toBeGreaterThan(0);
    expect(JSON.stringify(ex)).not.toContain("Kaiserstraße");
    await declineRequest(deps, f1, requestId);
    expect(await tariffExample(deps, f1)).toBeNull();
  });

  it("counts link scans from the first of the month in Berlin", async () => {
    let now = new Date("2026-11-30T23:30:00Z"); // already 1 Dec in Berlin
    const store = new MemoryStore(() => now);
    const firm = await store.insertFirm(newFirm());
    await store.insertScan(newScan({ firmId: firm.id }));
    now = new Date("2026-11-30T22:30:00Z"); // still November in Berlin
    await store.insertScan(newScan({ firmId: firm.id }));
    await store.insertScan(newScan());
    expect(await linkScansThisMonth({ store, now: () => new Date("2026-12-07T10:00:00Z") }, firm)).toBe(1);
    expect(berlinMidnight("2026-12-01").toISOString()).toBe("2026-11-30T23:00:00.000Z");
    expect(berlinMidnight("2026-07-01").toISOString()).toBe("2026-06-30T22:00:00.000Z");
  });
});

describe("final review fixes", () => {
  const later = (store: MemoryStore, iso: string): MarketDeps => ({ store, now: () => new Date(iso) });

  describe("C1: firms need an admin's approval", () => {
    it("a new firm is pending: no requests reach it until approved", async () => {
      const { store, deps } = mk();
      const f = await onboardFirm(deps, "u1", { name: "Umzug Neu", legalName: "Neu GmbH", city: "Karlsruhe", depotPlz: "76131", serviceRadiusKm: 40 });
      expect(f.approvedAt).toBeNull();
      expect((await pendingFirms(deps)).map((p) => p.id)).toEqual([f.id]);
      const scan = await doneScan(store);
      const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
      expect(r.offersExpected).toBe(0);
      expect(await store.listOffersForRequest(r.requestId)).toEqual([]);
      await approveFirm(deps, f.id);
      expect(await pendingFirms(deps)).toEqual([]);
      const scan2 = await doneScan(store);
      expect((await createQuoteRequest(deps, { scanId: scan2.id, editToken: TOKEN, input: baseInput() })).offersExpected).toBe(1);
    });

    it("approval is idempotent; unknown or malformed ids fail", async () => {
      const { store, deps } = mk();
      const f = await firmAt(store, "76131", 40, { approvedAt: null });
      expect(await approveFirm(deps, f.id)).toEqual({ ok: true });
      expect(await approveFirm(deps, f.id)).toEqual({ ok: true });
      expect((await store.getFirmById(f.id))!.approvedAt).toEqual(NOW);
      expect(await code(approveFirm(deps, crypto.randomUUID()))).toBe("not_found");
      expect(await code(approveFirm(deps, "nope"))).toBe("invalid");
    });

    it("a scan tagged with a firm that is not approved gets no offer", async () => {
      const { store, deps } = mk();
      const pending = await firmAt(store, "76131", 40, { approvedAt: null });
      const scan = await doneScan(store, { firmId: pending.id });
      expect((await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() })).offersExpected).toBe(0);
    });

    it("the tariff's minimum price is at least 100 €", async () => {
      const { deps } = mk();
      const f = await onboardFirm(deps, "u1", { name: "Umzug Neu", legalName: "Neu GmbH", city: "Karlsruhe", depotPlz: "76131", serviceRadiusKm: 40 });
      expect(await code(updateTariff(deps, f, { ...DEFAULT_TARIFF, minimumPriceEur: 99 }))).toBe("invalid");
      expect(await code(updateTariff(deps, f, { ...DEFAULT_TARIFF, minimumPriceEur: 100 }))).toBe("ok");
    });
  });

  describe("I1: the price booked is the price seen", () => {
    it("a booking with another total is a conflict and books nothing", async () => {
      const { store, deps, requestId } = await setup();
      const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
      const go = (totalCents: number) => bookOffer(deps, { offerId: sent.id, editToken: TOKEN, moveDate: "2026-12-22", totalCents });
      expect(await code(go(sent.totalCents + 100))).toBe("conflict");
      expect(store.bookings.size).toBe(0);
      expect((await store.getQuoteRequest(requestId))!.status).toBe("open");
      expect(await code(go(1.5))).toBe("invalid");
      expect(await code(go(sent.totalCents))).toBe("ok");
    });
  });

  describe("I2: a request never leaves the customer stuck", () => {
    it("with no firm nearby the request is closed at once, keeps no contact, and a new one is possible", async () => {
      const { store, deps } = mk();
      const scan = await doneScan(store);
      const r = await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() });
      expect(r.offersExpected).toBe(0);
      const row = (await store.getQuoteRequest(r.requestId))!;
      expect(row.status).toBe("closed");
      expect(row.contact).toEqual({ name: "", phone: "", email: "" });
      const listed = await listOffers(deps, { requestId: r.requestId, editToken: TOKEN });
      expect(listed).toMatchObject({ requestStatus: "closed", renewable: true, offersExpected: 0, offers: [] });
      await firmAt(store, "76131", 40);
      expect((await createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() })).offersExpected).toBe(1);
    });

    it("an open request whose offers all expired is closed by the next request; live offers still block", async () => {
      const { store, deps, scan, requestId, f1 } = await setup();
      expect((await listOffers(deps, { requestId, editToken: TOKEN })).renewable).toBe(false);
      // f2's draft is still answerable within 72 h, f1's sent offer valid until 10 Dec 10:00
      const at = later(store, "2026-12-10T10:00:01Z");
      const res = await listOffers(at, { requestId, editToken: TOKEN });
      expect(res.renewable).toBe(true);
      expect(res.offers.every((o) => o.expired)).toBe(true);
      const input = baseInput({ window: { earliest: "2026-12-20", latest: "2026-12-30" } });
      const next = await createQuoteRequest(at, { scanId: scan.id, editToken: TOKEN, input });
      const old = (await store.getQuoteRequest(requestId))!;
      expect(old.status).toBe("closed");
      expect(old.contact.email).toBe("");
      expect((await store.listOffersForRequest(requestId)).map((o) => o.status).sort()).toEqual(["expired", "expired"]);
      expect(next.requestId).not.toBe(requestId);
      // the firm of the old request no longer sees the customer
      expect((await firmRequestDetail(at, f1, requestId)).redacted).toBe(true);
      // the new request has live offers: a third one is refused
      expect(await code(createQuoteRequest(at, { scanId: scan.id, editToken: TOKEN, input }))).toBe("conflict");
    });

    it("when every firm declined, a new request is possible", async () => {
      const { store, deps, scan, requestId, f1, f2 } = await setup();
      await declineRequest(deps, f1, requestId);
      await declineRequest(deps, f2, requestId);
      expect((await listOffers(deps, { requestId, editToken: TOKEN })).renewable).toBe(true);
      expect(await code(createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() }))).toBe("ok");
      expect((await store.getQuoteRequest(requestId))!.status).toBe("closed");
    });

    it("two parallel submits share the data once", async () => {
      const { store, deps } = mk();
      await firmAt(store, "76131", 40);
      const scan = await doneScan(store);
      const res = await Promise.allSettled([1, 2].map(() => createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() })));
      expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect((await store.listQuoteRequestsForScan(scan.id)).filter((r) => r.status === "open")).toHaveLength(1);
    });

    it("the scan's latest request can be recovered with the edit token", async () => {
      const { store, deps, scan, requestId } = await setup();
      const got = await latestQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN });
      expect(got.request).toMatchObject({
        id: requestId, status: "open", offersExpected: 2, redacted: false, wantsBoxes: false,
        window: { earliest: "2026-12-20", latest: "2026-12-30" }, from: { plz: "76131", street: "Kaiserstraße 12", floor: 2 },
      });
      expect(JSON.stringify(got)).not.toContain("anna@example.de");
      expect(await code(latestQuoteRequest(deps, { scanId: scan.id, editToken: "bad" }))).toBe("forbidden");
      expect(await code(latestQuoteRequest(deps, { scanId: "x", editToken: TOKEN }))).toBe("invalid");
      const fresh = await doneScan(store);
      expect(await latestQuoteRequest(deps, { scanId: fresh.id, editToken: TOKEN })).toEqual({ request: null });
    });
  });

  describe("I3: photos in the consent, and withdrawal", () => {
    it("both consent texts name the photos", () => {
      expect(CONSENT_TEXT_DE).toContain("Fotos aus dem Scan");
      expect(CONSENT_TEXT_EN).toContain("photos from the scan");
    });

    it("withdrawing closes the request, removes contact and streets, and firms lose access", async () => {
      const { store, deps, requestId, f1, f2 } = await setup();
      expect(await code(withdrawQuoteRequest(deps, { requestId, editToken: "bad" }))).toBe("forbidden");
      expect(await withdrawQuoteRequest(deps, { requestId, editToken: TOKEN })).toEqual({ ok: true });
      const row = (await store.getQuoteRequest(requestId))!;
      expect(row).toMatchObject({ status: "closed", contact: { name: "", phone: "", email: "" } });
      expect(row.details.from.street).toBe("");
      expect(row.redactedAt).toEqual(NOW);
      for (const f of [f1, f2]) {
        const d = await firmRequestDetail(deps, f, requestId);
        expect(d.redacted).toBe(true);
        expect(JSON.stringify(d)).not.toContain("Anna");
      }
      expect((await store.listOffersForRequest(requestId)).every((o) => o.status === "expired")).toBe(true);
      expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" }))).toBe("conflict");
      expect(await withdrawQuoteRequest(deps, { requestId, editToken: TOKEN })).toEqual({ ok: true }); // again: fine
    });

    it("a booked request cannot be withdrawn here (the booking is with the firm)", async () => {
      const { store, deps, requestId } = await setup();
      const sent = (await store.listOffersForRequest(requestId)).find((o) => o.status === "sent")!;
      await book(deps, sent.id, "2026-12-22");
      expect(await code(withdrawQuoteRequest(deps, { requestId, editToken: TOKEN }))).toBe("conflict");
    });
  });

  describe("I4: the winner is whoever holds the booking", () => {
    it("a booking whose offer flag was not updated still shows up for the firm", async () => {
      const { store, deps, requestId, f1 } = await setup();
      const sent = (await store.listOffersForRequest(requestId)).find((o) => o.firmId === f1.id)!;
      await book(deps, sent.id, "2026-12-22");
      await store.updateOffer(sent.id, { status: "sent" }); // as if the accept write had been lost
      expect((await firmBookings(deps, f1)).map((b) => b.requestId)).toEqual([requestId]);
      const d = await full(firmRequestDetail(deps, f1, requestId));
      expect(d.contact.name).toBe("Anna Beispiel");
      expect(d.booking).toEqual({ moveDate: "2026-12-22", status: "requested" });
    });
  });

  describe("I5: the request keeps the inventory it was sent with", () => {
    it("firm detail, inbox and a later offer use the snapshot, not the edited scan", async () => {
      const { store, deps, scan, requestId, f2 } = await setup();
      const before = await full(firmRequestDetail(deps, f2, requestId));
      const piano = { id: "piano", room: "Wohnzimmer", name: "Klavier", category: "other" as const, qty: 1, volumeM3: 2, weightKg: 250, fragile: true, needsDisassembly: false };
      const edited = [...FIXTURE, piano];
      await store.updateScan(scan.id, { items: edited, totals: computeTotals(edited) });
      const after = await full(firmRequestDetail(deps, f2, requestId));
      expect(after.items).toEqual(before.items);
      expect(after.totals).toEqual(before.totals);
      expect((await firmInbox(deps, f2, {})).requests[0]!.volumeM3).toBeCloseTo(computeTotals(FIXTURE).volumeM3);
      const o = await sendOffer(deps, f2, requestId, { earliestDate: "2026-12-21" });
      expect(o.totalEur).toBe(before.autoQuote.totalEur);
    });
  });

  describe("I7: the firm confirms or cancels a booking request", () => {
    async function booked() {
      const s = await setup();
      const sent = (await s.store.listOffersForRequest(s.requestId)).find((o) => o.firmId === s.f1.id)!;
      await book(s.deps, sent.id, "2026-12-22");
      return s;
    }

    it("confirm: requested → confirmed, visible to the customer; repeat is fine, cancel afterwards is not", async () => {
      const { deps, f1, requestId } = await booked();
      expect(await respondToBooking(deps, f1, requestId, { action: "confirm" })).toEqual({ status: "confirmed" });
      expect(await respondToBooking(deps, f1, requestId, { action: "confirm" })).toEqual({ status: "confirmed" });
      expect(await code(respondToBooking(deps, f1, requestId, { action: "cancel" }))).toBe("conflict");
      const listed = await listOffers(deps, { requestId, editToken: TOKEN });
      expect(listed.offers[0]!.booking).toMatchObject({ status: "confirmed" });
      expect((await firmBookings(deps, f1))[0]).toMatchObject({ status: "confirmed", contact: { name: "Anna Beispiel" } });
    });

    it("cancel: the request closes, contact goes, the customer sees it and may ask again", async () => {
      const { store, deps, f1, requestId, scan } = await booked();
      expect(await respondToBooking(deps, f1, requestId, { action: "cancel" })).toEqual({ status: "cancelled" });
      const row = (await store.getQuoteRequest(requestId))!;
      expect(row.status).toBe("closed");
      expect(row.contact.name).toBe("");
      const listed = await listOffers(deps, { requestId, editToken: TOKEN });
      expect(listed.offers[0]!.booking).toMatchObject({ status: "cancelled" });
      expect(listed.renewable).toBe(true);
      expect((await firmBookings(deps, f1))[0]).toMatchObject({ status: "cancelled", contact: null });
      expect(await code(createQuoteRequest(deps, { scanId: scan.id, editToken: TOKEN, input: baseInput() }))).toBe("ok");
    });

    it("only the booked firm, only with a booking, only known actions", async () => {
      const { store, deps, f1, f2, requestId } = await booked();
      const outsider = await firmAt(store, "76131", 45, { ownerUserId: "u9" });
      expect(await code(respondToBooking(deps, outsider, requestId, { action: "confirm" }))).toBe("forbidden");
      expect(await code(respondToBooking(deps, f2, requestId, { action: "confirm" }))).toBe("not_found");
      expect(await code(respondToBooking(deps, f1, requestId, { action: "accept" }))).toBe("invalid");
      expect(await code(respondToBooking(deps, f1, "nope", { action: "confirm" }))).toBe("invalid");
    });

    it("cancellation terms: optional, trimmed, at most 500 characters, shown with the offer", async () => {
      const { store, deps, f1, requestId } = await setup();
      expect(await code(updateFirmSettings(deps, f1, { cancellationTerms: "x".repeat(501) }))).toBe("invalid");
      expect((await updateFirmSettings(deps, f1, { cancellationTerms: "  Kostenlos bis 14 Tage vorher.  " })).cancellationTerms)
        .toBe("Kostenlos bis 14 Tage vorher.");
      expect((await listOffers(deps, { requestId, editToken: TOKEN })).offers[0]!.firm.cancellationTerms).toBe("Kostenlos bis 14 Tage vorher.");
      await updateFirmSettings(deps, (await store.getFirmById(f1.id))!, { cancellationTerms: "" });
      expect((await store.getFirmById(f1.id))!.cancellationTerms).toBeNull();
      const g = await onboardFirm(deps, "u5", {
        name: "Mit Bedingungen", legalName: "MB GmbH", city: "Karlsruhe", depotPlz: "76131", serviceRadiusKm: 40, cancellationTerms: "Bis 7 Tage vorher kostenlos.",
      });
      expect(g.cancellationTerms).toBe("Bis 7 Tage vorher kostenlos.");
    });
  });

  describe("minor fixes", () => {
    it("malformed ids are bad input, not server errors", async () => {
      const { deps, f1 } = await setup();
      expect(await code(listOffers(deps, { requestId: "abc", editToken: TOKEN }))).toBe("invalid");
      expect(await code(bookOffer(deps, { offerId: "abc", editToken: TOKEN, moveDate: "2026-12-22", totalCents: 1 }))).toBe("invalid");
      expect(await code(firmRequestDetail(deps, f1, "abc"))).toBe("invalid");
      expect(await code(sendOffer(deps, f1, "abc", { earliestDate: "2026-12-22" }))).toBe("invalid");
      expect(await code(declineRequest(deps, f1, "abc"))).toBe("invalid");
      expect(await code(createQuoteRequest(deps, { scanId: "abc", editToken: TOKEN, input: baseInput() }))).toBe("invalid");
      expect(await code(withdrawQuoteRequest(deps, { requestId: "abc", editToken: TOKEN }))).toBe("invalid");
    });

    it("slugs always fit the table: 3 to 40 characters, also with a suffix", async () => {
      const long = "a".repeat(39) + " b";
      expect(slugify(long)).toHaveLength(39);
      expect(slugCandidate(slugify("x".repeat(60)), 12)).toMatch(/^x{37}-12$/);
      expect(slugify("AB")).toBe("ab-firma");
      expect(slugify("!!")).toBe("firma");
      const { deps } = mk();
      const input = { name: "x".repeat(60), legalName: "X GmbH", city: "Karlsruhe", depotPlz: "76131", serviceRadiusKm: 40 };
      await onboardFirm(deps, "u1", input);
      const b = await onboardFirm(deps, "u2", input);
      expect(b.slug).toMatch(/^[a-z0-9-]{3,40}$/);
      expect(b.slug.endsWith("-2")).toBe(true);
      const short = await onboardFirm(deps, "u3", { ...input, name: "AB" });
      expect(short.slug).toBe("ab-firma");
    });

    it("a sent offer past its validity reads as expired for the firm", async () => {
      const { store, f1, requestId } = await setup();
      const at = later(store, "2026-12-10T10:00:01Z");
      expect((await full(firmRequestDetail(at, f1, requestId))).offer!.status).toBe("expired");
      expect((await firmInbox(at, f1, {})).requests[0]!.offerStatus).toBe("expired");
      expect((await firmInbox(at, f1, { status: "sent" })).requests).toHaveLength(0);
    });

    it("an offer's earliest day must lie inside the customer's window", async () => {
      const { deps, f2, requestId } = await setup();
      expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-31" }))).toBe("invalid");
      expect(await code(sendOffer(deps, f2, requestId, { earliestDate: "2026-12-30" }))).toBe("ok");
    });

    it("the automatic price shown is the stored quote, also after the tariff changed", async () => {
      const { store, deps, f2, requestId } = await setup();
      const stored = (await store.listOffersForRequest(requestId)).find((o) => o.firmId === f2.id)!;
      const firm = (await store.getFirmById(f2.id))!;
      await store.updateFirm(f2.id, { tariff: { ...firm.tariff, pricePerM3Eur: firm.tariff.pricePerM3Eur * 2 } });
      const d = await full(firmRequestDetail(deps, (await store.getFirmById(f2.id))!, requestId));
      expect(d.autoQuote.totalEur).toBe(stored.quote.totalEur);
      const sent = await sendOffer(deps, (await store.getFirmById(f2.id))!, requestId, { earliestDate: "2026-12-21" });
      expect(sent.totalEur).toBe(d.autoQuote.totalEur);
    });
  });
});
