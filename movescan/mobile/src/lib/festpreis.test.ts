import {
  emptyDraft, keepPolling, requestErrors, toRequestInput, bookingDays, flowPhase, formatDay, movingDayFor, NoConsentError, offerChips, withAllEur,
} from "@/client/festpreis";
import { getFestpreisDictionary } from "@/lib/i18n/festpreis";
import { formatDay as formatPlanDay } from "~/lib/plan";
import { exampleResult } from "~/lib/example";
import { createDemoMarket, DEMO_DELAYS_MS } from "~/lib/demoMarket";
import { parseRecord, recordFor, recordFromSummary } from "@/client/festpreisRecord";
import { ApiError } from "~/lib/api";

const TODAY = "2026-12-07";
const draft = () => ({
  ...emptyDraft(TODAY),
  from: { street: "Weserstr. 34", plz: "12047", floor: 3, elevator: false, parkingPermit: false },
  to: { street: "Florapromenade 9", plz: "13187", floor: 0, elevator: false, parkingPermit: true },
  name: "Anna Beispiel", phone: "030 1234567", email: "anna@example.de", consent: true,
});

describe("Festpreis record", () => {
  it("round-trips through the keychain string", () => {
    const input = toRequestInput(draft(), "de");
    const r = recordFor("scan-1", input, { requestId: "req-1", offersExpected: 3 }, 1000);
    expect(parseRecord(JSON.stringify(r))).toEqual(r);
    const booked = { ...r, booking: { offerId: "o1", moveDate: "2026-12-21", firm: "Umzüge Nord", totalEur: 1890 } };
    expect(parseRecord(JSON.stringify(booked))).toEqual(booked);
  });

  it("does not keep the contact details", () => {
    const r = recordFor("scan-1", toRequestInput(draft(), "de"), { requestId: "req-1", offersExpected: 3 }, 1000);
    expect(JSON.stringify(r)).not.toContain("anna@example.de");
  });

  it("reads junk as no record", () => {
    expect(parseRecord(null)).toBeNull();
    expect(parseRecord("")).toBeNull();
    expect(parseRecord("{")).toBeNull();
    expect(parseRecord(JSON.stringify({ scanId: "s", requestId: "r" }))).toBeNull();
  });
});

describe("the app's form uses the shared checks", () => {
  it("needs the consent", () => {
    expect(requestErrors({ ...draft(), consent: false }, TODAY)).toEqual({ consent: "consent" });
  });
});

describe("demo market", () => {
  const sample = exampleResult("de");
  const scan = () => ({ items: sample.items, totals: sample.totals });

  it("lets the three demo firms answer one after another, cheapest first, then stops polling", async () => {
    let t = Date.parse("2026-12-07T10:00:00Z");
    const m = createDemoMarket({ scan, now: () => t });
    const input = toRequestInput(draft(), "de");
    const { requestId, offersExpected } = await m.api.requestQuotes(input);
    expect(offersExpected).toBe(3);
    const startedAt = t;
    expect((await m.api.offers(requestId)).offers).toHaveLength(0);
    t += DEMO_DELAYS_MS[0];
    let r = await m.api.offers(requestId);
    expect(r.offers.map((o) => o.firm.name)).toHaveLength(1);
    expect(keepPolling({ startedAt, now: t, response: r, expected: 3 })).toBe(true);
    expect(flowPhase(r, 3)).toBe("waiting");
    t += DEMO_DELAYS_MS[2];
    r = await m.api.offers(requestId);
    expect(r.offers.map((o) => o.firm.name).sort()).toEqual(["Hansen & Söhne", "Kiez Transporte", "Umzüge Nord"]);
    const totals = r.offers.map((o) => o.totalEur);
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
    expect(keepPolling({ startedAt, now: t, response: r, expected: 3 })).toBe(false);
    expect(flowPhase(r, 3)).toBe("ready");
  });

  it("books inside the window only, once", async () => {
    let t = Date.parse("2026-12-07T10:00:00Z");
    const m = createDemoMarket({ scan, now: () => t });
    const input = toRequestInput(draft(), "de");
    const { requestId } = await m.api.requestQuotes(input);
    t += 60_000;
    const offer = (await m.api.offers(requestId)).offers[1]!;
    const days = bookingDays({ window: input.window, earliestDate: offer.earliestDate, today: TODAY });
    await expect(m.api.book(offer.id, "2026-12-08", offer.totalCents)).rejects.toBeInstanceOf(ApiError);
    const b = await m.api.book(offer.id, days[0]!, offer.totalCents);
    expect(b.moveDate).toBe(days[0]);
    const r = await m.api.offers(requestId);
    expect(r.requestStatus).toBe("booked");
    expect(flowPhase(r, 3)).toBe("booked");
    await expect(m.api.requestQuotes(input)).resolves.toBeTruthy(); // the booked request is no longer open
  });

  it("refuses a booking at a price that is no longer the offer's (409), like the server", async () => {
    let t = Date.parse("2026-12-07T10:00:00Z");
    const m = createDemoMarket({ scan, now: () => t });
    const input = toRequestInput(draft(), "de");
    const { requestId } = await m.api.requestQuotes(input);
    t += 60_000;
    const offer = (await m.api.offers(requestId)).offers[0]!;
    const day = bookingDays({ window: input.window, earliestDate: offer.earliestDate, today: TODAY })[0]!;
    await expect(m.api.book(offer.id, day, offer.totalCents + 100)).rejects.toMatchObject({ code: "conflict" });
    await expect(m.api.book(offer.id, day, offer.totalCents)).resolves.toMatchObject({ status: "requested" });
  });

  it("withdraws an open request; afterwards a new one can start and nothing is picked up again", async () => {
    let t = Date.parse("2026-12-07T10:00:00Z");
    const m = createDemoMarket({ scan, now: () => t });
    const input = toRequestInput(draft(), "de");
    const { requestId } = await m.api.requestQuotes(input);
    await expect(m.api.requestQuotes(input)).rejects.toMatchObject({ code: "conflict" });
    expect(recordFromSummary("s", await m.api.latest())?.requestId).toBe(requestId);
    await m.api.withdraw(requestId);
    expect(recordFromSummary("s", await m.api.latest())).toBeNull();
    const r = await m.api.offers(requestId);
    expect(r).toMatchObject({ requestStatus: "closed", renewable: true });
    await expect(m.api.requestQuotes(input)).resolves.toBeTruthy();
  });

  it("an open request whose offers all expired can be asked again", async () => {
    let t = Date.parse("2026-12-07T10:00:00Z");
    const m = createDemoMarket({ scan, now: () => t });
    const input = toRequestInput(draft(), "de");
    const { requestId } = await m.api.requestQuotes(input);
    t += 73 * 3_600_000;
    const r = await m.api.offers(requestId);
    expect(r.renewable).toBe(true);
    expect(flowPhase(r, 3)).toBe("ended");
    await expect(m.api.requestQuotes(input)).resolves.toBeTruthy();
  });

  it("seeds the screenshot states", () => {
    const m = createDemoMarket({ scan });
    expect(m.seed("waiting", "s", scan()).booking).toBeNull();
    expect(m.seed("booked", "s", scan()).booking?.firm).toBeTruthy();
  });
});

describe("fix round 1", () => {
  const sample = exampleResult("de");
  const scan = () => ({ items: sample.items, totals: sample.totals });

  it("no request without consent: the shared builder throws, the demo refuses like the server", async () => {
    expect(() => toRequestInput({ ...draft(), consent: false }, "de")).toThrow(NoConsentError);
    const m = createDemoMarket({ scan });
    const input = { ...toRequestInput(draft(), "de"), consent: false } as unknown as Parameters<typeof m.api.requestQuotes>[0];
    await expect(m.api.requestQuotes(input)).rejects.toBeInstanceOf(ApiError);
  });

  it("Kiez Transporte covers only part of the sample's boxes: the rest is an add-on, counted in 'mit allem'", async () => {
    let t = Date.parse("2026-12-07T10:00:00Z");
    const m = createDemoMarket({ scan, now: () => t });
    const { requestId } = await m.api.requestQuotes(toRequestInput(draft(), "de"));
    t += DEMO_DELAYS_MS[2] + 1;
    const kiez = (await m.api.offers(requestId)).offers.find((o) => o.firm.name === "Kiez Transporte")!;
    expect(sample.totals.boxes).toBeGreaterThan(20);
    expect(kiez.quote.included).toContain("boxes");
    const rest = kiez.quote.extras.find((x) => x.key === "boxes")!.totalEur;
    expect(rest).toBeGreaterThan(0);
    const chip = offerChips(kiez.quote, getFestpreisDictionary("de").offers.chips).find((c) => c.key === "boxes")!;
    expect(chip).toMatchObject({ state: "extra", label: "Weitere Kartons", extraEur: rest });
    expect(withAllEur(kiez)).toBeGreaterThanOrEqual(kiez.totalEur + rest);
  });

  it("a seeded booking's day becomes the plan's moving day", () => {
    const r = createDemoMarket({ scan }).seed("booked", "s", scan());
    expect(movingDayFor(null, r.booking?.moveDate)).toBe(r.booking?.moveDate);
    expect(movingDayFor(r.booking!.moveDate, r.booking?.moveDate)).toBeNull();
  });

  it("the demo answers with the scan's language", async () => {
    await expect(createDemoMarket({ scan, locale: () => "en" }).api.scanLocale()).resolves.toBe("en");
  });

  it("the plan row and the booked card format a day the same way", () => {
    expect(formatPlanDay("2026-12-17", "de")).toBe(formatDay("2026-12-17", "de", getFestpreisDictionary("de")));
    expect(formatPlanDay("2026-12-17", "en")).toBe("Thu 17 Dec");
  });
});
