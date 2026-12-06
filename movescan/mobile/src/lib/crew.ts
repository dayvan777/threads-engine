import type { Locale } from "@/domain/funFacts";
import type { Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";

type Crew = Pick<Totals, "helpers" | "crewHours">;
/** The singular or plural form for `n`. */
export const plural = (forms: { one: string; other: string }, n: number) => (n === 1 ? forms.one : forms.other);
const pick = plural;

/** "1 Helfer" / "3 Helfer", "1 helper" / "3 helpers". */
export const helpersText = (t: Dict, n: number): string => fmt(pick(t.app.result.helpersCount, n), { n });

/** The result's effort line: "3 Helfer · etwa 3,5 Stunden", "1 helper · about 1 hour". */
export function effortText(t: Dict, c: Crew, locale: Locale): string {
  const hours = fmt(pick(t.app.result.hoursAbout, c.crewHours), { n: formatNumber(c.crewHours, locale) });
  return `${helpersText(t, c.helpers)} · ${hours}`;
}

/** The short crew line for the share card and the waitlist: "3 Helfer · ≈ 3,5 h". */
export const crewText = (t: Dict, c: Crew, locale: Locale): string =>
  fmt(t.app.share.crewLine, { helpers: helpersText(t, c.helpers), hours: formatNumber(c.crewHours, locale) });

/** "1 Teil" / "40 Teile". */
export const itemsText = (t: Dict, n: number): string => fmt(pick(t.app.result.itemsCount, n), { n });

/** "1 Karton" / "21 Kartons". */
export const boxesText = (t: Dict, n: number): string => fmt(pick(t.app.result.boxesCount, n), { n });
