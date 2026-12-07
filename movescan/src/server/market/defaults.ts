import type { Tariff } from "@/domain/quote";
import type { NewFirm, Store } from "@/server/store/types";

/** The tariff of the Firma screen mock-up; every new firm starts with it and edits it afterwards. */
export const DEFAULT_TARIFF: Tariff = {
  pricePerM3Eur: 48,
  includedKm: 0,
  pricePerKmEur: 2.4,
  floorSurchargePerM3Eur: 2.5,
  disassemblyPerItemEur: 60,
  parkingPermitEur: 105,
  boxPriceEur: 3,
  minimumPriceEur: 390,
  includes: { montage: false, boxes: 40, parking: false },
};

export const DEMO_FIRM_USER_ID = "demo-firm";

/** The three seeded demo firms (also the app's offline demo build). */
export const DEMO_FIRMS: NewFirm[] = [
  {
    slug: "umzuege-nord", name: "Umzüge Nord", legalName: "Umzüge Nord GmbH", city: "Berlin", depotPlz: "13187", serviceRadiusKm: 40,
    tariff: DEFAULT_TARIFF, ownerUserId: DEMO_FIRM_USER_ID,
  },
  {
    slug: "kiez-transporte", name: "Kiez Transporte", legalName: "Kiez Transporte UG", city: "Berlin", depotPlz: "12047", serviceRadiusKm: 40,
    tariff: {
      pricePerM3Eur: 41, includedKm: 0, pricePerKmEur: 1.9, floorSurchargePerM3Eur: 2, disassemblyPerItemEur: 70,
      parkingPermitEur: 120, boxPriceEur: 3.5, minimumPriceEur: 320, includes: { montage: false, boxes: 20, parking: false },
    },
  },
  {
    slug: "hansen-soehne", name: "Hansen & Söhne", legalName: "Hansen & Söhne Umzüge GmbH", city: "Berlin", depotPlz: "10247", serviceRadiusKm: 40,
    tariff: {
      pricePerM3Eur: 56, includedKm: 0, pricePerKmEur: 2.9, floorSurchargePerM3Eur: 3, disassemblyPerItemEur: 55,
      parkingPermitEur: 95, boxPriceEur: 3, minimumPriceEur: 450, includes: { montage: true, boxes: 50, parking: true },
    },
  },
];

/** Demo mode: makes sure the three seeded firms exist (idempotent). They count as approved. */
export async function ensureDemoFirms(store: Store, now: Date = new Date()): Promise<void> {
  for (const f of DEMO_FIRMS) {
    const existing = await store.getFirmBySlug(f.slug);
    if (!existing) await store.insertFirm({ ...structuredClone(f), approvedAt: now });
    else if (!existing.approvedAt) await store.approveFirm(existing.id, now);
  }
}
