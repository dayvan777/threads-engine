import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { adminStats, checkAdmin } from "@/server/admin/stats";
import { newScan } from "../fixtures";

describe("checkAdmin", () => {
  it("no session → login", async () => {
    expect(await checkAdmin(async () => null, new MemoryStore())).toEqual({ kind: "login" });
  });
  it("non-admin → not_found (not 403)", async () => {
    expect(await checkAdmin(async () => "u1", new MemoryStore())).toEqual({ kind: "not_found" });
  });
  it("admin → ok", async () => {
    const s = new MemoryStore();
    s.admins.add("u1");
    expect(await checkAdmin(async () => "u1", s)).toEqual({ kind: "ok", userId: "u1" });
  });
});

describe("adminStats", () => {
  it("counts the seeded data exactly", async () => {
    const s = new MemoryStore(() => new Date("2026-12-03T10:00:00Z"));
    const ids: string[] = [];
    for (let i = 0; i < 8; i++) ids.push((await s.insertScan(newScan({ country: i < 4 ? "DE" : "AT" }))).id);
    for (const id of ids.slice(0, 5)) await s.updateScan(id, { status: "done" });
    await s.incrementShare(ids[0]!);
    await s.incrementShare(ids[1]!);
    await s.incrementShare(ids[1]!);
    await s.updateScan(ids[5]!, { status: "failed", failReason: "no_items" });
    await s.updateScan(ids[6]!, { status: "queued" });
    s.spend.set("2026-12-03", { spent: 1_200_000, reserved: 0 });
    await s.upsertWaitlist({ email: "a@b.de", country: "DE", plz: "10115", moveMonth: null, locale: "de", scanId: ids[0]! });
    await s.upsertWaitlist({ email: "c@b.de", country: "DE", plz: "10999", moveMonth: null, locale: "de", scanId: null });
    await s.upsertProviderInterest({ kind: "driver", name: "M", email: "m@x.de", phone: "+49 1", plz: "50667", vehicle: "van_3_5t" });

    const st = await adminStats(s, new Date("2026-11-01T00:00:00Z"), 1.08);
    expect(st.kpis).toMatchObject({ created: 8, done: 5, failed: 1, queued: 1, shareRate: 0.4, deScans: 4, deScanToWaitlist: 0.25 });
    expect(st.spend).toEqual([{ day: "2026-12-03", usd: 1.2, eur: 1.2 / 1.08 }]);
    expect(st.demandByPlz).toEqual([{ prefix: "10", count: 2 }]);
    expect(st.waitlistByCountry).toEqual([{ country: "DE", count: 2 }]);
    expect(st.supplyByPlz).toEqual([{ prefix: "50", helper: 0, driver: 1, company: 0 }]);
  });
});
