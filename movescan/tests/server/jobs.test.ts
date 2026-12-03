import { describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { fakeAnalyzer } from "@/server/ai/analyzer";
import { cleanupFrames, processQueue, cronAuthorized, type JobDeps } from "@/server/scans/jobs";
import { FIXTURE, newScan } from "../fixtures";

const H = 3600_000;
const NOW = new Date("2026-12-03T12:00:00Z");

function setup(budgetEur = 50) {
  let clock = NOW;
  const store = new MemoryStore(() => clock);
  const mail = vi.fn(async () => {});
  const deleted: string[] = [];
  const deps: JobDeps = {
    store,
    analyzer: fakeAnalyzer({ ok: true, items: FIXTURE, model: "claude-opus-5-5", costMicroUsd: 150_000 }),
    storage: {
      createUploadUrls: async () => [],
      readFrames: async (_id, n) => Array.from({ length: n }, () => ({ mediaType: "image/jpeg" as const, base64: "x" })),
      deleteFrames: async (id) => { deleted.push(id); },
    },
    verifyCaptcha: async () => true,
    now: () => NOW,
    config: { scanModel: "claude-opus-5-5", dailyAiBudgetEur: budgetEur, usdPerEur: 1, scansPerDevice: 3, scansPerIp: 20 },
    mail,
    appUrl: "https://movescan.test",
  };
  const at = async (hoursAgo: number, patch: Parameters<MemoryStore["updateScan"]>[1] = {}) => {
    clock = new Date(NOW.getTime() - hoursAgo * H);
    const row = await store.insertScan(newScan({ deviceId: crypto.randomUUID() }));
    await store.updateScan(row.id, patch);
    clock = NOW;
    return row;
  };
  return { deps, store, mail, deleted, at };
}

describe("cleanupFrames", () => {
  it("deletes frames of scans older than 24 h only", async () => {
    const { deps, store, deleted, at } = setup();
    const old = await at(25, { status: "done" });
    const fresh = await at(23, { status: "done" });
    await cleanupFrames(deps);
    expect(deleted).toEqual([old.id]);
    expect((await store.getScanById(old.id))!.framesDeletedAt).toEqual(NOW);
    expect((await store.getScanById(fresh.id))!.framesDeletedAt).toBeNull();
  });

  it("expires old queued scans and sends one expired email", async () => {
    const { deps, store, mail, at } = setup();
    const q = await at(25, { status: "queued", notifyEmail: "a@b.de" });
    await cleanupFrames(deps);
    expect(await store.getScanById(q.id)).toMatchObject({ status: "failed", failReason: "frames_expired" });
    expect(mail).toHaveBeenCalledTimes(1);
    expect(mail).toHaveBeenCalledWith("a@b.de", "de", "expired", "https://movescan.test/de/scan");
  });
});

describe("processQueue", () => {
  it("analyses queued scans oldest first while budget lasts", async () => {
    const { deps, store, mail, at } = setup(0.6); // cap 600k µUSD: reserve 400k, settle 150k → 2 fit
    const a = await at(3, { status: "queued", notifyEmail: "a@b.de" });
    const b = await at(2, { status: "queued", notifyEmail: "b@b.de" });
    const c = await at(1, { status: "queued", notifyEmail: "c@b.de" });
    const r = await processQueue(deps);
    expect(r).toEqual({ done: 2, stillQueued: 1 });
    expect((await store.getScanById(a.id))!.status).toBe("done");
    expect((await store.getScanById(b.id))!.status).toBe("done");
    expect((await store.getScanById(c.id))!.status).toBe("queued");
    expect(mail).toHaveBeenCalledTimes(2);
    expect(mail).toHaveBeenCalledWith("a@b.de", "de", "ready", `https://movescan.test/s/${a.shareSlug}`);
  });
});

describe("cronAuthorized", () => {
  it("requires the bearer secret", () => {
    expect(cronAuthorized(new Request("http://x"), "s3cret")).toBe(false);
    expect(cronAuthorized(new Request("http://x", { headers: { authorization: "Bearer nope" } }), "s3cret")).toBe(false);
    expect(cronAuthorized(new Request("http://x", { headers: { authorization: "Bearer s3cret" } }), "s3cret")).toBe(true);
  });
});
