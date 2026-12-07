import { describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { fakeAnalyzer, type AnalyzeResult, type FrameInput } from "@/server/ai/analyzer";
import {
  analyzeScan, createScan, getPublicScan, recordShare, setNotifyEmail, updateInventory,
  ServiceError, type FrameStorage, type ScanDeps,
} from "@/server/scans/service";
import { CreateScanBodySchema } from "@/server/scans/frameRooms";
import { computeTotals } from "@/domain/totals";
import { FIXTURE, newFirm } from "../fixtures";

const NOW = new Date("2026-12-03T12:00:00Z");

function fakeStorage(present = true): FrameStorage & { deleted: string[] } {
  const deleted: string[] = [];
  return {
    deleted,
    createUploadUrls: async (id, n) => Array.from({ length: n }, (_, i) => `https://up/${id}/${i}.jpg`),
    readFrames: async (_id, n) =>
      present ? Array.from({ length: n }, (): FrameInput => ({ mediaType: "image/jpeg", base64: "x" })) : null,
    deleteFrames: async (id) => { deleted.push(id); },
  };
}

const ok: AnalyzeResult = { ok: true, items: FIXTURE, model: "claude-opus-5-5", costMicroUsd: 150_000 };

function deps(over: Partial<ScanDeps> = {}): ScanDeps {
  return {
    store: new MemoryStore(() => NOW),
    analyzer: fakeAnalyzer(ok),
    storage: fakeStorage(),
    verifyCaptcha: async () => true,
    now: () => NOW,
    config: {
      scanModel: "claude-opus-5-5", dailyAiBudgetEur: 50, usdPerEur: 1.08,
      scansPerDevice: 3, scansPerIp: 20,
    },
    ...over,
  };
}
const input = { turnstileToken: "t", deviceId: "dev-a", ipHash: "ip-x", locale: "de" as const, country: "DE", frameCount: 3 };

async function created(d: ScanDeps) {
  return createScan(d, input);
}

describe("createScan firmSlug", () => {
  it("tags the scan with the firm of the customer link", async () => {
    const d = deps();
    const f = await d.store.insertFirm(newFirm({ slug: "mueller" }));
    const c = await createScan(d, { ...input, firmSlug: "mueller" });
    expect((await d.store.getScanById(c.scanId))!.firmId).toBe(f.id);
  });

  it("ignores an unknown slug", async () => {
    const d = deps();
    const c = await createScan(d, { ...input, firmSlug: "nope" });
    expect((await d.store.getScanById(c.scanId))!.firmId).toBeNull();
  });

  it("ignores the link of a firm that is not approved yet", async () => {
    const d = deps();
    await d.store.insertFirm(newFirm({ slug: "neu-firma", approvedAt: null }));
    const c = await createScan(d, { ...input, firmSlug: "neu-firma" });
    expect((await d.store.getScanById(c.scanId))!.firmId).toBeNull();
  });
});

describe("createScan frameRooms", () => {
  it("stores trimmed hints on the scan", async () => {
    const d = deps();
    const c = await createScan(d, { ...input, frameRooms: [" Küche ", null, "  "] });
    expect((await d.store.getScanById(c.scanId))!.frameRooms).toEqual(["Küche", null, null]);
  });
  it("rejects a length mismatch or an overlong label", async () => {
    await expect(createScan(deps(), { ...input, frameRooms: ["A"] })).rejects.toMatchObject({ code: "invalid" });
    await expect(createScan(deps(), { ...input, frameRooms: ["x".repeat(41), null, null] })).rejects.toMatchObject({ code: "invalid" });
  });
  it("passes the stored hints to the analyzer", async () => {
    const seen: unknown[] = [];
    const d = deps({ analyzer: { analyze: async (_f, _l, rooms) => (seen.push(rooms), ok) } });
    const c = await createScan(d, { ...input, frameRooms: ["Küche", null, "Flur"] });
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(seen).toEqual([["Küche", null, "Flur"]]);
  });
});

describe("updateInventory keeps uncertain", () => {
  it("preserves the flag on items it receives", async () => {
    const d = deps();
    const c = await createScan(d, input);
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    const r = await updateInventory(d, { scanId: c.scanId, editToken: c.editToken, items: [{ ...FIXTURE[0]!, uncertain: true }] });
    expect(r.items[0]!.uncertain).toBe(true);
  });
});

describe("CreateScanBodySchema", () => {
  const b = { turnstileToken: "t", locale: "de", frameCount: 2 };
  it("accepts a body without frameRooms (old clients)", () => {
    expect(CreateScanBodySchema.safeParse(b).success).toBe(true);
  });
  it("accepts matching frameRooms and rejects a mismatch", () => {
    expect(CreateScanBodySchema.safeParse({ ...b, frameRooms: ["A", null] }).success).toBe(true);
    expect(CreateScanBodySchema.safeParse({ ...b, frameRooms: ["A"] }).success).toBe(false);
  });
});

describe("createScan", () => {
  it("returns ids, a 10-char slug, a token and one upload url per frame", async () => {
    const r = await created(deps());
    expect(r.shareSlug).toMatch(/^[A-Za-z0-9_-]{10}$/);
    expect(r.editToken.length).toBeGreaterThanOrEqual(40);
    expect(r.uploadUrls).toHaveLength(3);
  });
  it("rejects a failed captcha", async () => {
    await expect(createScan(deps({ verifyCaptcha: async () => false }), input)).rejects.toMatchObject({ code: "captcha" });
  });
  it("enforces the device limit", async () => {
    const d = deps();
    for (let i = 0; i < 3; i++) await created(d);
    await expect(created(d)).rejects.toMatchObject({ code: "device_limit" });
  });
  it("stores only the token hash", async () => {
    const d = deps();
    const r = await created(d);
    const row = await d.store.getScanById(r.scanId);
    expect(row!.editTokenHash).not.toBe(r.editToken);
  });
});

describe("analyzeScan", () => {
  it("happy path: done with server-computed totals and a DE price guide", async () => {
    const d = deps();
    const c = await created(d);
    const r = await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(r.status).toBe("done");
    if (r.status !== "done") return;
    expect(r.totals).toEqual(computeTotals(FIXTURE));
    expect(r.priceGuide).toBeDefined();
  });

  it("deletes the frames right after a successful analysis", async () => {
    const storage = fakeStorage();
    const d = deps({ storage });
    const c = await created(d);
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(storage.deleted).toEqual([c.scanId]);
    expect((await d.store.getScanById(c.scanId))?.framesDeletedAt).toEqual(NOW);
  });

  it("keeps the frames when the analysis fails, so a retry still works", async () => {
    const storage = fakeStorage();
    const d = deps({ storage, analyzer: { analyze: async () => { throw new Error("down"); } } });
    const c = await created(d);
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(storage.deleted).toEqual([]);
  });

  it("no price guide outside Germany", async () => {
    const d = deps();
    const c = await createScan(d, { ...input, country: "US" });
    const r = await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(r.status === "done" && r.priceGuide).toBeFalsy();
  });

  it("Review Focus 2: concurrent analyze → one AI call, one spend", async () => {
    const analyze = vi.fn(async () => ok);
    const d = deps({ analyzer: { analyze } });
    const c = await created(d);
    const [a, b] = await Promise.all([
      analyzeScan(d, { scanId: c.scanId, editToken: c.editToken }),
      analyzeScan(d, { scanId: c.scanId, editToken: c.editToken }),
    ]);
    expect(analyze).toHaveBeenCalledTimes(1);
    expect([a.status, b.status].sort()).toEqual(["analyzing", "done"]);
    expect(await d.store.spentMicroUsd("2026-12-03")).toEqual({ spent: 150_000, reserved: 0 });
    // a later retry after done returns the stored result without calling the model
    const again = await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(again.status).toBe("done");
    expect(analyze).toHaveBeenCalledTimes(1);
  });

  it("budget exhausted → queued, analyzer not called", async () => {
    const analyze = vi.fn(async () => ok);
    const d = deps({ analyzer: { analyze } });
    d.config.dailyAiBudgetEur = 0.1;
    const c = await created(d);
    expect(await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken })).toEqual({ status: "queued" });
    expect(analyze).not.toHaveBeenCalled();
  });

  it("wrong edit token → unauthorized", async () => {
    const d = deps();
    const c = await created(d);
    await expect(analyzeScan(d, { scanId: c.scanId, editToken: "nope" })).rejects.toMatchObject({ code: "unauthorized" });
  });

  it("Review Focus 3: no_items → failed, spend recorded, retry possible", async () => {
    let n = 0;
    const d = deps({
      analyzer: fakeAnalyzer(() => (n++ === 0 ? { ok: false, reason: "no_items", model: "m", costMicroUsd: 90_000 } : ok)),
    });
    const c = await created(d);
    const first = await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(first).toEqual({ status: "failed", reason: "no_items" });
    expect((await d.store.spentMicroUsd("2026-12-03")).spent).toBe(90_000);
    const second = await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    expect(second.status).toBe("done");
    expect((await d.store.getScanById(c.scanId))!.costMicroUsd).toBe(240_000);
  });

  it("analyzer throws → failed ai_error, reservation released", async () => {
    const d = deps({ analyzer: { analyze: async () => { throw new Error("boom"); } } });
    const c = await created(d);
    expect(await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken })).toEqual({ status: "failed", reason: "ai_error" });
    expect(await d.store.spentMicroUsd("2026-12-03")).toEqual({ spent: 0, reserved: 0 });
  });

  it("missing frames → failed frames_missing", async () => {
    const d = deps({ storage: fakeStorage(false) });
    const c = await created(d);
    expect(await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken })).toEqual({ status: "failed", reason: "frames_missing" });
  });
});

describe("updateInventory", () => {
  it("Review Focus 5: qty 10000 is rejected and stored items stay unchanged", async () => {
    const d = deps();
    const c = await created(d);
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    const bad = [{ ...FIXTURE[0]!, qty: 10_000 }];
    await expect(updateInventory(d, { scanId: c.scanId, editToken: c.editToken, items: bad })).rejects.toMatchObject({ code: "invalid" });
    expect((await d.store.getScanById(c.scanId))!.items).toEqual(FIXTURE);
  });

  it("recomputes totals server-side and allows a manual list after failure", async () => {
    const d = deps({ analyzer: fakeAnalyzer({ ok: false, reason: "no_items", model: "m", costMicroUsd: 1 }) });
    const c = await created(d);
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    const r = await updateInventory(d, { scanId: c.scanId, editToken: c.editToken, items: FIXTURE.slice(0, 1) });
    expect(r.totals).toEqual(computeTotals(FIXTURE.slice(0, 1)));
    expect((await d.store.getScanById(c.scanId))!.status).toBe("done");
  });
});

describe("public + misc", () => {
  it("getPublicScan exposes no private keys", async () => {
    const d = deps();
    const c = await created(d);
    await analyzeScan(d, { scanId: c.scanId, editToken: c.editToken });
    await setNotifyEmail(d, { scanId: c.scanId, editToken: c.editToken, email: "a@b.de" });
    const p = await getPublicScan(d.store, c.shareSlug);
    expect(p).not.toBeNull();
    const keys = Object.keys(p!);
    for (const k of ["deviceId", "ipHash", "notifyEmail", "editTokenHash", "id"]) expect(keys).not.toContain(k);
    expect(p!.totals).toEqual(computeTotals(FIXTURE));
  });

  it("getPublicScan hides unfinished scans", async () => {
    const d = deps();
    const c = await created(d);
    expect(await getPublicScan(d.store, c.shareSlug)).toBeNull();
  });

  it("recordShare increments", async () => {
    const d = deps();
    const c = await created(d);
    await recordShare(d, { scanId: c.scanId });
    expect((await d.store.getScanById(c.scanId))!.shareCount).toBe(1);
  });

  it("ServiceError carries a code", () => {
    expect(new ServiceError("invalid").code).toBe("invalid");
  });
});
