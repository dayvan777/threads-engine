import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { exampleResult } from "~/lib/example";

test("the example is the sample flat with real totals and the DE price guide", () => {
  const r = exampleResult("de");
  const items = sampleInventory("de");
  expect(r.items).toEqual(items);
  expect(r.totals).toEqual(computeTotals(items));
  expect(r.priceGuide).toEqual(priceGuideDE(computeTotals(items)));
  expect(exampleResult("en").items[0]!.name).toBe("3-seat sofa");
});
