import type { AdminSnapshot, NewScan, ProviderInterest, ScanPatch, ScanRow, Store, WaitlistEntry } from "./types";

/** In-memory Store for tests and local fake mode. Single-threaded JS makes each method atomic. */
export class MemoryStore implements Store {
  scans = new Map<string, ScanRow>();
  spend = new Map<string, { spent: number; reserved: number }>();
  waitlist: (WaitlistEntry & { createdAt: Date })[] = [];
  providers: (ProviderInterest & { createdAt: Date })[] = [];
  admins = new Set<string>();
  constructor(private now: () => Date = () => new Date()) {}

  async insertScan(s: NewScan): Promise<ScanRow> {
    const row: ScanRow = {
      ...s,
      frameRooms: s.frameRooms ?? null,
      id: crypto.randomUUID(),
      status: "created",
      failReason: null,
      items: null,
      totals: null,
      model: null,
      costMicroUsd: 0,
      notifyEmail: null,
      shareCount: 0,
      createdAt: this.now(),
      framesDeletedAt: null,
    };
    this.scans.set(row.id, row);
    return { ...row };
  }
  async getScanById(id: string) {
    const r = this.scans.get(id);
    return r ? structuredClone(r) : null;
  }
  async getScanBySlug(slug: string) {
    for (const r of this.scans.values()) if (r.shareSlug === slug) return structuredClone(r);
    return null;
  }
  async claimScanForAnalysis(id: string) {
    const r = this.scans.get(id);
    if (!r || !["created", "failed", "queued"].includes(r.status)) return false;
    r.status = "analyzing";
    return true;
  }
  async updateScan(id: string, patch: ScanPatch) {
    const r = this.scans.get(id);
    if (r) Object.assign(r, structuredClone(patch));
  }
  async incrementShare(id: string) {
    const r = this.scans.get(id);
    if (r) r.shareCount += 1;
  }
  async countScansSince(by: { deviceId: string } | { ipHash: string }, since: Date) {
    let n = 0;
    for (const r of this.scans.values()) {
      if (r.createdAt < since) continue;
      if ("deviceId" in by ? r.deviceId === by.deviceId : r.ipHash === by.ipHash) n++;
    }
    return n;
  }
  async reserveBudget(day: string, micro: number, cap: number) {
    const d = this.spend.get(day) ?? { spent: 0, reserved: 0 };
    this.spend.set(day, d);
    if (d.spent + d.reserved + micro > cap) return false;
    d.reserved += micro;
    return true;
  }
  async settleBudget(day: string, reserved: number, actual: number) {
    const d = this.spend.get(day) ?? { spent: 0, reserved: 0 };
    d.reserved = Math.max(0, d.reserved - reserved);
    d.spent += actual;
    this.spend.set(day, d);
  }
  async spentMicroUsd(day: string) {
    return { ...(this.spend.get(day) ?? { spent: 0, reserved: 0 }) };
  }
  async upsertWaitlist(w: WaitlistEntry) {
    const i = this.waitlist.findIndex((x) => x.email === w.email && x.country === w.country);
    const row = { ...w, createdAt: this.now() };
    if (i >= 0) this.waitlist[i] = row;
    else this.waitlist.push(row);
  }
  async upsertProviderInterest(p: ProviderInterest) {
    const i = this.providers.findIndex((x) => x.email === p.email);
    const row = { ...p, createdAt: this.now() };
    if (i >= 0) this.providers[i] = row;
    else this.providers.push(row);
  }
  async listScansForCleanup(before: Date, limit: number) {
    return [...this.scans.values()]
      .filter((r) => r.createdAt < before && r.framesDeletedAt === null)
      .slice(0, limit)
      .map((r) => structuredClone(r));
  }
  async listQueuedScans(limit: number) {
    return [...this.scans.values()]
      .filter((r) => r.status === "queued")
      .sort((a, b) => +a.createdAt - +b.createdAt)
      .slice(0, limit)
      .map((r) => structuredClone(r));
  }
  async isAdmin(userId: string) {
    return this.admins.has(userId);
  }
  async adminSnapshot(since: Date): Promise<AdminSnapshot> {
    const sinceDay = since.toISOString().slice(0, 10);
    return {
      scans: [...this.scans.values()]
        .filter((r) => r.createdAt >= since)
        .map(({ id, status, shareCount, country, createdAt }) => ({ id, status, shareCount, country, createdAt })),
      spend: [...this.spend.entries()]
        .filter(([day]) => day >= sinceDay)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([day, v]) => ({ day, microUsd: v.spent })),
      waitlist: this.waitlist.filter((w) => w.createdAt >= since).map(({ country, plz, scanId }) => ({ country, plz, scanId })),
      providers: this.providers.filter((p) => p.createdAt >= since).map(({ kind, plz }) => ({ kind, plz })),
    };
  }
}
