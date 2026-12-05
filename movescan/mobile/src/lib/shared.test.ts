import { computeTotals } from "@/domain/totals";
import { sampleInventory } from "@/content/sampleInventory";
import { getDictionary } from "@/lib/i18n";

test("shared domain gives the web's sample totals", () => {
  expect(computeTotals(sampleInventory("de")).volumeM3).toBeCloseTo(11.6, 1);
  expect(getDictionary("de").brand).toBe("Movescan");
});
