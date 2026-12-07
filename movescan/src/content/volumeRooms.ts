/**
 * Rooms of the Kubikmeter-Rechner. Kept apart from the page copy (calculators.ts) because the calculator runs in the
 * browser and should not ship the FAQ and method texts with it. Catalogue ids per room, most common first.
 */
export const VOLUME_ROOMS: { room: string; ids: string[] }[] = [
  { room: "Wohnzimmer", ids: ["sofa-3", "sofa-2", "sofa-corner", "armchair", "coffee-table", "shelf", "wall-unit", "sideboard", "tv-unit", "tv", "floor-lamp", "rug", "plant"] },
  { room: "Schlafzimmer", ids: ["bed-double", "bed-single", "mattress", "wardrobe-2", "wardrobe-3", "dresser", "bedside", "mirror"] },
  { room: "Küche", ids: ["fridge", "dishwasher", "stove", "microwave", "dining-table", "chair"] },
  { room: "Arbeits- und Kinderzimmer", ids: ["desk", "office-chair", "monitor", "computer", "cot", "bed-single", "shelf"] },
  { room: "Bad und Flur", ids: ["washer", "dryer", "shoe-cabinet", "vacuum", "ironing-board", "drying-rack"] },
  { room: "Keller und Balkon", ids: ["bike", "pram", "suitcase", "garden-set"] },
  { room: "Kartons", ids: ["box", "box-books", "box-wardrobe"] },
];
