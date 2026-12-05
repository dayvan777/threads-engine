export type CaptureMode = "video" | "photos";
export type GuidanceKey = "idle" | "start" | "pan" | "cabinets" | "nextRoom" | "photos";

/** Clips shorter than this ask "weiter filmen oder abschließen?" before stopping. */
export const MIN_VIDEO_SEC = 15;
/** The quiet "Ziel: 60–90 s" line appears under the timer from this point on. */
export const TARGET_HINT_FROM_SEC = 20;
/** Recording stops by itself here; frames are sampled every 2 s, so longer clips add nothing. */
export const MAX_VIDEO_SEC = 180;

const START_SEC = 5;
const ROTATE_SEC = 8;
const ROTATION: readonly GuidanceKey[] = ["pan", "cabinets", "nextRoom"];

/** The single guidance line for the current phase; recording lines rotate every 8 s after the first 5 s. */
export function guidanceFor(elapsedSec: number, mode: CaptureMode, isRecording: boolean): GuidanceKey {
  if (mode === "photos") return "photos";
  if (!isRecording) return "idle";
  if (elapsedSec < START_SEC) return "start";
  return ROTATION[Math.floor((elapsedSec - START_SEC) / ROTATE_SEC) % ROTATION.length]!;
}

export function shouldConfirmStop(elapsedSec: number): boolean {
  return elapsedSec < MIN_VIDEO_SEC;
}

export function showTargetHint(elapsedSec: number, isRecording: boolean): boolean {
  return isRecording && elapsedSec >= TARGET_HINT_FROM_SEC;
}

/** "m:ss" in whole seconds, as the record timer shows it. */
export function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** True for a file strictly inside the app's cache directory — the only files we ever delete. */
export function isCacheFile(uri: string, cacheDir: string | null): boolean {
  if (!cacheDir || !uri.startsWith(cacheDir) || uri.length === cacheDir.length) return false;
  return !uri.slice(cacheDir.length).split("/").includes("..");
}
