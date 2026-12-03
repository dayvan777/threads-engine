import { describe, expect, it, vi } from "vitest";
import { checkLegalEnv, LEGAL_KEYS } from "../../scripts/legal-env";
import { createTracker } from "@/lib/analytics";

describe("checkLegalEnv", () => {
  it("lists all five when empty", () => expect(checkLegalEnv({})).toEqual([...LEGAL_KEYS]));
  it("empty strings count as missing", () => expect(checkLegalEnv({ LEGAL_NAME: " " })).toContain("LEGAL_NAME"));
  it("all set → []", () =>
    expect(checkLegalEnv(Object.fromEntries(LEGAL_KEYS.map((k) => [k, "x"])))).toEqual([]));
});

describe("track", () => {
  it("does nothing before consent, sends after", async () => {
    const capture = vi.fn();
    const load = vi.fn(async () => ({ capture }));
    const t = createTracker(load);
    t.track("scan_started");
    expect(load).not.toHaveBeenCalled();
    await t.grant();
    t.track("scan_completed", { volume: 11.6 });
    expect(capture).toHaveBeenCalledWith("scan_completed", { volume: 11.6 });
    expect(capture).toHaveBeenCalledTimes(1);
  });
});
