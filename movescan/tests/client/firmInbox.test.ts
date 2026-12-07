import { describe, expect, it } from "vitest";
import type { FirmInboxRow } from "@/client/marketTypes";
import { filterCounts, matchesFilter, rowStatus } from "@/client/firm/inbox";
import { floorText, inlineReceived, offerEarliestDate, receivedLabel, windowLabel, eur } from "@/client/firm/format";
import { getDictionary } from "@/lib/i18n";

const row = (o: Partial<FirmInboxRow> = {}): FirmInboxRow => ({
  id: crypto.randomUUID(), createdAt: "2026-12-07T08:12:00Z", origin: "market", requestStatus: "open",
  moveWindow: { earliest: "2026-12-15", latest: "2026-12-20" }, fromPlz: "12047", fromStreet: "Weserstr.", fromFloor: 3, fromElevator: false,
  toPlz: "13187", toStreet: "Florapromenade", toFloor: 0, toElevator: false, volumeM3: 24, offerStatus: "draft", offerTotalEur: 1890, ...o,
});

describe("inbox status and filters", () => {
  it("derives one status per row", () => {
    expect(rowStatus(row())).toBe("new");
    expect(rowStatus(row({ origin: "link", offerStatus: null }))).toBe("new");
    expect(rowStatus(row({ offerStatus: "sent" }))).toBe("sent");
    expect(rowStatus(row({ offerStatus: "accepted", requestStatus: "booked" }))).toBe("booked");
    expect(rowStatus(row({ offerStatus: "declined", requestStatus: "booked" }))).toBe("lost");
    expect(rowStatus(row({ offerStatus: "sent", requestStatus: "booked" }))).toBe("lost");
    expect(rowStatus(row({ offerStatus: "declined" }))).toBe("declined");
    expect(rowStatus(row({ offerStatus: "expired" }))).toBe("expired");
    expect(rowStatus(row({ offerStatus: "draft", requestStatus: "closed" }))).toBe("closed");
  });

  it("counts and filters Alle / Neu / Gesendet / Gebucht", () => {
    const rows = [
      row(), row(), row({ offerStatus: "sent" }), row({ offerStatus: "accepted", requestStatus: "booked" }),
      row({ offerStatus: "declined", requestStatus: "booked" }),
    ];
    expect(filterCounts(rows)).toEqual({ all: 5, new: 2, sent: 1, booked: 1 });
    expect(rows.filter((r) => matchesFilter(r, "new"))).toHaveLength(2);
    expect(rows.filter((r) => matchesFilter(r, "all"))).toHaveLength(5);
    expect(rows.filter((r) => matchesFilter(r, "booked"))).toHaveLength(1);
  });
});

describe("dashboard formatting (Berlin time)", () => {
  const de = getDictionary("de").firma;
  const now = "2026-12-07T10:00:00Z";
  it("labels when a request came in", () => {
    expect(receivedLabel("2026-12-07T08:12:00Z", now, "de", de)).toBe("Heute 9:12");
    expect(receivedLabel("2026-12-06T23:30:00Z", now, "de", de)).toBe("Heute 0:30"); // already the 7th in Berlin
    expect(receivedLabel("2026-12-06T22:30:00Z", now, "de", de)).toBe("Gestern");
    expect(inlineReceived("2026-12-07T08:12:00Z", now, "de", de)).toBe("heute, 9:12");
    expect(inlineReceived("2026-12-06T10:00:00Z", now, "de", de)).toBe("gestern");
  });
  it("labels yesterday and older dates", () => {
    expect(receivedLabel("2026-12-06T10:00:00Z", now, "de", de)).toBe("Gestern");
    expect(receivedLabel("2026-12-05T10:00:00Z", now, "de", de)).toBe("Sa, 5.12.");
    expect(receivedLabel("2026-12-05T10:00:00Z", now, "en", getDictionary("en").firma)).toBe("Sat, 5 Dec");
  });
  it("formats move windows, floors and euros", () => {
    expect(windowLabel({ earliest: "2026-12-15", latest: "2026-12-20" }, "de", de)).toBe("15.–20. Dez.");
    expect(windowLabel({ earliest: "2026-12-29", latest: "2027-01-03" }, "de", de)).toBe("29. Dez.–3. Jan.");
    expect(windowLabel({ earliest: "2026-12-15", latest: "2026-12-15" }, "de", de)).toBe("15. Dez.");
    expect(floorText(3, false, de)).toBe("3. OG ohne Aufzug");
    expect(floorText(0, false, de)).toBe("EG");
    expect(floorText(5, true, de)).toBe("5. OG mit Aufzug");
    expect(eur(1890, "de")).toBe("1.890 €");
    expect(eur(62.4, "de")).toBe("62,40 €");
  });
});

describe("offerEarliestDate", () => {
  const w = { earliest: "2026-12-15", latest: "2026-12-20" };
  it("uses the window's start while it lies ahead", () => {
    expect(offerEarliestDate(w, "2026-12-07T08:00:00Z")).toBe("2026-12-15");
  });
  it("uses today (Berlin) once the window has started", () => {
    expect(offerEarliestDate(w, "2026-12-17T10:00:00Z")).toBe("2026-12-17");
    // 23:30 UTC on the 16th is already the 17th in Berlin
    expect(offerEarliestDate(w, "2026-12-16T23:30:00Z")).toBe("2026-12-17");
  });
  it("is the last day on the window's last day, and null after it", () => {
    expect(offerEarliestDate(w, "2026-12-20T12:00:00Z")).toBe("2026-12-20");
    expect(offerEarliestDate(w, "2026-12-21T12:00:00Z")).toBeNull();
  });
});
