import { sampleInventory } from "@/content/sampleInventory";
import { computeTotals, priceGuideDE } from "@/domain/totals";
import { exampleResult } from "~/lib/example";
import { filterCounts } from "~/lib/inventoryFilter";

test("the example is the sample flat with real totals and the DE price guide", () => {
  const r = exampleResult("de");
  const items = sampleInventory("de");
  expect(r.items.map(({ uncertain: _u, ...it }) => it)).toEqual(items);
  expect(r.totals).toEqual(computeTotals(items));
  expect(r.priceGuide).toEqual(priceGuideDE(computeTotals(items)));
  expect(exampleResult("en").items[0]!.name).toBe("3-seat sofa");
});

test("the example marks the bedside tables and the floor lamp as unsure, like an analysis would", () => {
  for (const locale of ["de", "en"] as const) {
    const r = exampleResult(locale);
    expect(r.items.filter((it) => it.uncertain).map((it) => it.id)).toEqual(["demo-4", "demo-10"]);
    expect(filterCounts(r.items).check).toBe(3);
  }
});
