import type { Store } from "@/server/store/types";

export type AdminCheck = { kind: "login" } | { kind: "not_found" } | { kind: "ok"; userId: string };

/** Non-admins get a 404 so the page's existence isn't revealed. */
export async function checkAdmin(getUserId: () => Promise<string | null>, store: Store): Promise<AdminCheck> {
  const userId = await getUserId();
  if (!userId) return { kind: "login" };
  return (await store.isAdmin(userId)) ? { kind: "ok", userId } : { kind: "not_found" };
}

const countBy = <T,>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return m;
};

export async function adminStats(store: Store, since: Date, usdPerEur: number) {
  const snap = await store.adminSnapshot(since);
  const done = snap.scans.filter((s) => s.status === "done");
  const deScans = snap.scans.filter((s) => s.country === "DE");
  const deIds = new Set(deScans.map((s) => s.id));
  const deConverted = new Set(snap.waitlist.filter((w) => w.scanId && deIds.has(w.scanId)).map((w) => w.scanId));

  const supply = new Map<string, { prefix: string; helper: number; driver: number; company: number }>();
  for (const p of snap.providers) {
    const prefix = p.plz.slice(0, 2);
    const row = supply.get(prefix) ?? { prefix, helper: 0, driver: 0, company: 0 };
    row[p.kind]++;
    supply.set(prefix, row);
  }

  return {
    kpis: {
      created: snap.scans.length,
      done: done.length,
      failed: snap.scans.filter((s) => s.status === "failed").length,
      queued: snap.scans.filter((s) => s.status === "queued").length,
      shareRate: done.length ? done.filter((s) => s.shareCount > 0).length / done.length : 0,
      deScans: deScans.length,
      deScanToWaitlist: deScans.length ? deConverted.size / deScans.length : 0,
      waitlist: snap.waitlist.length,
      providers: snap.providers.length,
    },
    spend: snap.spend.map((s) => ({ day: s.day, usd: s.microUsd / 1e6, eur: s.microUsd / 1e6 / usdPerEur })),
    waitlistByCountry: [...countBy(snap.waitlist, (w) => w.country)].map(([country, count]) => ({ country, count })).sort((a, b) => b.count - a.count),
    demandByPlz: [...countBy(snap.waitlist.filter((w) => w.plz), (w) => w.plz!.slice(0, 2))]
      .map(([prefix, count]) => ({ prefix, count })).sort((a, b) => b.count - a.count),
    supplyByPlz: [...supply.values()].sort((a, b) => a.prefix.localeCompare(b.prefix)),
  };
}

export function adminStatsForDays(store: Store, days: number, usdPerEur: number, now = new Date()) {
  return adminStats(store, new Date(now.getTime() - days * 86_400_000), usdPerEur);
}
