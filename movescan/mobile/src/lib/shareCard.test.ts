import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { getDictionary } from "@/lib/i18n";
import { CARD_FORMATS, shareCardModel, shareMessage, siteHost } from "~/lib/shareCard";

const t = getDictionary("de");
const items = sampleInventory("de");
const totals = computeTotals(items);
const guide = priceGuideDE(totals);

test("siteHost is the configured server's host without www, or null", () => {
  expect(siteHost("https://www.movescan.de")).toBe("movescan.de");
  expect(siteHost("https://movescan.de/")).toBe("movescan.de");
  expect(siteHost(" https://app.movescan.de ")).toBe("app.movescan.de");
  expect(siteHost(undefined)).toBeNull();
  expect(siteHost("")).toBeNull();
  expect(siteHost("not a url")).toBeNull();
});

test("formats are the social sizes", () => {
  expect(CARD_FORMATS.image).toEqual({ width: 1080, height: 1350 });
  expect(CARD_FORMATS.story).toEqual({ width: 1080, height: 1920 });
});

test("the card: one number, the crew line, no price unless asked", () => {
  const m = shareCardModel({ totals, priceGuide: guide, price: false, host: "movescan.de" }, t, "de");
  expect(m.volume).toBe("11,6");
  expect(m).not.toHaveProperty("vehicleLine");
  expect(m.crewLine).toBe("3 Helfer · ≈ 3,5 h");
  expect(m.priceLine).toBeNull();
  expect(m.host).toBe("movescan.de");
});

test("with the price toggled on (and a price guide), the price line shows", () => {
  expect(shareCardModel({ totals, priceGuide: guide, price: true, host: null }, t, "de").priceLine).toBe("430–700 €");
  expect(shareCardModel({ totals, priceGuide: undefined, price: true, host: null }, t, "de").priceLine).toBeNull();
});

test("a one-helper move is singular on the card", () => {
  const small = computeTotals([{ id: "1", room: "r", name: "n", category: "other" as const, qty: 1, volumeM3: 1, weightKg: 10, fragile: false, needsDisassembly: false }]);
  expect(shareCardModel({ totals: small, priceGuide: undefined, price: false, host: null }, getDictionary("en"), "en").crewLine).toBe("1 helper · ≈ 1 h");
});

test("the card's lines: the vehicle sentence, load · crew · boxes, and pieces · rooms", () => {
  const m = shareCardModel({ totals, priceGuide: guide, price: false, host: null, rooms: 4 }, t, "de");
  expect(m.fitLine).toBe("passt in einen Transporter 3,5 t");
  expect(m.factsLine).toBe("73 % voll · 3 Helfer · 21 Kartons");
  expect(m.footer).toBe("40 Teile, 4 Räume");
  const en = shareCardModel({ totals, priceGuide: guide, price: false, host: null, rooms: 1 }, getDictionary("en"), "en");
  expect(en.fitLine).toBe("fits in a 3.5 t van");
  expect(en.footer).toBe("40 items, 1 room");
});

test("shareMessage: the result line with the link, then the room list only when asked", () => {
  const rooms = [{ room: "Schlafzimmer", vol: 4.44, count: 14 }, { room: "Flur", vol: 0.9, count: 2 }];
  const plain = shareMessage({ totals, rooms, attachRooms: false, url: "https://movescan.de/s/x" }, t, "de");
  expect(plain).toBe("Mein Umzug laut KI: 11,6 m³, 40 Teile. Scann deine Wohnung: https://movescan.de/s/x");
  const withRooms = shareMessage({ totals, rooms, attachRooms: true, url: "https://movescan.de/s/x" }, t, "de");
  expect(withRooms).toBe("Mein Umzug laut KI: 11,6 m³, 40 Teile. Scann deine Wohnung: https://movescan.de/s/x\n\nSchlafzimmer: 4,4 m³ · 14 Teile\nFlur: 0,9 m³ · 2 Teile");
});
