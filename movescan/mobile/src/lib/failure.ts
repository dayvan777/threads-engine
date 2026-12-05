import type { Dict } from "@/lib/i18n";

type FailReason = keyof Dict["scan"]["failedReasons"];

/** Server reasons where analysing the same frames again can work. */
const RETRYABLE_REASONS: readonly string[] = ["refused", "no_items", "invalid_output", "ai_error"];

/** What the failed screen says for a failure code, and whether "retry" can help. */
export function failureView(code: string, t: Dict): { text: string; canRetry: boolean } {
  if (code in t.scan.failedReasons) {
    return { text: t.scan.failedReasons[code as FailReason], canRetry: RETRYABLE_REASONS.includes(code) };
  }
  switch (code) {
    case "device_limit": return { text: t.scan.limitDevice, canRetry: false };
    case "ip_limit": return { text: t.scan.limitIp, canRetry: false };
    case "network":
    case "upload": return { text: t.scan.networkError, canRetry: true };
    // The signed upload URLs were refused: a retry creates a new scan (see runScan).
    case "upload_expired": return { text: t.errors.generic, canRetry: true };
    case "captcha": return { text: t.app.failed.captcha, canRetry: true };
    case "timeout": return { text: t.app.failed.timeout, canRetry: true };
    case "not_found":
    case "unauthorized": return { text: t.app.failed.lost, canRetry: false };
    case "config": return { text: t.app.failed.config, canRetry: false };
    case "frames": return { text: t.scan.videoError, canRetry: false };
    case "too_many_photos": return { text: t.scan.tooManyPhotos, canRetry: false };
    default: return { text: t.errors.generic, canRetry: true };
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
