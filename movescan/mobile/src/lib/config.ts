import type { Locale } from "@/domain/funFacts";

/** The build is missing configuration it cannot run without (shown to the user as failure code "config"). */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

/**
 * The production API origin, inlined at build time from EXPO_PUBLIC_API_URL.
 * Throws instead of falling back to "", which would send requests to a relative URL that never answers.
 */
export function apiBaseUrl(value: string | undefined = process.env.EXPO_PUBLIC_API_URL): string {
  const url = value?.trim();
  if (!url) throw new ConfigError("EXPO_PUBLIC_API_URL is not set: the app has no server to talk to. Set it for this build.");
  return url.replace(/\/+$/, "");
}

export function hasApiBaseUrl(value: string | undefined = process.env.EXPO_PUBLIC_API_URL): boolean {
  return !!value?.trim();
}

/** The web privacy policy on the API's origin, or null when the build has no API URL (the link is then hidden). */
export function privacyUrl(locale: Locale, value: string | undefined = process.env.EXPO_PUBLIC_API_URL): string | null {
  try {
    return `${apiBaseUrl(value)}/${locale}/datenschutz`;
  } catch (e) {
    if (e instanceof ConfigError) return null;
    throw e;
  }
}
