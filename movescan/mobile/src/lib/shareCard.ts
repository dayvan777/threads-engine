import type { PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { formatNumber, type Dict } from "@/lib/i18n";
import { crewText } from "~/lib/crew";

/** Output sizes in pixels: a feed post (4:5) and a story (9:16). */
export const CARD_FORMATS = {
  image: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;

/** The configured server's host for the card's footer ("movescan.de"), or null when the build has none. */
export function siteHost(url: string | undefined = process.env.EXPO_PUBLIC_API_URL): string | null {
  const u = url?.trim();
  if (!u) return null;
  try {
    return new URL(u).host.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

export type ShareCard = { volume: string; crewLine: string; priceLine: string | null; host: string | null };

/** What the share card says in text (the bar carries the vehicle and load): the m³, the crew, and the price only when asked for. */
export function shareCardModel(
  o: { totals: Totals; priceGuide: PriceGuide | undefined; price: boolean; host: string | null },
  t: Dict,
  locale: Locale,
): ShareCard {
  const { totals } = o;
  return {
    volume: formatNumber(totals.volumeM3, locale),
    crewLine: crewText(t, totals, locale),
    priceLine:
      o.price && o.priceGuide
        ? `${formatNumber(o.priceGuide.lowEur, locale, 0)}–${formatNumber(o.priceGuide.highEur, locale, 0)} €`
        : null,
    host: o.host,
  };
}
