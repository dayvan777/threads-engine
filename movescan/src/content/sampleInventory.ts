import type { Item } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";

/**
 * A typical 2-room flat. Used by demo mode as the "AI" answer and by the landing page
 * as the example result, so the numbers on the landing page are real computeTotals output.
 */
type Row = [roomDe: string, roomEn: string, nameDe: string, nameEn: string, cat: Item["category"], qty: number, v: number, w: number, fragile?: boolean, dis?: boolean];
const ROWS: Row[] = [
  // The living room matches the rendered room (public/scan/room*.webp), object by object.
  ["Wohnzimmer", "Living room", "Sofa 3-Sitzer", "3-seat sofa", "seating", 1, 1.6, 55],
  ["Wohnzimmer", "Living room", "Couchtisch", "Coffee table", "table", 1, 0.35, 18],
  ["Wohnzimmer", "Living room", "Regal 4×4", "Shelf 4×4", "storage", 1, 0.9, 60, false, true],
  ["Wohnzimmer", "Living room", "Umzugskarton (Bücher)", "Moving box (books)", "box", 5, 0.06, 12],
  ["Wohnzimmer", "Living room", "Stehlampe", "Floor lamp", "decor", 1, 0.1, 5, true],
  ["Wohnzimmer", "Living room", "Zimmerpflanze", "House plant", "decor", 1, 0.12, 12],
  ["Wohnzimmer", "Living room", "Bild gerahmt", "Framed print", "decor", 1, 0.05, 3, true],
  ["Wohnzimmer", "Living room", "Teppich 2×3 m", "Rug 2×3 m", "decor", 1, 0.1, 9],
  ["Schlafzimmer", "Bedroom", "Doppelbett 160 cm", "Double bed 160 cm", "bed", 1, 1.4, 70, false, true],
  ["Schlafzimmer", "Bedroom", "Kleiderschrank 3-türig", "Wardrobe 3-door", "storage", 1, 2.2, 95, false, true],
  ["Schlafzimmer", "Bedroom", "Nachttisch", "Bedside table", "storage", 2, 0.12, 9],
  ["Schlafzimmer", "Bedroom", "Umzugskarton (Kleidung)", "Moving box (clothes)", "box", 10, 0.06, 12],
  ["Küche", "Kitchen", "Kühlschrank", "Fridge", "appliance", 1, 0.6, 65],
  ["Küche", "Kitchen", "Esstisch", "Dining table", "table", 1, 0.8, 35, false, true],
  ["Küche", "Kitchen", "Stuhl", "Chair", "seating", 4, 0.25, 5],
  ["Küche", "Kitchen", "Umzugskarton (Geschirr)", "Moving box (dishes)", "box", 6, 0.06, 12, true],
  ["Flur", "Hallway", "Waschmaschine", "Washing machine", "appliance", 1, 0.4, 70],
  ["Flur", "Hallway", "Fahrrad", "Bicycle", "sports", 1, 0.5, 15],
];

/** Which object of the rendered room each living-room row is (index into ROWS → scene object). */
export const SAMPLE_SCENE = ["sofa", "table", "shelf", "boxes", "lamp", "plant", "print", "rug"] as const;

export function sampleInventory(locale: Locale): Item[] {
  return ROWS.map(([rd, re, nd, ne, category, qty, volumeM3, weightKg, fragile = false, needsDisassembly = false], i) => ({
    id: `demo-${i}`,
    room: locale === "de" ? rd : re,
    name: locale === "de" ? nd : ne,
    category, qty, volumeM3, weightKg, fragile, needsDisassembly,
  }));
}
