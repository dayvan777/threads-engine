import { sampleInventory } from "@/content/sampleInventory";
import type { PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import type { CheckedItem } from "~/lib/inventoryFilter";

/** Rows of the sample flat an analysis would typically be unsure about (partly hidden, count guessed). */
const UNSURE = new Set(["demo-4", "demo-10"]); // floor lamp, bedside tables

/**
 * The example result behind "Beispiel ansehen": the web's sample flat, computed here, never sent anywhere.
 * Two rows carry the unsure flag, so the example shows what "Prüfen" looks like.
 */
export function exampleResult(locale: Locale): { items: CheckedItem[]; totals: Totals; priceGuide: PriceGuide } {
  const items: CheckedItem[] = sampleInventory(locale).map((it) => (UNSURE.has(it.id) ? { ...it, uncertain: true } : it));
  const totals = computeTotals(items);
  return { items, totals, priceGuide: priceGuideDE(totals) };
}
