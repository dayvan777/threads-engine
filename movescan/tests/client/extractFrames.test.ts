import { afterEach, describe, expect, it, vi } from "vitest";
import { extractVideoFrames, VideoDecodeError, type VideoLike } from "@/client/extractFrames";

type Handler = () => void;

function fakeVideo(opts: { duration?: number; loads?: boolean; seekFails?: boolean }) {
  const handlers = new Map<string, Set<Handler>>();
  const fire = (ev: string) => handlers.get(ev)?.forEach((h) => h());
  const seeks: number[] = [];
  let t = 0;
  const v: VideoLike = {
    get duration() { return opts.duration ?? NaN; },
    get currentTime() { return t; },
    set currentTime(x: number) {
      t = x;
      seeks.push(x);
      setTimeout(() => fire(opts.seekFails ? "error" : "seeked"), 0);
    },
    videoWidth: 1920,
    videoHeight: 1080,
    addEventListener: (ev: string, h: Handler) => { if (!handlers.has(ev)) handlers.set(ev, new Set()); handlers.get(ev)!.add(h); },
    removeEventListener: (ev: string, h: Handler) => { handlers.get(ev)?.delete(h); },
    load: () => { if (opts.loads !== false) setTimeout(() => fire("loadedmetadata"), 0); },
  };
  return { v, seeks };
}

const file = new Blob(["x"]) as File;
const capture = async () => new Blob(["jpg"], { type: "image/jpeg" });

afterEach(() => vi.useRealTimers());

describe("extractVideoFrames", () => {
  it("Review Focus 1: metadata never loads → VideoDecodeError after the timeout", async () => {
    vi.useFakeTimers();
    const { v } = fakeVideo({ loads: false });
    const p = extractVideoFrames(file, { createVideo: () => v, capture, release: () => {}, timeoutMs: 8000 });
    const assertion = expect(p).rejects.toBeInstanceOf(VideoDecodeError);
    await vi.advanceTimersByTimeAsync(8001);
    await assertion;
  });

  it("duration 0 → VideoDecodeError", async () => {
    const { v } = fakeVideo({ duration: 0 });
    await expect(extractVideoFrames(file, { createVideo: () => v, capture, release: () => {} })).rejects.toBeInstanceOf(VideoDecodeError);
  });

  it("failed seek → VideoDecodeError", async () => {
    const { v } = fakeVideo({ duration: 10, seekFails: true });
    await expect(extractVideoFrames(file, { createVideo: () => v, capture, release: () => {} })).rejects.toBeInstanceOf(VideoDecodeError);
  });

  it("duration 10 → seeks 1,3,5,7,9 and returns 5 blobs", async () => {
    const { v, seeks } = fakeVideo({ duration: 10 });
    const release = vi.fn();
    const blobs = await extractVideoFrames(file, { createVideo: () => v, capture, release });
    expect(seeks).toEqual([1, 3, 5, 7, 9]);
    expect(blobs).toHaveLength(5);
    expect(release).toHaveBeenCalledOnce();
  });
});
