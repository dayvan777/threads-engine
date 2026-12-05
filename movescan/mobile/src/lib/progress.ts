import type { State } from "~/lib/scanMachine";

export type ProgressPhase = "preparing" | "uploading" | "analyzing";

/** Seconds per analysing step, and the asymptote of the eased analysing value (never claims done). */
const STEP_SEC = 8;
const ANALYSE_CAP = 0.92;
const ANALYSE_TAU_SEC = 18;

/**
 * The progress screen's numbers, as on the web: preparing shows a small start value, uploading follows
 * the uploaded frames, analysing has no real signal and eases toward 92 % while the steps tick every 8 s.
 * `step` is -1 before analysis. `capture` can show briefly while the scan starts; it reads as preparing.
 */
export function progressView(
  state: Extract<State, { k: "capture" | "preparing" | "uploading" | "analyzing" }>,
  elapsedSec: number,
  stepCount: number,
): { phase: ProgressPhase; value: number; step: number } {
  switch (state.k) {
    case "capture":
    case "preparing":
      return { phase: "preparing", value: 0.04, step: -1 };
    case "uploading":
      return { phase: "uploading", value: state.total ? state.done / state.total : 0, step: -1 };
    case "analyzing":
      return {
        phase: "analyzing",
        value: ANALYSE_CAP * (1 - Math.exp(-elapsedSec / ANALYSE_TAU_SEC)),
        step: Math.min(stepCount - 1, Math.floor(elapsedSec / STEP_SEC)),
      };
  }
}

export const MAX_PREVIEWS = 12;

/** Up to 12 frames spread evenly over the clip, kept for the progress screen while the scan is analysed. */
export function previewFrames(uris: readonly string[]): string[] {
  if (uris.length <= MAX_PREVIEWS) return [...uris];
  const step = uris.length / MAX_PREVIEWS;
  return Array.from({ length: MAX_PREVIEWS }, (_, i) => uris[Math.floor(i * step)]!);
}
