import { describe, expect, it, vi } from "vitest";
import { ApiError, type Api } from "~/lib/api";
import { reduce, resume, retryContextFor, runScan, type Event, type RetryContext, type RunDeps, type Session, type State } from "~/lib/scanMachine";
import { createSessionStore, SESSION_KEY } from "~/lib/session";

const scan: Session = { scanId: "s1", editToken: "tok", shareSlug: "slug" };
const created = { ...scan, uploadUrls: ["u1", "u2"] };
const done = { status: "done" as const, items: [], totals: { itemCount: 0, volumeM3: 0 } as never };

function setup(over: Partial<Record<keyof Api, unknown>> = {}) {
  const events: Event[] = [];
  const api = {
    create: vi.fn(async () => created),
    upload: vi.fn(async (_u: string[], f: string[], p: (n: number) => void) => f.forEach((_, i) => p(i + 1))),
    analyze: vi.fn(async () => done),
    get: vi.fn(async () => ({ ...done, shareSlug: "slug" })),
    ...over,
  } as unknown as Api;
  const deps: RunDeps = {
    api, locale: "de",
    frames: vi.fn(async () => ["f1", "f2"]),
    token: async () => "cap",
    save: vi.fn(async () => {}),
    emit: (e) => events.push(e),
    sleep: vi.fn(async () => {}),
  };
  return { api: api as unknown as Record<string, ReturnType<typeof vi.fn>>, deps, events };
}
const kinds = (ev: Event[]) => ev.map((e) => e.t);

describe("runScan", () => {
  it("happy path: preparing, uploading 0..n, analyzing, done", async () => {
    const { deps, events } = setup();
    await runScan(deps);
    expect(events).toEqual([
      { t: "preparing" },
      { t: "uploading", done: 0, total: 2 },
      { t: "uploading", done: 1, total: 2 },
      { t: "uploading", done: 2, total: 2 },
      { t: "analyzing", scan },
      { t: "done", scan, result: done },
    ]);
    expect(deps.save).toHaveBeenCalledWith(scan);
  });

  it("sends the room of each frame with the new scan when the user tagged rooms", async () => {
    const { deps, api } = setup();
    await runScan({ ...deps, rooms: (n) => Array.from({ length: n }, (_, i) => (i === 0 ? "Flur" : null)) });
    expect(api.create).toHaveBeenCalledWith({ turnstileToken: "cap", locale: "de", frameCount: 2, frameRooms: ["Flur", null] });
  });

  it("leaves frameRooms out when nothing was tagged or the count does not match the frames", async () => {
    const untagged = setup();
    await runScan({ ...untagged.deps, rooms: (n) => Array.from({ length: n }, () => null) });
    expect(untagged.api.create).toHaveBeenCalledWith({ turnstileToken: "cap", locale: "de", frameCount: 2 });
    const off = setup();
    await runScan({ ...off.deps, rooms: () => ["Flur"] });
    expect(off.api.create).toHaveBeenCalledWith({ turnstileToken: "cap", locale: "de", frameCount: 2 });
  });

  it("polls get every 3 s while analyzing, then done", async () => {
    const get = vi.fn()
      .mockResolvedValueOnce({ status: "analyzing", shareSlug: "slug" })
      .mockResolvedValueOnce({ ...done, shareSlug: "slug" });
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "analyzing" })), get });
    await runScan(deps);
    expect(get).toHaveBeenCalledTimes(2);
    expect(deps.sleep).toHaveBeenCalledWith(3000);
    expect(events.at(-1)).toMatchObject({ t: "done", scan, result: done });
  });

  it("queued outcome ends in queued", async () => {
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "queued" })) });
    await runScan(deps);
    expect(events.at(-1)).toEqual({ t: "queued", scan });
  });

  it("failed analysis uses reason as code", async () => {
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "failed", reason: "no_items" })) });
    await runScan(deps);
    expect(events.at(-1)).toEqual({ t: "failed", code: "no_items", scan });
  });

  it("captcha rejection fails with captcha and no scan", async () => {
    const { deps, events } = setup({ create: vi.fn(async () => { throw new ApiError("captcha", 403); }) });
    expect(await runScan(deps)).toBeUndefined();
    expect(events.at(-1)).toEqual({ t: "failed", code: "captcha" });
  });

  it("maps frame failures", async () => {
    const a = setup();
    a.deps.frames = async () => { throw new Error("boom"); };
    await runScan(a.deps);
    expect(a.events.at(-1)).toEqual({ t: "failed", code: "frames" });
    const b = setup();
    b.deps.frames = async () => { throw new RangeError("31"); };
    await runScan(b.deps);
    expect(b.events.at(-1)).toEqual({ t: "failed", code: "too_many_photos" });
    expect(b.api.create).not.toHaveBeenCalled();
  });

  it("unknown errors map to unknown", async () => {
    const { deps, events } = setup({ create: vi.fn(async () => { throw new Error("x"); }) });
    await runScan(deps);
    expect(events.at(-1)).toEqual({ t: "failed", code: "unknown" });
  });

  it("upload network error fails with network keeping scan; retry re-uploads without a second create", async () => {
    const upload = vi.fn()
      .mockRejectedValueOnce(new ApiError("network", 0))
      .mockImplementation(async (_u: string[], f: string[], p: (n: number) => void) => f.forEach((_, i) => p(i + 1)));
    const { deps, events, api } = setup({ upload });
    const ctx = await runScan(deps);
    expect(events.at(-1)).toEqual({ t: "failed", code: "network", scan });
    await runScan(deps, ctx);
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(deps.frames).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenLastCalledWith(["u1", "u2"], ["f1", "f2"], expect.any(Function));
    expect(events.at(-1)).toMatchObject({ t: "done", scan, result: done });
  });

  it("retry after an analyze failure skips upload and analyzes again", async () => {
    const analyze = vi.fn()
      .mockRejectedValueOnce(new ApiError("server", 500))
      .mockResolvedValueOnce(done);
    const { deps, events, api } = setup({ analyze });
    const ctx = await runScan(deps);
    expect(events.at(-1)).toEqual({ t: "failed", code: "server", scan });
    await runScan(deps, ctx);
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.upload).toHaveBeenCalledTimes(1);
    expect(analyze).toHaveBeenCalledTimes(2);
    expect(events.at(-1)?.t).toBe("done");
  });

  it("a network error on analyze falls back to polling", async () => {
    const { deps, events } = setup({ analyze: vi.fn(async () => { throw new ApiError("network", 0); }) });
    await runScan(deps);
    expect(events.at(-1)).toMatchObject({ t: "done", scan, result: done });
  });

  it("gives up with timeout after 10 minutes of polling", async () => {
    const get = vi.fn(async () => ({ status: "analyzing", shareSlug: "slug" }));
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "analyzing" })), get });
    await runScan(deps);
    expect(get).toHaveBeenCalledTimes(200);
    expect(events.at(-1)).toEqual({ t: "failed", code: "timeout", scan });
  });
});

describe("robustness", () => {
  it("retry after a partial upload re-uploads all frames to the same urls", async () => {
    const seen: string[][] = [];
    let call = 0;
    const upload = vi.fn(async (u: string[], f: string[], p: (n: number) => void) => {
      seen.push(u);
      p(1);
      if (call++ === 0) throw new ApiError("upload", 500);
      p(f.length);
    });
    const { deps, events, api } = setup({ upload });
    const ctx = await runScan(deps);
    await runScan(deps, ctx);
    expect(upload).toHaveBeenCalledTimes(2);
    expect(seen).toEqual([["u1", "u2"], ["u1", "u2"]]);
    expect(upload).toHaveBeenLastCalledWith(["u1", "u2"], ["f1", "f2"], expect.any(Function));
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(events.at(-1)?.t).toBe("done");
  });

  it.each([400, 403, 404])("a %i on upload (signed URLs expired) fails without a retry context, so a retry starts over", async (status) => {
    const upload = vi.fn(async () => { throw new ApiError("upload", status); });
    const { deps, events } = setup({ upload });
    expect(await runScan(deps)).toBeUndefined();
    expect(events.at(-1)).toEqual({ t: "failed", code: "upload_expired" });
  });

  it("an upload retry that hits expired URLs gives up its old context", async () => {
    const upload = vi.fn()
      .mockRejectedValueOnce(new ApiError("network", 0))
      .mockRejectedValueOnce(new ApiError("upload", 403));
    const { deps, events, api } = setup({ upload });
    const ctx = await runScan(deps);
    expect(ctx).toBeDefined();
    expect(await runScan(deps, ctx)).toBeUndefined();
    expect(events.at(-1)).toEqual({ t: "failed", code: "upload_expired" });
    expect(api.create).toHaveBeenCalledTimes(1);
  });

  it.each([408, 429, 500, 503])("a %i on upload keeps the scan for a retry to the same URLs", async (status) => {
    const upload = vi.fn(async () => { throw new ApiError("upload", status); });
    const { deps, events } = setup({ upload });
    const ctx = await runScan(deps);
    expect(ctx).toMatchObject({ session: scan, uploadUrls: ["u1", "u2"], uploaded: false });
    expect(events.at(-1)).toEqual({ t: "failed", code: "upload", scan });
  });

  it("a failing save does not lose the scan or cause a second create", async () => {
    const upload = vi.fn()
      .mockRejectedValueOnce(new ApiError("network", 0))
      .mockResolvedValue(undefined);
    const { deps, events, api } = setup({ upload });
    deps.save = vi.fn(async () => { throw new Error("keychain"); });
    const ctx = await runScan(deps);
    expect(ctx?.session).toEqual(scan);
    expect(events.at(-1)).toEqual({ t: "failed", code: "network", scan });
    await runScan(deps, ctx);
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(events.at(-1)?.t).toBe("done");
  });

  it("tolerates a 5xx while polling", async () => {
    const get = vi.fn()
      .mockRejectedValueOnce(new ApiError("server", 500))
      .mockResolvedValueOnce({ ...done, shareSlug: "slug" });
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "analyzing" })), get });
    await runScan(deps);
    expect(get).toHaveBeenCalledTimes(2);
    expect(events.at(-1)?.t).toBe("done");
  });

  it("times out when polling only ever hits network errors", async () => {
    const get = vi.fn(async () => { throw new ApiError("network", 0); });
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "analyzing" })), get });
    await runScan(deps);
    expect(get).toHaveBeenCalledTimes(200);
    expect(events.at(-1)).toEqual({ t: "failed", code: "timeout", scan });
  });

  it.each(["unauthorized", "not_found"])("fails the scan on %s while polling", async (code) => {
    const get = vi.fn(async () => { throw new ApiError(code, 401); });
    const { deps, events } = setup({ analyze: vi.fn(async () => ({ status: "analyzing" })), get });
    await runScan(deps);
    expect(get).toHaveBeenCalledTimes(1);
    expect(events.at(-1)).toEqual({ t: "failed", code, scan });
  });
});

describe("retryContextFor", () => {
  const ctx: RetryContext = { session: scan, uploadUrls: ["u1"], fileUris: ["f1"], uploaded: false };

  it("prefers the context of the run that failed", () => {
    expect(retryContextFor(ctx, { k: "failed", code: "network", scan })).toBe(ctx);
  });

  it("re-analyses a failed scan restored after a relaunch (no context in memory)", () => {
    expect(retryContextFor(undefined, { k: "failed", code: "ai_error", scan })).toEqual({
      session: scan, uploadUrls: [], fileUris: [], uploaded: true,
    });
  });

  it("has nothing to continue when no scan was created", () => {
    expect(retryContextFor(undefined, { k: "failed", code: "captcha" })).toBeUndefined();
    expect(retryContextFor(undefined, { k: "consent" })).toBeUndefined();
  });

  it("a restored scan's context goes straight to analysing: no frames, token, create, upload or save", async () => {
    const analyze = vi.fn(async () => done);
    const { deps, events, api } = setup({ analyze });
    deps.token = vi.fn(async () => "cap");
    await runScan(deps, retryContextFor(undefined, { k: "failed", code: "ai_error", scan }));
    expect(kinds(events)).toEqual(["analyzing", "done"]);
    expect(analyze).toHaveBeenCalledWith("s1", "tok");
    expect(deps.frames).not.toHaveBeenCalled();
    expect(deps.token).not.toHaveBeenCalled();
    expect(api.create).not.toHaveBeenCalled();
    expect(api.upload).not.toHaveBeenCalled();
    expect(deps.save).not.toHaveBeenCalled();
  });
});

describe("resume", () => {
  it("a done scan goes straight to done", async () => {
    const { deps, events } = setup();
    const { frames: _f, token: _t, ...rd } = deps;
    await resume(rd, scan);
    expect(events).toMatchObject([{ t: "done", scan, result: done }]);
    expect(deps.sleep).not.toHaveBeenCalled();
  });

  it("polls every 3 s while analyzing, ending in queued", async () => {
    const get = vi.fn()
      .mockResolvedValueOnce({ status: "analyzing", shareSlug: "slug" })
      .mockResolvedValueOnce({ status: "queued", shareSlug: "slug" });
    const { deps, events } = setup({ get });
    await resume(deps, scan);
    expect(kinds(events)).toEqual(["analyzing", "queued"]);
    expect(deps.sleep).toHaveBeenCalledWith(3000);
  });

  it("calls analyze once for a created scan", async () => {
    const get = vi.fn(async () => ({ status: "created", shareSlug: "slug" }));
    const { deps, events, api } = setup({ get });
    await resume(deps, scan);
    expect(api.analyze).toHaveBeenCalledTimes(1);
    expect(api.analyze).toHaveBeenCalledWith("s1", "tok");
    expect(kinds(events)).toEqual(["analyzing", "done"]);
  });

  it("reports lookup errors as failed", async () => {
    const { deps, events } = setup({ get: vi.fn(async () => { throw new ApiError("not_found", 404); }) });
    await resume(deps, scan);
    expect(events).toEqual([{ t: "failed", code: "not_found", scan }]);
  });
});

describe("reduce", () => {
  it("follows events", () => {
    let s: State = { k: "consent" };
    s = reduce(s, { t: "accept" });
    expect(s).toEqual({ k: "capture" });
    s = reduce(s, { t: "uploading", done: 1, total: 2 });
    expect(s).toEqual({ k: "uploading", done: 1, total: 2 });
    s = reduce(s, { t: "failed", code: "network", scan });
    expect(s).toEqual({ k: "failed", code: "network", scan });
    expect(reduce(s, { t: "reset" })).toEqual({ k: "consent" });
    expect(reduce({ k: "capture" }, { t: "accept" })).toEqual({ k: "capture" });
  });
});

describe("session store", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { m, get: async (k: string) => m.get(k) ?? null, set: async (k: string, v: string) => void m.set(k, v) };
  };
  it("round-trips and clears", async () => {
    const s = mem();
    const store = createSessionStore(s);
    expect(await store.load()).toBeNull();
    await store.save(scan);
    expect(s.m.has(SESSION_KEY)).toBe(true);
    expect(await store.load()).toEqual(scan);
    await store.clearSession();
    expect(await store.load()).toBeNull();
  });
  it("ignores corrupt values", async () => {
    const s = mem();
    s.m.set(SESSION_KEY, "{nope");
    expect(await createSessionStore(s).load()).toBeNull();
    s.m.set(SESSION_KEY, JSON.stringify({ scanId: 1 }));
    expect(await createSessionStore(s).load()).toBeNull();
  });
});
