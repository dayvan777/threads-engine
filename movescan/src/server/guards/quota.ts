import type { Store } from "@/server/store/types";

export type QuotaResult = { ok: true } | { ok: false; reason: "device_limit" | "ip_limit" };

export async function checkScanQuota(
  store: Store,
  who: { deviceId: string; ipHash: string },
  now: Date,
  limits: { perDevice: number; perIp: number },
): Promise<QuotaResult> {
  const since = new Date(now.getTime() - 24 * 3600 * 1000);
  const [byDevice, byIp] = await Promise.all([
    store.countScansSince({ deviceId: who.deviceId }, since),
    store.countScansSince({ ipHash: who.ipHash }, since),
  ]);
  if (byDevice >= limits.perDevice) return { ok: false, reason: "device_limit" };
  if (byIp >= limits.perIp) return { ok: false, reason: "ip_limit" };
  return { ok: true };
}
