import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { newScan } from "../fixtures";

describe("MemoryStore contract", () => {
  it("round-trips frame rooms and defaults to null", async () => {
    const s = new MemoryStore();
    const a = await s.insertScan(newScan({ frameRooms: ["Küche", null, "Flur"] }));
    const b = await s.insertScan(newScan());
    expect((await s.getScanById(a.id))!.frameRooms).toEqual(["Küche", null, "Flur"]);
    expect((await s.getScanById(b.id))!.frameRooms).toBeNull();
  });

  it("claims a scan exactly once", async () => {
    const s = new MemoryStore();
    const row = await s.insertScan(newScan());
    expect(await s.claimScanForAnalysis(row.id)).toBe(true);
    expect(await s.claimScanForAnalysis(row.id)).toBe(false);
  });

  it("reserves budget up to the cap", async () => {
    const s = new MemoryStore();
    expect(await s.reserveBudget("2026-12-03", 200_000, 500_000)).toBe(true);
    expect(await s.reserveBudget("2026-12-03", 200_000, 500_000)).toBe(true);
    expect(await s.reserveBudget("2026-12-03", 200_000, 500_000)).toBe(false);
  });

  it("settles a reservation into actual spend", async () => {
    const s = new MemoryStore();
    await s.reserveBudget("2026-12-03", 400_000, 1_000_000);
    await s.settleBudget("2026-12-03", 400_000, 180_000);
    expect(await s.spentMicroUsd("2026-12-03")).toEqual({ spent: 180_000, reserved: 0 });
  });

  it("counts scans only after `since`", async () => {
    let now = new Date("2026-12-01T00:00:00Z");
    const s = new MemoryStore(() => now);
    await s.insertScan(newScan());
    now = new Date("2026-12-03T00:00:00Z");
    await s.insertScan(newScan());
    expect(await s.countScansSince({ deviceId: "dev-a" }, new Date("2026-12-02T00:00:00Z"))).toBe(1);
    expect(await s.countScansSince({ ipHash: "ip-x" }, new Date("2026-11-30T00:00:00Z"))).toBe(2);
  });

  it("counts scans started from a firm's customer link", async () => {
    let now = new Date("2026-11-30T12:00:00Z");
    const s = new MemoryStore(() => now);
    await s.insertScan(newScan({ firmId: "f1" }));
    now = new Date("2026-12-02T12:00:00Z");
    await s.insertScan(newScan({ firmId: "f1" }));
    await s.insertScan(newScan({ firmId: "f2" }));
    await s.insertScan(newScan());
    expect(await s.countScansSince({ firmId: "f1" }, new Date("2026-12-01T00:00:00Z"))).toBe(1);
    expect(await s.countScansSince({ firmId: "f1" }, new Date("2026-11-01T00:00:00Z"))).toBe(2);
  });

  it("upserts duplicate waitlist entries", async () => {
    const s = new MemoryStore();
    const w = { email: "a@b.de", country: "DE", plz: "76829", moveMonth: null, locale: "de" as const, scanId: null };
    await s.upsertWaitlist(w);
    await expect(s.upsertWaitlist({ ...w, plz: "76131" })).resolves.toBeUndefined();
    expect(s.waitlist).toHaveLength(1);
  });
});
