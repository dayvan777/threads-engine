import type { Item, ItemCategory } from "@/domain/inventory";

/**
 * The rendered object family (mobile/assets/objects): one soft 3D object per kind of thing. They illustrate;
 * the numbers next to them carry the data.
 */
export const OBJECTS = ["van", "boxes", "sofa", "wardrobe", "kitchen", "fragile", "tools", "gloves", "flat"] as const;
export type ObjectKey = (typeof OBJECTS)[number];

const BY_CATEGORY: Record<ItemCategory, ObjectKey> = {
  furniture: "wardrobe", storage: "wardrobe", bed: "wardrobe", table: "wardrobe",
  seating: "sofa",
  appliance: "kitchen",
  box: "boxes", sports: "boxes", other: "boxes",
  decor: "fragile", electronics: "fragile",
};

export const objectForCategory = (c: ItemCategory): ObjectKey => BY_CATEGORY[c];

/** Usual room names (de/en) first; matched as word starts, so "Kinderzimmer" is a bedroom-like room. */
const BY_NAME: [RegExp, ObjectKey][] = [
  [/küche|kitchen/i, "kitchen"],
  [/wohn|living|lounge/i, "sofa"],
  [/schlaf|bed|kinder|child|gäste|guest/i, "wardrobe"],
  [/flur|diele|hall|keller|basement|abstell|storage|dachboden|attic/i, "boxes"],
];

/** The object for a room's section header: by its name, else by the category holding the most m³ there. */
export function objectForRoom(room: string, items: readonly Item[]): ObjectKey {
  for (const [re, key] of BY_NAME) if (re.test(room)) return key;
  const vol = new Map<ItemCategory, number>();
  for (const it of items) if (it.room === room) vol.set(it.category, (vol.get(it.category) ?? 0) + it.qty * it.volumeM3);
  const top = [...vol].sort((a, b) => b[1] - a[1])[0];
  return top ? BY_CATEGORY[top[0]] : "boxes";
}
