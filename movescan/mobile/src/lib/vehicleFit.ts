import type { Totals } from "@/domain/inventory";

export type VehicleFit = { sentence: "car" | "van" | "truck" | "trucks"; count: number };

/** Which sentence says what the load needs: a car, a van, a truck, or several trucks. */
export function vehicleFit(t: Pick<Totals, "vehicle" | "vehicleCount">): VehicleFit {
  const sentence = t.vehicle === "car" ? "car" : t.vehicle === "van_3_5t" ? "van" : t.vehicleCount > 1 ? "trucks" : "truck";
  return { sentence, count: t.vehicleCount };
}
