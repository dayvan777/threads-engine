import type { Item } from "@/domain/inventory";
import type { NewScan } from "@/server/store/types";

export function item(p: Partial<Item> & Pick<Item, "name" | "category" | "qty" | "volumeM3" | "weightKg">): Item {
  return { id: p.name, room: "Wohnzimmer", fragile: false, needsDisassembly: false, ...p };
}

export const FIXTURE: Item[] = [
  item({ name: "Sofa", category: "seating", qty: 1, volumeM3: 1.5, weightKg: 50 }),
  item({ name: "Kleiderschrank", category: "storage", qty: 1, volumeM3: 1.8, weightKg: 80 }),
  item({ name: "Umzugskarton", category: "box", qty: 20, volumeM3: 0.06, weightKg: 12 }),
];


export const newScan = (o: Partial<NewScan> = {}): NewScan => ({
  shareSlug: crypto.randomUUID().slice(0, 10),
  editTokenHash: "h",
  deviceId: "dev-a",
  ipHash: "ip-x",
  locale: "de",
  country: "DE",
  frameCount: 3,
  ...o,
});

