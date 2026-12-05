import { describe, expect, it, vi } from "vitest";
import type { Api } from "~/lib/api";
import { Cancelled, guardApiCalls, guardResumeDeps, guardRunDeps } from "~/lib/scanGuard";
import { runScan, type Event, type RunDeps, type Session } from "~/lib/scanMachine";

const scan: Session = { scanId: "s1", editToken: "tok", shareSlug: "slug" };
const created = { ...scan, uploadUrls: ["u1", "u2"] };
const done = { status: "done" as const, items: [], totals: { itemCount: 0, volumeM3: 0 } as never };

function setup() {
  let current = true;
  const events: Event[] = [];
  const api = {
    create: vi.fn(async () => created),
    upload: vi.fn(async (_u: string[], _f: string[], _p: (n: number) => void) => {}),
    analyze: vi.fn(async () => done),
    get: vi.fn(async () => ({ ...done, shareSlug: "slug" })),
  };
  const deps: RunDeps = {
    api: api as unknown as Api,
    locale: "de",
    frames: vi.fn(async () => ["f1", "f2"]),
    token: vi.fn(async () => "cap"),
    save: vi.fn(async () => {}),
    emit: (e) => events.push(e),
    sleep: vi.fn(async () => {}),
  };
  const discard = vi.fn(async (_uris: readonly string[]) => {});
  const guarded = guardRunDeps(deps, () => current, discard);
  return { api, deps, guarded, discard, events, cancel: () => { current = false; } };
}

describe("guardRunDeps while current", () => {
  it("passes every call through", async () => {
    const { api, deps, guarded, events } = setup();
    await runScan(guarded);
    expect(api.create).toHaveBeenCalledOnce();
    expect(api.upload).toHaveBeenCalledOnce();
    expect(api.analyze).toHaveBeenCalledOnce();
    expect(deps.save).toHaveBeenCalledWith(scan);
    expect(events.at(-1)).toEqual({ t: "done", scan, result: done });
  });
});

describe("guardRunDeps after cancel", () => {
  it("does not save, emit, call the api or ask for a token", async () => {
    const { api, deps, guarded, events, cancel } = setup();
    cancel();
    await expect(guarded.save(scan)).resolves.toBeUndefined();
    guarded.emit({ t: "preparing" });
    await expect(guarded.api.create({ turnstileToken: "", locale: "de", frameCount: 1 })).rejects.toBeInstanceOf(Cancelled);
    await expect(guarded.api.analyze("s1", "tok")).rejects.toBeInstanceOf(Cancelled);
    await expect(guarded.token()).rejects.toBeInstanceOf(Cancelled);
    await expect(guarded.sleep(10)).rejects.toBeInstanceOf(Cancelled);
    expect(deps.save).not.toHaveBeenCalled();
    expect(api.create).not.toHaveBeenCalled();
    expect(api.analyze).not.toHaveBeenCalled();
    expect(deps.token).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it("rejects an api result that arrives after the cancel", async () => {
    const { api, guarded, cancel } = setup();
    api.get.mockImplementationOnce(async () => {
      cancel();
      return { ...done, shareSlug: "slug" };
    });
    await expect(guarded.api.get("s1", "tok")).rejects.toBeInstanceOf(Cancelled);
  });

  it("discards frames prepared by a cancelled run", async () => {
    const { deps, guarded, discard, cancel } = setup();
    vi.mocked(deps.frames).mockImplementationOnce(async () => {
      cancel();
      return ["f1", "f2"];
    });
    await expect(guarded.frames()).rejects.toBeInstanceOf(Cancelled);
    expect(discard).toHaveBeenCalledWith(["f1", "f2"]);
  });

  it("a run cancelled while preparing never creates, saves or analyses a scan", async () => {
    const { api, deps, guarded, cancel } = setup();
    vi.mocked(deps.frames).mockImplementationOnce(async () => {
      cancel();
      return ["f1"];
    });
    await runScan(guarded);
    expect(deps.token).not.toHaveBeenCalled();
    expect(api.create).not.toHaveBeenCalled();
    expect(deps.save).not.toHaveBeenCalled();
  });

  it("a run cancelled after create neither persists the session nor starts analysis", async () => {
    const { api, deps, guarded, cancel } = setup();
    api.create.mockImplementationOnce(async () => {
      cancel();
      return created;
    });
    await runScan(guarded);
    expect(deps.save).not.toHaveBeenCalled();
    expect(api.upload).not.toHaveBeenCalled();
    expect(api.analyze).not.toHaveBeenCalled();
  });

  it("a run cancelled during upload never analyses", async () => {
    const { api, guarded, cancel } = setup();
    api.upload.mockImplementationOnce(async () => cancel());
    await runScan(guarded);
    expect(api.analyze).not.toHaveBeenCalled();
  });
});

describe("guardRunDeps upload", () => {
  it("a cancel mid-upload stops the upload at the next frame and reports no more progress", async () => {
    const { api, guarded, cancel } = setup();
    const progress = vi.fn();
    let thrown: unknown;
    api.upload.mockImplementationOnce(async (_u: string[], _f: string[], p: (n: number) => void) => {
      p(1);
      cancel();
      try {
        p(2);
      } catch (e) {
        thrown = e;
        throw e;
      }
    });
    await expect(guarded.api.upload(["u1", "u2"], ["f1", "f2"], progress)).rejects.toBeInstanceOf(Cancelled);
    expect(thrown).toBeInstanceOf(Cancelled);
    expect(progress).toHaveBeenCalledTimes(1);
  });
});

describe("guardResumeDeps", () => {
  it("stops polling a resumed scan once cancelled", async () => {
    const { deps } = setup();
    let current = true;
    const guarded = guardResumeDeps(deps, () => current);
    await expect(guarded.api.get("s1", "tok")).resolves.toMatchObject({ status: "done" });
    current = false;
    await expect(guarded.sleep(3000)).rejects.toBeInstanceOf(Cancelled);
    await expect(guarded.api.get("s1", "tok")).rejects.toBeInstanceOf(Cancelled);
  });
});

describe("guardApiCalls", () => {
  it("passes calls through while current and refuses them afterwards", async () => {
    let current = true;
    const saveItems = vi.fn(async () => ({ items: [], totals: {} as never }));
    const api = guardApiCalls({ saveItems } as unknown as Api, () => current);
    await api.saveItems("s1", "tok", []);
    expect(saveItems).toHaveBeenCalledTimes(1);
    current = false;
    await expect(api.saveItems("s1", "tok", [])).rejects.toBeInstanceOf(Cancelled);
    expect(saveItems).toHaveBeenCalledTimes(1);
  });

  it("drops a result that arrives after the scan was abandoned", async () => {
    let current = true;
    const share = vi.fn(async () => {
      current = false;
    });
    await expect(guardApiCalls({ share } as unknown as Api, () => current).share("s1")).rejects.toBeInstanceOf(Cancelled);
  });
});
