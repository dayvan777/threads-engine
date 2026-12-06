import { z } from "zod";

export const ITEM_CATEGORIES = [
  "furniture", "appliance", "box", "bed", "table", "seating",
  "storage", "electronics", "decor", "sports", "other",
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const ItemFieldsSchema = z.object({
  room: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  category: z.enum(ITEM_CATEGORIES),
  qty: z.number().int().min(1).max(500),
  /** per unit */
  volumeM3: z.number().min(0.01).max(20),
  /** per unit */
  weightKg: z.number().min(0.1).max(500),
  fragile: z.boolean(),
  needsDisassembly: z.boolean(),
  /** the AI was genuinely unsure about this line; absent = false */
  uncertain: z.boolean().optional(),
});

export const ItemSchema = ItemFieldsSchema.extend({ id: z.string().min(1).max(64) });
export type Item = z.infer<typeof ItemSchema>;

/** Saving an item through an editor means the user has checked it, so the flag is dropped. */
export function clearUncertain<T extends { uncertain?: boolean }>(item: T): Omit<T, "uncertain"> {
  const rest: Partial<T> = { ...item };
  delete rest.uncertain;
  return rest as Omit<T, "uncertain">;
}

export const MAX_ITEMS = 300;
export const InventorySchema = z.array(ItemSchema).max(MAX_ITEMS);

export const VEHICLES = ["car", "van_3_5t", "truck_7_5t"] as const;
export type Vehicle = (typeof VEHICLES)[number];

export type Totals = {
  itemCount: number;
  volumeM3: number;
  weightKg: number;
  boxes: number;
  vehicle: Vehicle;
  vehicleCount: number;
  helpers: number;
  crewHours: number;
};

export type PriceGuide = { lowEur: number; highEur: number; excludesTravel: true };
