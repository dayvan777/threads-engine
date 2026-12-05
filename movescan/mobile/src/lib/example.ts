import { sampleInventory } from "@/content/sampleInventory";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { computeTotals, priceGuideDE } from "@/domain/totals";

/** The example result behind "Beispiel ansehen": the web's sample flat, computed here, never sent anywhere. */
export function exampleResult(locale: Locale): { items: Item[]; totals: Totals; priceGuide: PriceGuide } {
  const items = sampleInventory(locale);
  const totals = computeTotals(items);
  return { items, totals, priceGuide: priceGuideDE(totals) };
}
