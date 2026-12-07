import type { Locale } from "@/domain/funFacts";
import { CATALOGUE, type CatalogueEntry } from "@/domain/catalogue";

/** The catalogue itself is shared with the web calculators (src/domain/catalogue.ts). */
export { CATALOGUE, type CatalogueEntry };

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
