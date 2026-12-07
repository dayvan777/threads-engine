import { z } from "zod";
import type { Item, Totals } from "./inventory";

/** All amounts are EUR gross (incl. MwSt.). */
const money = z.number().finite().min(0);

export const TariffSchema = z.object({
  /** base price per m³ incl. loading, transport within included km, unloading */
  pricePerM3Eur: z.number().finite().gt(0),
  includedKm: z.number().int().min(0).default(30),
  /** per km beyond includedKm (one way distance) */
  pricePerKmEur: money.default(0),
  /** per floor above ground floor, per address, only when no elevator */
  floorSurchargeEur: money.default(0),
  /** Abbau + Aufbau per item unit with needsDisassembly */
  disassemblyPerItemEur: money.default(0),
  /** Halteverbotszone, per address that requests it */
  parkingPermitEur: money.default(0),
  /** per box sold when the customer wants boxes */
  boxPriceEur: money.default(0),
  minimumPriceEur: money.default(0),
});
export type Tariff = z.infer<typeof TariffSchema>;

const AddressSchema = z.object({
  floor: z.number().int().min(0).max(30),
  elevator: z.boolean(),
  parkingPermit: z.boolean(),
});

export const MoveDetailsSchema = z.object({
  from: AddressSchema,
  to: AddressSchema,
  distanceKm: z.number().finite().min(0),
  wantsBoxes: z.boolean().default(false),
});
export type MoveDetails = z.infer<typeof MoveDetailsSchema>;

export type QuoteLine = {
  key: "volume" | "distance" | "floors" | "disassembly" | "parking" | "boxes";
  qty: number;
  unitEur: number;
  totalEur: number;
};
export type Quote = {
  lines: QuoteLine[];
  subtotalEur: number;
  minimumApplied: boolean;
  totalEur: number;
};

const toCents = (eur: number) => Math.round(eur * 100);

export function computeQuote(input: { items: Item[]; totals: Totals; details: MoveDetails; tariff: Tariff }): Quote {
  const { items, totals, details, tariff } = input;
  const lines: QuoteLine[] = [];
  const add = (key: QuoteLine["key"], qty: number, unitEur: number, always = false) => {
    if (!always && (qty <= 0 || unitEur <= 0)) return;
    lines.push({ key, qty, unitEur, totalEur: toCents(qty * unitEur) / 100 });
  };

  add("volume", totals.volumeM3, tariff.pricePerM3Eur, true);
  add("distance", Math.ceil(Math.max(0, details.distanceKm - tariff.includedKm)), tariff.pricePerKmEur);
  const floors = (details.from.elevator ? 0 : details.from.floor) + (details.to.elevator ? 0 : details.to.floor);
  add("floors", floors, tariff.floorSurchargeEur);
  const disassembly = items.reduce((n, it) => n + (it.needsDisassembly ? it.qty : 0), 0);
  add("disassembly", disassembly, tariff.disassemblyPerItemEur);
  const permits = Number(details.from.parkingPermit) + Number(details.to.parkingPermit);
  add("parking", permits, tariff.parkingPermitEur);
  if (details.wantsBoxes) add("boxes", totals.boxes, tariff.boxPriceEur);

  const subtotalCents = lines.reduce((s, l) => s + toCents(l.totalEur), 0);
  const minimumCents = toCents(tariff.minimumPriceEur);
  const minimumApplied = minimumCents > subtotalCents;
  const baseCents = Math.max(subtotalCents, minimumCents);
  const totalCents = Math.ceil(baseCents / 500) * 500;

  return { lines, subtotalEur: subtotalCents / 100, minimumApplied, totalEur: totalCents / 100 };
}
