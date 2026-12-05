import { MAX_PHOTOS } from "~/lib/frames";
import type { State } from "~/lib/scanMachine";

export type ProgressPhase = "preparing" | "uploading" | "analyzing";
export type ProgressView = { phase: ProgressPhase; done: number; total: number };

/**
 * What the analysing screen can honestly show: the phase, and while uploading the real count of frames up.
 * Analysis is one request without progress, so it has no count (the screen shows elapsed time instead).
 * `capture` can show briefly while the scan starts; it reads as preparing.
 */
export function progressView(state: Extract<State, { k: "capture" | "preparing" | "uploading" | "analyzing" }>): ProgressView {
  switch (state.k) {
    case "capture":
    case "preparing": return { phase: "preparing", done: 0, total: 0 };
    case "uploading": return { phase: "uploading", done: state.done, total: state.total };
    case "analyzing": return { phase: "analyzing", done: 0, total: 0 };
  }
}

/** How many filmstrip tiles show their frame: the uploaded ones while uploading, all once analysis runs. */
export function filledTiles(view: ProgressView, frameCount: number): number {
  if (view.phase === "analyzing") return frameCount;
  if (view.phase === "uploading") return Math.min(frameCount, view.done);
  return 0;
}

/** A frame of this scan and its 1-based number among all the scan's frames ("Bild 3 von 24"). */
export type Frame = { uri: string; n: number };

/** Every frame of the scan (at most 30), kept for the filmstrip while the scan runs. */
export function previewFrames(uris: readonly string[]): Frame[] {
  return uris.slice(0, MAX_PHOTOS).map((uri, i) => ({ uri, n: i + 1 }));
}

export const MAX_KEYFRAMES = 6;

/**
 * Indices of up to 6 frames spread evenly over `count`, each from the middle of its stretch (the first frame of a
 * clip is often still moving). These are the frames the result keeps for its pager.
 */
export function pickKeyframes(count: number, max = MAX_KEYFRAMES): number[] {
  if (count <= max) return Array.from({ length: count }, (_, i) => i);
  return Array.from({ length: max }, (_, i) => Math.floor(((i + 0.5) * count) / max));
}
