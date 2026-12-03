import { describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { checkScanQuota } from "@/server/guards/quota";
import { costMicroUsd, reserveBudget, SCAN_RESERVE_MICRO_USD } from "@/server/guards/budget";
import { verifyTurnstile } from "@/server/guards/turnstile";
import { newScan } from "../fixtures";

const NOW = new Date("2026-12-03T12:00:00Z");
const LIMITS = { perDevice: 3, perIp: 20 };

describe("checkScanQuota", () => {
  it("lets a 4th person on a shared IP scan but stops the 4th scan of one device", async () => {
    const s = new MemoryStore(() => NOW);
    for (let i = 0; i < 3; i++) await s.insertScan(newScan({ deviceId: "A", ipHash: "X" }));
    expect(await checkScanQuota(s, { deviceId: "B", ipHash: "X" }, NOW, LIMITS)).toEqual({ ok: true });
    expect(await checkScanQuota(s, { deviceId: "A", ipHash: "X" }, NOW, LIMITS)).toEqual({ ok: false, reason: "device_limit" });
  });
  it("stops the 21st scan on one IP", async () => {
    const s = new MemoryStore(() => NOW);
    for (let i = 0; i < 20; i++) await s.insertScan(newScan({ deviceId: `d${i}`, ipHash: "X" }));
    expect(await checkScanQuota(s, { deviceId: "new", ipHash: "X" }, NOW, LIMITS)).toEqual({ ok: false, reason: "ip_limit" });
  });
  it("forgets scans older than 24h", async () => {
    let now = new Date("2026-12-01T00:00:00Z");
    const s = new MemoryStore(() => now);
    for (let i = 0; i < 3; i++) await s.insertScan(newScan({ deviceId: "A" }));
    now = NOW;
    expect(await checkScanQuota(s, { deviceId: "A", ipHash: "ip-x" }, NOW, LIMITS)).toEqual({ ok: true });
  });
});

describe("budget", () => {
  it("prices an Opus scan at about 0.18 USD", () => {
    expect(costMicroUsd("claude-opus-5-5", { input_tokens: 20_000, output_tokens: 5_000 })).toBe(180_000);
  });
  it("prices cache reads", () => {
    expect(costMicroUsd("claude-haiku-5-5", { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000 })).toBe(10_000);
  });
  it("allows 135 Opus reservations under a 50 EUR cap and refuses the 136th", async () => {
    const s = new MemoryStore();
    const cfg = { dailyAiBudgetEur: 50, usdPerEur: 1.08 };
    expect(SCAN_RESERVE_MICRO_USD["claude-opus-5-5"]).toBe(400_000);
    for (let i = 0; i < 135; i++) expect((await reserveBudget(s, "claude-opus-5-5", NOW, cfg)).ok).toBe(true);
    expect((await reserveBudget(s, "claude-opus-5-5", NOW, cfg)).ok).toBe(false);
  });
});

describe("verifyTurnstile", () => {
  it("is false when Cloudflare says no", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false })));
    expect(await verifyTurnstile("tok", "1.2.3.4", "secret", f)).toBe(false);
  });
  it("is false when the request throws", async () => {
    const f = vi.fn().mockRejectedValue(new Error("down"));
    expect(await verifyTurnstile("tok", "1.2.3.4", "secret", f)).toBe(false);
  });
  it("is true on success and sends the secret", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true })));
    expect(await verifyTurnstile("tok", "1.2.3.4", "secret", f)).toBe(true);
    expect(String(f.mock.calls[0]![1].body)).toContain("secret=secret");
  });
  it("is false for an empty token without calling out", async () => {
    const f = vi.fn();
    expect(await verifyTurnstile("", "1.2.3.4", "secret", f)).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
});
