import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/store/memory";
import { DEMO_FIRM_USER_ID, ensureDemoFirms, firmBookings, firmInbox, firmRequestDetail, linkScansThisMonth, tariffExample } from "@/server/market";
import { DEMO_FRAME_URLS, demoFrameUrls, ensureDemoRequests } from "@/server/market/demoSeed";

const NOW = new Date("2026-12-07T09:37:00Z");

async function seeded() {
  const store = new MemoryStore(() => NOW);
  await ensureDemoFirms(store);
  await Promise.all([ensureDemoRequests(store, NOW), ensureDemoRequests(store, NOW)]);
  const firm = (await store.getFirmByOwner(DEMO_FIRM_USER_ID))!;
  const deps = { store, now: () => NOW, frameUrls: (id: string) => demoFrameUrls(store, id) };
  return { store, firm, deps };
}

describe("demo seed for the firm dashboard", () => {
  it("gives Umzüge Nord the mock-up's mix of requests, once", async () => {
    const { store, firm, deps } = await seeded();
    await ensureDemoRequests(store, NOW);
    const { requests, newCount } = await firmInbox(deps, firm, {});
    expect(requests).toHaveLength(9);
    expect(newCount).toBe(3);
    expect(requests.filter((r) => r.offerStatus === "sent")).toHaveLength(2);
    expect(requests.filter((r) => r.offerStatus === "accepted")).toHaveLength(3);
    expect(requests.filter((r) => r.origin === "link")).toHaveLength(3);
    expect(requests.filter((r) => r.requestStatus === "booked" && r.offerStatus === "declined")).toHaveLength(1);
    expect(requests[0]!.createdAt).toBe(new Date(+NOW - 25 * 60_000).toISOString());
    expect(await linkScansThisMonth(deps, firm)).toBe(9);
    expect(await firmBookings(deps, firm)).toHaveLength(3);
    expect(await tariffExample(deps, firm)).not.toBeNull();
  });

  it("serves example frames for the newest request and marks old ones as deleted", async () => {
    const { firm, deps } = await seeded();
    const { requests } = await firmInbox(deps, firm, {});
    const first = await firmRequestDetail(deps, firm, requests[0]!.id);
    if (first.redacted) throw new Error("expected full detail");
    expect(first.frames).toEqual(DEMO_FRAME_URLS);
    expect(first.items.some((i) => i.uncertain)).toBe(true);
    const old = await firmRequestDetail(deps, firm, requests[3]!.id);
    if (old.redacted) throw new Error("expected full detail");
    expect(old.framesDeleted).toBe(true);
    expect(old.frames).toEqual([]);
  });
});
