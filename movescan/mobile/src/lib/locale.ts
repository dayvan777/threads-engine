import type { Locale } from "@/domain/funFacts";

/** German unless the device's primary language is English. */
export function pickLocale(deviceLanguages: readonly (string | null | undefined)[]): Locale {
  const primary = deviceLanguages[0]?.slice(0, 2).toLowerCase();
  return primary === "en" ? "en" : "de";
}
