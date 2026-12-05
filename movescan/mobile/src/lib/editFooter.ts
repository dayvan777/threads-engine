import type { Totals, Vehicle } from "@/domain/inventory";
import { loadPercent } from "@/domain/totals";

const RANK: Record<Vehicle, number> = { car: 0, van_3_5t: 1, truck_7_5t: 2 };

export type EditFooter = {
  volumeM3: number;
  /** Change against the saved list, rounded to 0.1 m³. */
  deltaM3: number;
  loadPct: number;
  vehicle: Vehicle;
  vehicleCount: number;
  /** Whether the edits moved the move to a bigger ("up") or smaller ("down") vehicle. */
  change: "same" | "up" | "down";
};

/** The edit footer's consequences: new m³, the change, the load and whether another vehicle is now needed. */
export function editFooter(saved: Totals, now: Totals): EditFooter {
  const before = RANK[saved.vehicle] * 100 + saved.vehicleCount;
  const after = RANK[now.vehicle] * 100 + now.vehicleCount;
  return {
    volumeM3: now.volumeM3,
    deltaM3: Math.round((now.volumeM3 - saved.volumeM3) * 10) / 10 || 0,
    loadPct: loadPercent(now),
    vehicle: now.vehicle,
    vehicleCount: now.vehicleCount,
    change: after > before ? "up" : after < before ? "down" : "same",
  };
}
