import { describe, expect, it } from "vitest";
import {
  bookingDays, emptyDraft, eur, flowPhase, floorText, formatDay, initialBookingDay, keepPolling, lineLabel, movingDayFor,
  NoConsentError, offerChips, plusEur, priceRows, requestErrorText, requestErrors, scanLocaleOf, toRequestInput, withAllEur,
  POLL_MAX_MS, type RequestDraft,
} from "@/client/festpreis";
import type { MarketOffer } from "@/client/marketTypes";
import { CONSENT_TEXT_DE, CONSENT_TEXT_EN } from "@/domain/consent";
import { computeQuote, type Quote } from "@/domain/quote";
import { computeTotals } from "@/domain/totals";
import { festpreisDictionaries, getFestpreisDictionary } from "@/lib/i18n/festpreis";
import { QuoteRequestInputSchema } from "@/server/market/requests";
import { DEFAULT_TARIFF } from "@/server/market/defaults";
import { FIXTURE, item } from "../fixtures";

const de = getFestpreisDictionary("de");
const TODAY = "2026-12-07";

const valid = (o: Partial<RequestDraft> = {}): RequestDraft => ({
  ...emptyDraft(TODAY),
  from: { street: "Weserstr. 34", plz: "12047", floor: 3, elevator: false, parkingPermit: false },
  to: { street: "Florapromenade 9", plz: "13187", floor: 0, elevator: false, parkingPermit: true },
  name: "Anna Beispiel", phone: "+49 30 1234567", email: "anna@example.de", consent: true,
  ...o,
});

describe("festpreis dictionaries", () => {
  it("en has exactly the keys of de", () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && !Array.isArray(v) ? keys(v).map((s) => `${k}.${s}`) : [k]));
    expect(keys(festpreisDictionaries.en).sort()).toEqual(keys(festpreisDictionaries.de).sort());
  });
});

describe("request form checks", () => {
  it("a complete draft passes, and the server schema accepts what it sends", () => {
    expect(requestErrors(valid(), TODAY)).toEqual({});
    expect(QuoteRequestInputSchema.safeParse(toRequestInput(valid(), "de")).success).toBe(true);
  });

  it("sends the consent text of the scan's language word for word, trimmed fields", () => {
    const body = toRequestInput(valid({ name: "  Anna  ", email: " anna@example.de " }), "en");
    expect(body.consentText).toBe(CONSENT_TEXT_EN);
    expect(toRequestInput(valid(), "de").consentText).toBe(CONSENT_TEXT_DE);
    expect(body.contact.name).toBe("Anna");
    expect(body.contact.email).toBe("anna@example.de");
    expect(body.consent).toBe(true);
  });

  it("refuses to build a request without consent, and passes the given consent through", () => {
    expect(() => toRequestInput(valid({ consent: false }), "de")).toThrow(NoConsentError);
    expect(toRequestInput(valid(), "de").consent).toBe(true);
    expect(requestErrorText("consent", de.form.server)).toBe(de.form.server.consent);
  });

  it("a refused request does not blame the postcodes or the window", () => {
    expect(de.form.server.invalid).not.toMatch(/PLZ|Zeitraum/);
    expect(festpreisDictionaries.en.form.server.invalid).not.toMatch(/postcode|window/);
  });

  it("the consent text follows the scan's language, not the app's", () => {
    expect(scanLocaleOf({ locale: "en" }, "de")).toBe("en");
    expect(scanLocaleOf({ locale: "fr" }, "de")).toBe("de");
    expect(scanLocaleOf(null, "en")).toBe("en");
    expect(toRequestInput(valid(), scanLocaleOf({ locale: "en" }, "de")).consentText).toBe(CONSENT_TEXT_EN);
  });

  it("flags each field like the server does", () => {
    const e = requestErrors(
      valid({
        from: { street: "ab", plz: "1234", floor: 0, elevator: false, parkingPermit: false },
        name: "A", phone: "call me", email: "anna@", consent: false,
      }),
      TODAY,
    );
    expect(e).toEqual({ "from.street": "street", "from.plz": "plz", name: "name", phone: "phone", email: "email", consent: "consent" });
    // the server agrees on every one of them
    for (const bad of [{ from: { ...valid().from, street: "ab" } }, { name: "A" }, { phone: "call me" }, { email: "anna@" }]) {
      expect(QuoteRequestInputSchema.safeParse(toRequestInput(valid(bad), "de")).success).toBe(false);
    }
  });

  it("checks the window against today (Berlin), one year ahead and its order", () => {
    expect(requestErrors(valid({ earliest: "2026-12-06" }), TODAY).earliest).toBe("past");
    expect(requestErrors(valid({ latest: "2027-12-08" }), TODAY).latest).toBe("far");
    expect(requestErrors(valid({ latest: "2027-12-07" }), TODAY).latest).toBeUndefined();
    expect(requestErrors(valid({ earliest: "2026-12-20", latest: "2026-12-19" }), TODAY).latest).toBe("order");
    expect(requestErrors(valid({ earliest: "", latest: "2026-02-30" }), TODAY)).toMatchObject({ earliest: "date", latest: "date" });
  });

  it("a phone with spaces, + and - is fine; letters are not", () => {
    expect(requestErrors(valid({ phone: "0170 123-45 67" }), TODAY).phone).toBeUndefined();
    expect(requestErrors(valid({ phone: "12345" }), TODAY).phone).toBe("phone");
  });
});

const resp = (n: number, expected: number, status: "open" | "booked" | "closed" = "open") => ({
  requestStatus: status, offersExpected: expected, offers: Array.from({ length: n }, () => ({}) as MarketOffer),
});

describe("polling for offers", () => {
  const t0 = 1_000_000;
  it("keeps going while offers are missing", () => {
    expect(keepPolling({ startedAt: t0, now: t0 + 10_000, response: null, expected: 3 })).toBe(true);
    expect(keepPolling({ startedAt: t0, now: t0 + 10_000, response: resp(1, 3), expected: 3 })).toBe(true);
  });
  it("stops when three (or every expected) offers are in", () => {
    expect(keepPolling({ startedAt: t0, now: t0, response: resp(3, 3), expected: 3 })).toBe(false);
    expect(keepPolling({ startedAt: t0, now: t0, response: resp(3, 5), expected: 5 })).toBe(false);
    expect(keepPolling({ startedAt: t0, now: t0, response: resp(2, 2), expected: 2 })).toBe(false);
  });
  it("stops after 30 minutes, when nobody was asked, or once booked", () => {
    expect(keepPolling({ startedAt: t0, now: t0 + POLL_MAX_MS, response: resp(1, 3), expected: 3 })).toBe(false);
    expect(keepPolling({ startedAt: t0, now: t0 + POLL_MAX_MS - 1, response: resp(1, 3), expected: 3 })).toBe(true);
    expect(keepPolling({ startedAt: t0, now: t0, response: null, expected: 0 })).toBe(false);
    expect(keepPolling({ startedAt: t0, now: t0, response: resp(1, 3, "booked"), expected: 3 })).toBe(false);
  });
  it("names the phase", () => {
    expect(flowPhase(null, 3)).toBe("waiting");
    expect(flowPhase(resp(0, 0), 0)).toBe("empty");
    expect(flowPhase(resp(1, 3), 3)).toBe("waiting");
    expect(flowPhase(resp(3, 3), 3)).toBe("ready");
    const booked = { ...resp(1, 3, "booked"), offers: [{ booking: { id: "b", moveDate: "2026-12-19", status: "requested" } } as MarketOffer] };
    expect(flowPhase(booked, 3)).toBe("booked");
  });
});

describe("booking days", () => {
  it("stays inside the window, not before the offer's earliest date or today, without Sundays and fixed holidays", () => {
    const days = bookingDays({ window: { earliest: "2026-12-15", latest: "2026-12-29" }, earliestDate: "2026-12-19", today: TODAY });
    expect(days).toEqual(["2026-12-19", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-28", "2026-12-29"]);
    expect(days[0]).toBe("2026-12-19");
    expect(days).not.toContain("2026-12-20"); // Sunday
    expect(days).not.toContain("2026-12-25");
    expect(days).not.toContain("2026-12-26");
    expect(days).toContain("2026-12-21");
    expect(days.at(-1)).toBe("2026-12-29");
  });
  it("never starts before today and keeps a lone Sunday rather than nothing", () => {
    expect(bookingDays({ window: { earliest: "2026-12-01", latest: "2026-12-08" }, earliestDate: null, today: TODAY })).toEqual(["2026-12-07", "2026-12-08"]);
    expect(bookingDays({ window: { earliest: "2026-12-13", latest: "2026-12-13" }, earliestDate: null, today: TODAY })).toEqual(["2026-12-13"]);
    expect(bookingDays({ window: { earliest: "2026-12-10", latest: "2026-12-12" }, earliestDate: "2026-12-14", today: TODAY })).toEqual([]);
  });
  it("starts on the moving day already set when the firm can do it", () => {
    const days = ["2026-12-17", "2026-12-18", "2026-12-21"];
    expect(initialBookingDay(days, "2026-12-18")).toBe("2026-12-18");
    expect(initialBookingDay(days, "2026-12-20")).toBe("2026-12-17");
    expect(initialBookingDay(days, null)).toBe("2026-12-17");
    expect(initialBookingDay([], "2026-12-18")).toBeNull();
  });

  it("the booked day becomes the plan's moving day, whatever was set by hand", () => {
    expect(movingDayFor(null, "2026-12-17")).toBe("2026-12-17");
    expect(movingDayFor("2026-12-20", "2026-12-17")).toBe("2026-12-17");
    expect(movingDayFor("2026-12-17", "2026-12-17")).toBeNull();
    expect(movingDayFor("2026-12-20", null)).toBeNull();
    expect(movingDayFor(null, "nonsense")).toBeNull();
  });

  it("is capped", () => {
    expect(bookingDays({ window: { earliest: TODAY, latest: "2027-12-01" }, earliestDate: null, today: TODAY, limit: 10 })).toHaveLength(10);
  });
  it("formats days without abbreviation dots", () => {
    expect(formatDay("2026-12-15", "de", de)).toBe("Di, 15. Dez");
    expect(formatDay("2026-12-15", "en", festpreisDictionaries.en)).toBe("Tue 15 Dec");
  });
});

describe("quote display", () => {
  const items = [...FIXTURE, item({ name: "Bett", category: "bed", qty: 2, volumeM3: 1, weightKg: 40, needsDisassembly: true })];
  const totals = computeTotals(items);
  const quote = (o: { wantsBoxes?: boolean; parking?: boolean; includes?: typeof DEFAULT_TARIFF.includes } = {}): Quote =>
    computeQuote({
      items, totals,
      details: {
        from: { floor: 3, elevator: false, parkingPermit: !!o.parking }, to: { floor: 0, elevator: false, parkingPermit: !!o.parking },
        depotToFromKm: 5, fromToKm: 11, toToDepotKm: 7, wantsBoxes: !!o.wantsBoxes,
      },
      tariff: { ...DEFAULT_TARIFF, includes: o.includes ?? { montage: false, boxes: 0, parking: false } },
    });

  it("labels every line key", () => {
    const q = quote({ wantsBoxes: true, parking: true });
    const labels = q.lines.map((l) => lineLabel(l, de.book.lines, { volumeM3: totals.volumeM3, locale: "de" }));
    expect(labels).toEqual([
      `Transport und Tragen, ${String(totals.volumeM3).replace(".", ",")} m³`,
      "Fahrtstrecke, 23 km",
      "Etagen ohne Aufzug, 3",
      "Montage, 2 Möbel",
      `Umzugskartons, ${totals.boxes} Stück`,
      "Halteverbot, beide Adressen",
    ]);
  });

  it("chips: extras with their price, included and priced-in ones ticked", () => {
    const q = quote();
    expect(offerChips(q, de.offers.chips)).toEqual([
      { key: "montage", label: "Montage", state: "in" },
      { key: "boxes", label: "Kartons", state: "extra", extraEur: totals.boxes * 3 },
      { key: "parking", label: "Halteverbot", state: "extra", extraEur: 210 },
    ]);
    const all = quote({ includes: { montage: true, boxes: 50, parking: true } });
    expect(offerChips(all, de.offers.chips).map((c) => c.state)).toEqual(["in", "in", "in"]);
    expect(withAllEur({ quote: all, totalEur: all.totalEur })).toBeNull();
    expect(withAllEur({ quote: q, totalEur: 1000 })).toBe(1000 + totals.boxes * 3 + 210);
  });

  it("boxes the firm only partly covers are an add-on for the rest, and 'mit allem' counts them", () => {
    const short = totals.boxes - 1; // e.g. Kiez Transporte: 20 included, 21 needed
    const q = quote({ includes: { montage: false, boxes: short, parking: false } });
    expect(q.included).toContain("boxes");
    const boxes = offerChips(q, de.offers.chips).find((c) => c.key === "boxes");
    expect(boxes).toEqual({ key: "boxes", label: "Weitere Kartons", state: "extra", extraEur: 3 });
    expect(withAllEur({ quote: q, totalEur: 1000 })).toBe(1000 + 3 + 210);
    expect(plusEur(3.5, "de")).toBe("+3,50");
    expect(plusEur(240, "de")).toBe("+240");
    expect(plusEur(1180, "de")).toBe("+1.180");
    // Asked for: the rest is a priced line, nothing open.
    const wanted = quote({ wantsBoxes: true, includes: { montage: false, boxes: short, parking: false } });
    expect(offerChips(wanted, de.offers.chips).find((c) => c.key === "boxes")).toEqual({ key: "boxes", label: "Kartons", state: "in" });
    // Fully covered: ticked, nothing to add for boxes.
    const covered = quote({ includes: { montage: false, boxes: totals.boxes, parking: false } });
    expect(offerChips(covered, de.offers.chips).find((c) => c.key === "boxes")?.state).toBe("in");
    expect(withAllEur({ quote: covered, totalEur: 1000 })).toBe(1000 + 210);
  });

  it("montage is dropped from the add-ons only because its disassembly line already charges it", () => {
    const q = quote();
    expect(q.extras.map((x) => x.key)).toContain("montage");
    expect(q.lines.some((l) => l.key === "disassembly")).toBe(true);
    expect(withAllEur({ quote: q, totalEur: 1000 })).toBe(1000 + totals.boxes * 3 + 210);
    // A montage add-on without a charging line stays open.
    const open: Quote = { ...q, lines: q.lines.filter((l) => l.key !== "disassembly") };
    const montage = q.extras.find((x) => x.key === "montage")!.totalEur;
    expect(withAllEur({ quote: open, totalEur: 1000 })).toBe(1000 + montage + totals.boxes * 3 + 210);
    expect(offerChips(open, de.offers.chips)[0]).toEqual({ key: "montage", label: "Montage", state: "extra", extraEur: montage });
  });

  it("breakdown rows add up to the price: rounding, minimum, firm adjustment", () => {
    const q = quote();
    const offer = { quote: q, totalEur: q.totalEur, adjusted: false, firm: { name: "Umzüge Nord", city: "Berlin" } };
    const sum = (rows: { amountEur: number }[]) => Math.round(rows.reduce((s, r) => s + r.amountEur, 0) * 100) / 100;
    expect(sum(priceRows(offer, de.book.lines, { volumeM3: totals.volumeM3, locale: "de" }))).toBe(q.totalEur);
    const adj = priceRows({ ...offer, totalEur: 900, adjusted: true }, de.book.lines, { volumeM3: totals.volumeM3, locale: "de" });
    expect(adj.at(-1)!.label).toBe("Angepasst von Umzüge Nord");
    expect(sum(adj)).toBe(900);
  });

  it("money and floors read like the screens", () => {
    expect(eur(1640, "de")).toBe("1.640 €");
    expect(eur(55.2, "de")).toBe("55,20 €");
    expect(floorText({ floor: 3, elevator: false }, de.floor)).toBe("3. OG ohne Aufzug");
    expect(floorText({ floor: 0, elevator: false }, de.floor)).toBe("EG");
  });
});
