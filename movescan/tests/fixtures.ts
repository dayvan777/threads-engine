import type { Item } from "@/domain/inventory";
import { computeTotals } from "@/domain/totals";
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


import type { NewFirm, NewQuoteRequest } from "@/server/store/types";
import type { Quote, Tariff } from "@/domain/quote";

export const TARIFF: Tariff = {
  pricePerM3Eur: 40, includedKm: 0, pricePerKmEur: 1.2, floorSurchargePerM3Eur: 0, disassemblyPerItemEur: 0,
  parkingPermitEur: 0, boxPriceEur: 0, minimumPriceEur: 0, includes: { montage: false, boxes: 0, parking: false },
};

export const newFirm = (o: Partial<NewFirm> = {}): NewFirm => ({
  slug: `firm-${crypto.randomUUID().slice(0, 8)}`,
  name: "Umzug Müller",
  legalName: "Müller Umzüge GmbH",
  city: "Karlsruhe",
  depotPlz: "76131",
  serviceRadiusKm: 50,
  tariff: TARIFF,
  approvedAt: new Date("2026-12-01T00:00:00Z"),
  ...o,
});

export const newRequest = (scanId: string, o: Partial<NewQuoteRequest> = {}): NewQuoteRequest => ({
  scanId,
  details: {
    from: { floor: 2, elevator: false, parkingPermit: false, street: "Kaiserstr. 1", plz: "76131" },
    to: { floor: 0, elevator: true, parkingPermit: false, street: "Hauptstr. 5", plz: "76829" },
    depotToFromKm: 3, fromToKm: 30, toToDepotKm: 33, wantsBoxes: false,
  },
  moveWindow: { earliest: "2027-01-10", latest: "2027-01-20" },
  contact: { name: "Anna Beispiel", phone: "+49 721 000000", email: "anna@example.de" },
  inventory: { items: FIXTURE, totals: computeTotals(FIXTURE) },
  consentText: "Ich stimme zu, dass meine Daten an Umzugsfirmen weitergegeben werden.",
  consentAt: new Date("2026-12-07T10:00:00Z"),
  ...o,
});

export const QUOTE: Quote = {
  lines: [{ key: "volume", qty: 10, unitEur: 40, totalEur: 400 }],
  subtotalEur: 400, minimumApplied: false, totalEur: 400, included: [], extras: [],
};
