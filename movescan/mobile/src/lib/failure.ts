import type { Dict } from "@/lib/i18n";

type FailReason = keyof Dict["scan"]["failedReasons"];

/**
 * What the failed screen says for a failure code. Which buttons it offers is decided by `failureActions` alone.
 */
export function failureText(code: string, t: Dict): string {
  if (code in t.scan.failedReasons) return t.scan.failedReasons[code as FailReason];
  switch (code) {
    case "device_limit": return t.scan.limitDevice;
    case "ip_limit": return t.scan.limitIp;
    case "network":
    case "upload": return t.scan.networkError;
    case "captcha": return t.app.failed.captcha;
    case "timeout": return t.app.failed.timeout;
    case "not_found":
    case "unauthorized": return t.app.failed.lost;
    case "config": return t.app.failed.config;
    case "frames": return t.scan.videoError;
    case "too_many_photos": return t.scan.tooManyPhotos;
    // Includes "upload_expired": the signed upload URLs were refused, and a retry creates a new scan (see runScan).
    default: return t.errors.generic;
  }
}

export type FailAction = "retry" | "refilm" | "photos" | "home";

/** Codes where the frames themselves were the problem: a new take helps, with tips. */
const CONTENT_REASONS: readonly string[] = ["no_items", "refused"];
/** Codes where the input could not be read: photos are the way forward. */
const INPUT_CODES: readonly string[] = ["frames", "too_many_photos"];
/** Codes where nothing the user does today changes the outcome. */
const FINAL_CODES: readonly string[] = ["device_limit", "ip_limit", "config"];
/** The scan or its frames are gone: only a new take helps. */
const LOST_CODES: readonly string[] = ["frames_expired", "frames_missing", "not_found", "unauthorized"];

/**
 * The failed screen's buttons, first is primary. A transient failure retries the same scan first (no new
 * quota, no re-upload); a content failure shows filming tips and offers a new take.
 */
export function failureActions(code: string): { actions: FailAction[]; tips: boolean } {
  if (CONTENT_REASONS.includes(code)) return { actions: ["refilm", "photos"], tips: true };
  if (INPUT_CODES.includes(code)) return { actions: ["photos", "refilm"], tips: false };
  if (FINAL_CODES.includes(code)) return { actions: ["home"], tips: false };
  if (LOST_CODES.includes(code)) return { actions: ["refilm", "photos"], tips: false };
  return { actions: ["retry", "refilm"], tips: false };
}

/** A new take or new photos uploads new material, so it goes through the consent sheet first (retry does not). */
export const needsConsent = (a: FailAction): boolean => a === "refilm" || a === "photos";
