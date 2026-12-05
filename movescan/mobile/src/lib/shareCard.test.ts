import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { getDictionary } from "@/lib/i18n";
import { CARD_FORMATS, shareCardModel, siteHost } from "~/lib/shareCard";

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

test("the card: one number, the vehicle line, the crew line, no price unless asked", () => {
  const m = shareCardModel({ totals, priceGuide: guide, price: false, host: "movescan.de" }, t, "de");
  expect(m.volume).toBe("11,6");
  expect(m.vehicleLine).toBe("Transporter 3,5 t · 73 % voll");
  expect(m.crewLine).toBe("3 Helfer · ≈ 3,5 h");
  expect(m.priceLine).toBeNull();
  expect(m.host).toBe("movescan.de");
});

test("with the price toggled on (and a price guide), the price line shows", () => {
  expect(shareCardModel({ totals, priceGuide: guide, price: true, host: null }, t, "de").priceLine).toBe("430–700 €");
  expect(shareCardModel({ totals, priceGuide: undefined, price: true, host: null }, t, "de").priceLine).toBeNull();
});

test("several trucks are counted on the card", () => {
  const big = computeTotals(Array.from({ length: 4 }, (_, i) => ({
    id: `${i}`, room: "r", name: "n", category: "other" as const, qty: 1, volumeM3: 12, weightKg: 10, fragile: false, needsDisassembly: false,
  })));
  expect(shareCardModel({ totals: big, priceGuide: undefined, price: false, host: null }, t, "de").vehicleLine).toBe("2 × LKW 7,5 t · 63 % voll");
});
