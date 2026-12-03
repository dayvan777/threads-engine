import { de } from "./de";
import { en } from "./en";
import type { Locale } from "@/domain/funFacts";

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { readonly [K in keyof T]: Widen<T[K]> };

/** German is the source of truth; `en` must match its shape exactly. */
export type Dict = Widen<typeof de>;

export const LOCALE_COOKIE = "locale";
export const DEFAULT_LOCALE: Locale = "de";
const SUPPORTED: readonly Locale[] = ["de", "en"];

export const isLocale = (s: unknown): s is Locale => SUPPORTED.includes(s as Locale);

export function getDictionary(locale: Locale): Dict {
  return locale === "en" ? en : de;
}

export function detectLocale(acceptLanguage: string | null, cookie?: string | null): Locale {
  if (isLocale(cookie)) return cookie;
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .map((part, i) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q.slice(2)) || 0 : 1, i };
    })
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return (ranked.find((r) => isLocale(r.lang))?.lang as Locale | undefined) ?? DEFAULT_LOCALE;
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function formatNumber(n: number, locale: Locale, digits = 1) {
  return new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: digits }).format(n);
}
