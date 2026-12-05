import type { Totals, Vehicle } from "@/domain/inventory";
import { DEFAULT_COEFFICIENTS, type TotalsCoefficients } from "@/domain/totals";

export type Ladder = {
  /** End of the scale in m³: one truck. */
  max: number;
  stops: { vehicle: Vehicle; capM3: number; at: number }[];
  /** Where the scan's volume sits on the scale, 0–1 (the end when it needs more than one truck). */
  marker: number;
  chosen: Vehicle;
  count: number;
  sentence: "car" | "van" | "truck" | "trucks";
};

/** The van ladder: car, van and truck on one linear scale from 0 to a truck's load space, with the scan's m³ on it. */
export function vehicleLadder(t: Totals, c: TotalsCoefficients = DEFAULT_COEFFICIENTS): Ladder {
  const max = c.truckCapacityM3;
  const stop = (vehicle: Vehicle, capM3: number) => ({ vehicle, capM3, at: capM3 / max });
  return {
    max,
    stops: [stop("car", c.carMaxM3), stop("van_3_5t", c.vanMaxM3), stop("truck_7_5t", c.truckCapacityM3)],
    marker: Math.min(1, Math.max(0, t.volumeM3 / max)),
    chosen: t.vehicle,
    count: t.vehicleCount,
    sentence: t.vehicle === "car" ? "car" : t.vehicle === "van_3_5t" ? "van" : t.vehicleCount > 1 ? "trucks" : "truck",
  };
}
