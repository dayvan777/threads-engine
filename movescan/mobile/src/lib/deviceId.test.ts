import { describe, expect, it } from "vitest";
import { DEVICE_ID_KEY, getDeviceId, hexId, type KeyValueStore } from "./deviceId";

function memStore(initial: Record<string, string> = {}): KeyValueStore & { m: Map<string, string> } {
  const m = new Map(Object.entries(initial));
  return { m, get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v) };
}

describe("getDeviceId", () => {
  it("creates a 32-char hex id and stores it", async () => {
    const s = memStore();
    const id = await getDeviceId(s);
    expect(id).toMatch(/^[a-f0-9]{32}$/);
    expect(s.m.get(DEVICE_ID_KEY)).toBe(id);
  });
  it("returns the stored id on the second call", async () => {
    const s = memStore();
    expect(await getDeviceId(s)).toBe(await getDeviceId(s));
  });
  it("replaces an invalid stored value", async () => {
    const s = memStore({ [DEVICE_ID_KEY]: "short!" });
    const id = await getDeviceId(s, () => "a".repeat(32));
    expect(id).toBe("a".repeat(32));
    expect(s.m.get(DEVICE_ID_KEY)).toBe(id);
  });
  it("keeps a valid stored value", async () => {
    const s = memStore({ [DEVICE_ID_KEY]: "abc_DEF-1234567890" });
    expect(await getDeviceId(s, () => "x")).toBe("abc_DEF-1234567890");
  });
  it("hexId pads bytes", () => {
    expect(hexId(new Uint8Array([0, 15, 255]))).toBe("000fff");
  });
});
