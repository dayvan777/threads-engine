import { frameTimestamps } from "@/domain/frames";

// Mirrors movescan/src/client/extractFrames.ts so web and app produce the same frames.
export const MAX_SIDE = 1024;
export const JPEG_QUALITY = 0.7;
export const MAX_PHOTOS = 30;

/** Video timestamps in whole milliseconds (every 2 s, at most 24). */
export function planVideoFrames(durationSec: number): number[] {
  return frameTimestamps(durationSec).map((s) => Math.round(s * 1000));
}

export function scaledSize(w: number, h: number, maxSide = MAX_SIDE) {
  const k = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
