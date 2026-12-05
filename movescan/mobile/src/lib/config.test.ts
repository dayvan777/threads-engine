import { ConfigError, apiBaseUrl, hasApiBaseUrl, privacyUrl } from "~/lib/config";

test("apiBaseUrl returns the configured URL without a trailing slash", () => {
  expect(apiBaseUrl("https://movescan.de")).toBe("https://movescan.de");
  expect(apiBaseUrl("https://movescan.de/")).toBe("https://movescan.de");
});

test("apiBaseUrl throws a clear ConfigError when the URL is missing", () => {
  expect(() => apiBaseUrl(undefined)).toThrow(ConfigError);
  expect(() => apiBaseUrl("  ")).toThrow(/EXPO_PUBLIC_API_URL/);
});

test("hasApiBaseUrl tells whether the URL is set", () => {
  expect(hasApiBaseUrl("https://movescan.de")).toBe(true);
  expect(hasApiBaseUrl("")).toBe(false);
  expect(hasApiBaseUrl(undefined)).toBe(false);
});

test("privacyUrl points at the web privacy page in the app's language", () => {
  expect(privacyUrl("de", "https://movescan.de/")).toBe("https://movescan.de/de/datenschutz");
  expect(privacyUrl("en", "https://movescan.de")).toBe("https://movescan.de/en/datenschutz");
});

test("privacyUrl is null when the build has no API URL", () => {
  expect(privacyUrl("de", undefined)).toBeNull();
  expect(privacyUrl("de", " ")).toBeNull();
});
