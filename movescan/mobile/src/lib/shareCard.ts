import type { PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { loadPercent } from "@/domain/totals";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { vehicleName } from "~/lib/inventoryList";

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

export type ShareCard = { volume: string; vehicleLine: string; crewLine: string; priceLine: string | null; host: string | null };

/** What the share card says: the m³, the vehicle with its load, the crew, and the price only when asked for. */
export function shareCardModel(
  o: { totals: Totals; priceGuide: PriceGuide | undefined; price: boolean; host: string | null },
  t: Dict,
  locale: Locale,
): ShareCard {
  const s = t.app.share;
  const { totals } = o;
  return {
    volume: formatNumber(totals.volumeM3, locale),
    vehicleLine: fmt(s.vehicleLine, { vehicle: vehicleName(t, totals), p: loadPercent(totals) }),
    crewLine: fmt(s.crewLine, { helpers: totals.helpers, hours: formatNumber(totals.crewHours, locale) }),
    priceLine:
      o.price && o.priceGuide
        ? `${formatNumber(o.priceGuide.lowEur, locale, 0)}–${formatNumber(o.priceGuide.highEur, locale, 0)} €`
        : null,
    host: o.host,
  };
}
