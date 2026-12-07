import { z } from "zod";
import type { Item, Totals } from "./inventory";

/** All amounts are EUR gross (incl. MwSt.). */
const money = z.number().finite().min(0);

export const TariffSchema = z.object({
  /** base price per m³ incl. loading, transport within included km, unloading */
  pricePerM3Eur: z.number().finite().gt(0),
  includedKm: z.number().int().min(0).default(0),
  /** per km beyond includedKm; km = depot→from + from→to + to→depot */
  pricePerKmEur: money.default(0),
  /** per floor above ground floor and per m³, per address, only when no elevator */
  floorSurchargePerM3Eur: money.default(0),
  /** Abbau + Aufbau per item unit with needsDisassembly */
  disassemblyPerItemEur: money.default(0),
  /** Halteverbotszone, per address that requests it */
  parkingPermitEur: money.default(0),
  /** per box sold when the customer wants boxes */
  boxPriceEur: money.default(0),
  minimumPriceEur: money.default(0),
  /** extras the firm gives for free */
  includes: z
    .object({
      montage: z.boolean().default(false),
      boxes: z.number().int().min(0).default(0),
      parking: z.boolean().default(false),
    })
    .default({ montage: false, boxes: 0, parking: false }),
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
  depotToFromKm: z.number().finite().min(0),
  fromToKm: z.number().finite().min(0),
  toToDepotKm: z.number().finite().min(0),
  wantsBoxes: z.boolean().default(false),
});
export type MoveDetails = z.infer<typeof MoveDetailsSchema>;

export type QuoteLine = {
  key: "volume" | "distance" | "floors" | "disassembly" | "parking" | "boxes";
  qty: number;
  unitEur: number;
  totalEur: number;
};
export type ExtraKey = "montage" | "boxes" | "parking";
export type Quote = {
  lines: QuoteLine[];
  subtotalEur: number;
  minimumApplied: boolean;
  totalEur: number;
  /** extras the firm includes for free */
  included: ExtraKey[];
  /** add-ons the customer could still choose: not included, not requested, with price */
  extras: { key: ExtraKey; totalEur: number }[];
};

const toCents = (eur: number) => Math.round(eur * 100);

export function computeQuote(input: { items: Item[]; totals: Totals; details: MoveDetails; tariff: Tariff }): Quote {
  const { items, totals, details, tariff } = input;
  const lines: QuoteLine[] = [];
  const add = (key: QuoteLine["key"], qty: number, unitEur: number, always = false) => {
    if (!always && (qty <= 0 || unitEur <= 0)) return;
    lines.push({ key, qty, unitEur, totalEur: toCents(qty * unitEur) / 100 });
  };

  const inc = tariff.includes;
  const included: ExtraKey[] = [];
  const extras: Quote["extras"] = [];
  const offer = (key: ExtraKey, qty: number, unitEur: number) => {
    const totalEur = toCents(qty * unitEur) / 100;
    if (totalEur > 0) extras.push({ key, totalEur });
  };

  add("volume", totals.volumeM3, tariff.pricePerM3Eur, true);
  const km = details.depotToFromKm + details.fromToKm + details.toToDepotKm;
  add("distance", Math.ceil(Math.max(0, km - tariff.includedKm)), tariff.pricePerKmEur);
  const floors = (details.from.elevator ? 0 : details.from.floor) + (details.to.elevator ? 0 : details.to.floor);
  add("floors", floors, toCents(tariff.floorSurchargePerM3Eur * totals.volumeM3) / 100);

  const disassembly = items.reduce((n, it) => n + (it.needsDisassembly ? it.qty : 0), 0);
  if (inc.montage) included.push("montage");
  else add("disassembly", disassembly, tariff.disassemblyPerItemEur);
  if (!inc.montage) offer("montage", disassembly, tariff.disassemblyPerItemEur);

  if (inc.boxes > 0) included.push("boxes");
  const chargeable = Math.max(0, totals.boxes - inc.boxes);
  if (details.wantsBoxes) add("boxes", chargeable, tariff.boxPriceEur);
  else offer("boxes", chargeable, tariff.boxPriceEur);

  const permits = Number(details.from.parkingPermit) + Number(details.to.parkingPermit);
  if (inc.parking) included.push("parking");
  else {
    add("parking", permits, tariff.parkingPermitEur);
    if (permits === 0) offer("parking", 2, tariff.parkingPermitEur);
  }

  const subtotalCents = lines.reduce((s, l) => s + toCents(l.totalEur), 0);
  const minimumCents = toCents(tariff.minimumPriceEur);
  const minimumApplied = minimumCents > subtotalCents;
  const baseCents = Math.max(subtotalCents, minimumCents);
  const totalCents = Math.ceil(baseCents / 500) * 500;

  return { lines, subtotalEur: subtotalCents / 100, minimumApplied, totalEur: totalCents / 100, included, extras };
}
