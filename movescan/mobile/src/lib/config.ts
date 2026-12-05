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
