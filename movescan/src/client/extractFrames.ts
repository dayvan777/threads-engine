import { frameTimestamps } from "@/domain/frames";

export class VideoDecodeError extends Error {
  constructor(message = "video could not be decoded") {
    super(message);
    this.name = "VideoDecodeError";
  }
}

export const MAX_SIDE = 1024;
export const JPEG_QUALITY = 0.7;
export const MAX_PHOTOS = 30;

/** The part of HTMLVideoElement we use (lets tests run without a browser). */
export type VideoLike = {
  readonly duration: number;
  currentTime: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  addEventListener(ev: string, h: () => void): void;
  removeEventListener(ev: string, h: () => void): void;
  load(): void;
};

type Deps = {
  createVideo: (file: File) => VideoLike;
  capture: (video: VideoLike) => Promise<Blob>;
  release: (video: VideoLike) => void;
  timeoutMs?: number;
};

function waitFor(v: VideoLike, ok: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = (fn: () => void) => () => {
      clearTimeout(timer);
      v.removeEventListener(ok, onOk);
      v.removeEventListener("error", onErr);
      fn();
    };
    const onOk = done(resolve);
    const onErr = done(() => reject(new VideoDecodeError()));
    const timer = setTimeout(onErr, timeoutMs);
    v.addEventListener(ok, onOk);
    v.addEventListener("error", onErr);
  });
}

function scaled(w: number, h: number, maxSide = MAX_SIDE) {
  const k = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new VideoDecodeError("encode failed"))), "image/jpeg", JPEG_QUALITY),
  );
}

const browserDeps: Deps = {
  createVideo(file) {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = URL.createObjectURL(file);
    return v;
  },
  async capture(video) {
    const el = video as HTMLVideoElement;
    const { w, h } = scaled(el.videoWidth, el.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(el, 0, 0, w, h);
    return canvasToJpeg(canvas);
  },
  release(video) {
    const el = video as HTMLVideoElement;
    URL.revokeObjectURL(el.src);
    el.removeAttribute("src");
    el.load();
  },
};

/** ≤24 evenly spaced JPEG frames. Rejects with VideoDecodeError instead of hanging. */
export async function extractVideoFrames(file: File, deps: Deps = browserDeps): Promise<Blob[]> {
  const timeout = deps.timeoutMs ?? 8000;
  const video = deps.createVideo(file);
  try {
    const loaded = waitFor(video, "loadedmetadata", timeout);
    video.load();
    await loaded;
    const times = frameTimestamps(video.duration);
    if (times.length === 0 || video.videoWidth === 0) {
      throw new VideoDecodeError("no duration or no picture");
    }
    const out: Blob[] = [];
    for (const t of times) {
      const seeked = waitFor(video, "seeked", timeout);
      video.currentTime = t;
      await seeked;
      out.push(await deps.capture(video));
    }
    return out;
  } finally {
    deps.release(video);
  }
}

/** Photos → JPEG, longest side ≤1024 px, EXIF orientation applied. */
export async function resizeImages(files: File[], maxSide = MAX_SIDE): Promise<Blob[]> {
  if (files.length > MAX_PHOTOS) throw new RangeError("too many photos");
  return Promise.all(
    files.map(async (f) => {
      const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
      const { w, h } = scaled(bmp.width, bmp.height, maxSide);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
      bmp.close();
      return canvasToJpeg(canvas);
    }),
  );
}
