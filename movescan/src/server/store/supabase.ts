import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AdminSnapshot, NewScan, ProviderInterest, ScanPatch, ScanRow, Store, WaitlistEntry } from "./types";

type DbScan = {
  id: string; share_slug: string; edit_token_hash: string; device_id: string; ip_hash: string;
  locale: ScanRow["locale"]; country: string | null; status: ScanRow["status"]; fail_reason: ScanRow["failReason"];
  frame_count: number; frame_rooms: (string | null)[] | null; items: ScanRow["items"]; totals: ScanRow["totals"]; model: string | null;
  cost_usd: string | number; notify_email: string | null; share_count: number; created_at: string;
  frames_deleted_at: string | null;
};

const toUsd = (micro: number) => (micro / 1_000_000).toFixed(6);
const toMicro = (usd: string | number) => Math.round(Number(usd) * 1_000_000);

function fromDb(r: DbScan): ScanRow {
  return {
    id: r.id, shareSlug: r.share_slug, editTokenHash: r.edit_token_hash, deviceId: r.device_id,
    ipHash: r.ip_hash, locale: r.locale, country: r.country, status: r.status, failReason: r.fail_reason,
    frameCount: r.frame_count, frameRooms: r.frame_rooms ?? null, items: r.items, totals: r.totals, model: r.model,
    costMicroUsd: toMicro(r.cost_usd), notifyEmail: r.notify_email, shareCount: r.share_count,
    createdAt: new Date(r.created_at), framesDeletedAt: r.frames_deleted_at ? new Date(r.frames_deleted_at) : null,
  };
}

function patchToDb(p: ScanPatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (p.status !== undefined) out.status = p.status;
  if (p.failReason !== undefined) out.fail_reason = p.failReason;
  if (p.items !== undefined) out.items = p.items;
  if (p.totals !== undefined) out.totals = p.totals;
  if (p.model !== undefined) out.model = p.model;
  if (p.costMicroUsd !== undefined) out.cost_usd = toUsd(p.costMicroUsd);
  if (p.notifyEmail !== undefined) out.notify_email = p.notifyEmail;
  if (p.country !== undefined) out.country = p.country;
  if (p.framesDeletedAt !== undefined) out.frames_deleted_at = p.framesDeletedAt?.toISOString() ?? null;
  return out;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`supabase: ${res.error.message}`);
  return res.data;
}

export class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  get client() {
    return this.db;
  }

  static fromServiceKey(url: string, serviceKey: string) {
    return new SupabaseStore(createClient(url, serviceKey, { auth: { persistSession: false } }));
  }

  async insertScan(s: NewScan) {
    const row = check(await this.db.from("scans").insert({
      share_slug: s.shareSlug, edit_token_hash: s.editTokenHash, device_id: s.deviceId, ip_hash: s.ipHash,
      locale: s.locale, country: s.country, frame_count: s.frameCount,
      frame_rooms: s.frameRooms ?? null,
    }).select().single());
    return fromDb(row as DbScan);
  }
  async getScanById(id: string) {
    const r = check(await this.db.from("scans").select().eq("id", id).maybeSingle());
    return r ? fromDb(r as DbScan) : null;
  }
  async getScanBySlug(slug: string) {
    const r = check(await this.db.from("scans").select().eq("share_slug", slug).maybeSingle());
    return r ? fromDb(r as DbScan) : null;
  }
  async claimScanForAnalysis(id: string) {
    return Boolean(check(await this.db.rpc("claim_scan_for_analysis", { p_id: id })));
  }
  async updateScan(id: string, patch: ScanPatch) {
    check(await this.db.from("scans").update(patchToDb(patch)).eq("id", id));
  }
  async incrementShare(id: string) {
    check(await this.db.rpc("increment_share", { p_id: id }));
  }
  async countScansSince(by: { deviceId: string } | { ipHash: string }, since: Date) {
    const q = this.db.from("scans").select("id", { count: "exact", head: true }).gte("created_at", since.toISOString());
    const res = "deviceId" in by ? await q.eq("device_id", by.deviceId) : await q.eq("ip_hash", by.ipHash);
    if (res.error) throw new Error(`supabase: ${res.error.message}`);
    return res.count ?? 0;
  }
  async reserveBudget(day: string, micro: number, capMicro: number) {
    return Boolean(check(await this.db.rpc("reserve_ai_budget", { p_day: day, p_amount: toUsd(micro), p_cap: toUsd(capMicro) })));
  }
  async settleBudget(day: string, reserved: number, actual: number) {
    check(await this.db.rpc("settle_ai_budget", { p_day: day, p_reserved: toUsd(reserved), p_actual: toUsd(actual) }));
  }
  async spentMicroUsd(day: string) {
    const r = check(await this.db.from("ai_spend").select().eq("day", day).maybeSingle()) as
      { usd: string; reserved_usd: string } | null;
    return { spent: r ? toMicro(r.usd) : 0, reserved: r ? toMicro(r.reserved_usd) : 0 };
  }
  async upsertWaitlist(w: WaitlistEntry) {
    check(await this.db.from("waitlist").upsert({
      email: w.email, country: w.country, plz: w.plz, move_month: w.moveMonth, locale: w.locale, scan_id: w.scanId,
    }, { onConflict: "email,country" }));
  }
  async upsertProviderInterest(p: ProviderInterest) {
    check(await this.db.from("provider_interest").upsert({
      kind: p.kind, name: p.name, email: p.email, phone: p.phone, plz: p.plz, vehicle: p.vehicle,
    }, { onConflict: "email" }));
  }
  async listScansForCleanup(before: Date, limit: number) {
    const rows = check(await this.db.from("scans").select().lt("created_at", before.toISOString())
      .is("frames_deleted_at", null).limit(limit));
    return (rows as DbScan[]).map(fromDb);
  }
  async listQueuedScans(limit: number) {
    const rows = check(await this.db.from("scans").select().eq("status", "queued")
      .order("created_at", { ascending: true }).limit(limit));
    return (rows as DbScan[]).map(fromDb);
  }
  async isAdmin(userId: string) {
    return Boolean(check(await this.db.from("admins").select("user_id").eq("user_id", userId).maybeSingle()));
  }
  async adminSnapshot(since: Date): Promise<AdminSnapshot> {
    const iso = since.toISOString();
    const [scans, spend, waitlist, providers] = await Promise.all([
      this.db.from("scans").select("id,status,share_count,country,created_at").gte("created_at", iso).limit(50_000),
      this.db.from("ai_spend").select("day,usd").gte("day", iso.slice(0, 10)).order("day"),
      this.db.from("waitlist").select("country,plz,scan_id").gte("created_at", iso).limit(50_000),
      this.db.from("provider_interest").select("kind,plz").gte("created_at", iso).limit(50_000),
    ]);
    return {
      scans: (check(scans) as { id: string; status: ScanRow["status"]; share_count: number; country: string | null; created_at: string }[])
        .map((r) => ({ id: r.id, status: r.status, shareCount: r.share_count, country: r.country, createdAt: new Date(r.created_at) })),
      spend: (check(spend) as { day: string; usd: string }[]).map((r) => ({ day: r.day, microUsd: toMicro(r.usd) })),
      waitlist: (check(waitlist) as { country: string; plz: string | null; scan_id: string | null }[])
        .map((r) => ({ country: r.country, plz: r.plz, scanId: r.scan_id })),
      providers: check(providers) as { kind: ProviderInterest["kind"]; plz: string }[],
    };
  }
}
