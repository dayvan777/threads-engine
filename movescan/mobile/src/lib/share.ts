import { apiBaseUrl, ConfigError } from "~/lib/config";

/**
 * What the share sheet gets for a result: the text, plus the public result link when the build knows its
 * server. A build without an API URL still shares the text instead of failing silently.
 */
export function sharePayload(message: string, shareSlug: string, baseUrl: () => string = apiBaseUrl): { message: string; url?: string } {
  let base: string;
  try {
    base = baseUrl();
  } catch (e) {
    if (e instanceof ConfigError) return { message };
    throw e;
  }
  return { message, url: `${base}/s/${shareSlug}` };
}
