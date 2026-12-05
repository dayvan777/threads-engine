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
