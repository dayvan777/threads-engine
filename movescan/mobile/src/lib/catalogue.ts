import type { ItemCategory } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";

export type CatalogueEntry = {
  id: string;
  de: string;
  en: string;
  category: ItemCategory;
  /** Typical size per piece. */
  volumeM3: number;
  weightKg: number;
  fragile?: boolean;
  needsDisassembly?: boolean;
};

const e = (
  id: string, de: string, en: string, category: ItemCategory, volumeM3: number, weightKg: number,
  flags: { fragile?: boolean; needsDisassembly?: boolean } = {},
): CatalogueEntry => ({ id, de, en, category, volumeM3, weightKg, ...flags });

/** Common household items with typical volume and weight, most common first (same scale as the sample inventory). */
export const CATALOGUE: readonly CatalogueEntry[] = [
  e("box", "Umzugskarton", "Moving box", "box", 0.06, 12),
  e("box-books", "Umzugskarton (Bücher)", "Moving box (books)", "box", 0.06, 15),
  e("box-wardrobe", "Kleiderbox", "Wardrobe box", "box", 0.15, 10),
  e("sofa-3", "Sofa 3-Sitzer", "3-seat sofa", "seating", 1.6, 55),
  e("sofa-2", "Sofa 2-Sitzer", "2-seat sofa", "seating", 1.2, 40),
  e("sofa-corner", "Ecksofa", "Corner sofa", "seating", 2.5, 85, { needsDisassembly: true }),
  e("armchair", "Sessel", "Armchair", "seating", 0.7, 25),
  e("chair", "Stuhl", "Chair", "seating", 0.25, 5),
  e("office-chair", "Bürostuhl", "Office chair", "seating", 0.4, 15),
  e("bed-double", "Doppelbett 160 cm", "Double bed 160 cm", "bed", 1.4, 70, { needsDisassembly: true }),
  e("bed-single", "Einzelbett 90 cm", "Single bed 90 cm", "bed", 0.9, 40, { needsDisassembly: true }),
  e("mattress", "Matratze", "Mattress", "bed", 0.4, 20),
  e("cot", "Kinderbett", "Cot", "bed", 0.6, 25, { needsDisassembly: true }),
  e("wardrobe-2", "Kleiderschrank 2-türig", "Wardrobe 2-door", "storage", 1.5, 70, { needsDisassembly: true }),
  e("wardrobe-3", "Kleiderschrank 3-türig", "Wardrobe 3-door", "storage", 2.2, 95, { needsDisassembly: true }),
  e("wall-unit", "Schrankwand", "Wall unit", "storage", 2.5, 110, { needsDisassembly: true }),
  e("shelf", "Regal", "Shelf", "storage", 0.9, 40, { needsDisassembly: true }),
  e("dresser", "Kommode", "Chest of drawers", "storage", 0.6, 40),
  e("sideboard", "Sideboard", "Sideboard", "storage", 0.7, 45),
  e("tv-unit", "TV-Board", "TV unit", "storage", 0.4, 25),
  e("bedside", "Nachttisch", "Bedside table", "storage", 0.12, 9),
  e("shoe-cabinet", "Schuhschrank", "Shoe cabinet", "storage", 0.3, 20),
  e("dining-table", "Esstisch", "Dining table", "table", 0.8, 35, { needsDisassembly: true }),
  e("coffee-table", "Couchtisch", "Coffee table", "table", 0.35, 18),
  e("desk", "Schreibtisch", "Desk", "table", 0.8, 30, { needsDisassembly: true }),
  e("fridge", "Kühlschrank", "Fridge", "appliance", 0.6, 65),
  e("washer", "Waschmaschine", "Washing machine", "appliance", 0.4, 70),
  e("dryer", "Trockner", "Tumble dryer", "appliance", 0.4, 40),
  e("dishwasher", "Geschirrspüler", "Dishwasher", "appliance", 0.35, 45),
  e("stove", "Herd", "Cooker", "appliance", 0.4, 50),
  e("microwave", "Mikrowelle", "Microwave", "appliance", 0.06, 12),
  e("vacuum", "Staubsauger", "Vacuum cleaner", "appliance", 0.05, 6),
  e("tv", "Fernseher", "TV", "electronics", 0.15, 15, { fragile: true }),
  e("monitor", "Monitor", "Monitor", "electronics", 0.08, 6, { fragile: true }),
  e("computer", "Computer", "Computer", "electronics", 0.06, 10, { fragile: true }),
  e("floor-lamp", "Stehlampe", "Floor lamp", "decor", 0.1, 5, { fragile: true }),
  e("plant", "Zimmerpflanze", "House plant", "decor", 0.12, 12),
  e("rug", "Teppich", "Rug", "decor", 0.1, 9),
  e("mirror", "Spiegel", "Mirror", "decor", 0.05, 8, { fragile: true }),
  e("print", "Bild gerahmt", "Framed print", "decor", 0.05, 3, { fragile: true }),
  e("bike", "Fahrrad", "Bicycle", "sports", 0.5, 15),
  e("pram", "Kinderwagen", "Pram", "other", 0.4, 12),
  e("suitcase", "Koffer", "Suitcase", "other", 0.12, 8),
  e("ironing-board", "Bügelbrett", "Ironing board", "other", 0.05, 5),
  e("drying-rack", "Wäscheständer", "Drying rack", "other", 0.05, 3),
  e("garden-set", "Gartenmöbel-Set", "Garden furniture set", "furniture", 1.0, 40),
];

/** Sizes for an item the catalogue doesn't have; "other" with typical values. */
export const SIZES = {
  S: { volumeM3: 0.1, weightKg: 5 },
  M: { volumeM3: 0.4, weightKg: 20 },
  L: { volumeM3: 1, weightKg: 40 },
  XL: { volumeM3: 2, weightKg: 80 },
} as const;
export type Size = keyof typeof SIZES;

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").toLowerCase().trim();

/** Entries whose name (in the user's language) contains the query; names that start with it come first. */
export function searchCatalogue(query: string, locale: Locale): CatalogueEntry[] {
  const q = norm(query);
  if (!q) return [...CATALOGUE];
  const rank = (name: string) => {
    const n = norm(name);
    if (n.startsWith(q)) return 0;
    if (n.split(/[\s(-]+/).some((w) => w.startsWith(q))) return 1;
    return n.includes(q) ? 2 : -1;
  };
  return CATALOGUE.map((entry) => ({ entry, r: rank(entry[locale]) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r)
    .map((x) => x.entry);
}
