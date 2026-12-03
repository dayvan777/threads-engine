import type { Item, Totals } from "./inventory";
import { DEFAULT_COEFFICIENTS } from "./totals";

export type Locale = "de" | "en";
export const LOCALES: readonly Locale[] = ["de", "en"];

const fmt = (locale: Locale, n: number) => new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB").format(n);

export function funFacts(items: Item[], totals: Totals, locale: Locale): string[] {
  if (items.length === 0) return [];
  const facts: string[] = [];

  const heaviest = items.reduce((a, b) => (b.weightKg > a.weightKg ? b : a));
  facts.push(
    locale === "de"
      ? `Schwerstes Stück: ${heaviest.name}, ${fmt(locale, heaviest.weightKg)} kg`
      : `Heaviest piece: ${heaviest.name}, ${fmt(locale, heaviest.weightKg)} kg`,
  );

  if (totals.vehicle === "van_3_5t") {
    const pct = Math.round((totals.volumeM3 / DEFAULT_COEFFICIENTS.vanMaxM3) * 100);
    facts.push(
      locale === "de"
        ? `Dein Zeug füllt ${pct} % eines Transporters`
        : `Your stuff fills ${pct} % of a moving van`,
    );
  } else {
    const boxKg = items.filter((i) => i.category === "box").reduce((s, i) => s + i.qty * i.weightKg, 0);
    if (boxKg > 0) {
      facts.push(
        locale === "de"
          ? `${fmt(locale, Math.round(boxKg))} kg nur in Kartons`
          : `${fmt(locale, Math.round(boxKg))} kg in boxes alone`,
      );
    }
  }
  return facts.slice(0, 2);
}
