import { ITEM_CATEGORIES, ItemFieldsSchema } from "@/domain/inventory";
import { CATALOGUE, SIZES, searchCatalogue } from "~/lib/catalogue";

test("every catalogue entry is a valid item in both languages", () => {
  for (const e of CATALOGUE) {
    for (const name of [e.de, e.en]) {
      const r = ItemFieldsSchema.safeParse({
        room: "Wohnzimmer", name, category: e.category, qty: 1, volumeM3: e.volumeM3, weightKg: e.weightKg,
        fragile: e.fragile ?? false, needsDisassembly: e.needsDisassembly ?? false,
      });
      expect(r.success, name).toBe(true);
    }
    expect(ITEM_CATEGORIES).toContain(e.category);
  }
  expect(new Set(CATALOGUE.map((e) => e.id)).size).toBe(CATALOGUE.length);
});

test("search matches the locale's name, ignoring case and umlauts", () => {
  expect(searchCatalogue("sofa", "de").map((e) => e.de)).toContain("Sofa 3-Sitzer");
  expect(searchCatalogue("KUHL", "de").map((e) => e.de)).toContain("Kühlschrank");
  expect(searchCatalogue("fridge", "en").map((e) => e.en)).toContain("Fridge");
  expect(searchCatalogue("karton", "de").every((e) => e.de.toLowerCase().includes("karton"))).toBe(true);
});

test("names starting with the query come first", () => {
  const r = searchCatalogue("schrank", "de");
  expect(r[0]!.de.toLowerCase().startsWith("schrank")).toBe(true);
});

test("an empty query lists the catalogue, a query without match lists nothing", () => {
  expect(searchCatalogue("  ", "de")).toHaveLength(CATALOGUE.length);
  expect(searchCatalogue("zzzz", "de")).toEqual([]);
});

test("custom sizes grow from S to XL", () => {
  const v = (["S", "M", "L", "XL"] as const).map((s) => SIZES[s].volumeM3);
  expect([...v].sort((a, b) => a - b)).toEqual(v);
});
