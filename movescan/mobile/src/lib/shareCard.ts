import type { PriceGuide, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { boxesText, crewText, itemsText, plural } from "~/lib/crew";
import { vehicleFit } from "~/lib/vehicleFit";
import { loadPercent } from "@/domain/totals";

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

export type ShareCard = {
  volume: string;
  /** "passt in einen Transporter 3,5 t". */
  fitLine: string;
  /** "73 % voll · 3 Helfer · 21 Kartons". */
  factsLine: string;
  /** "40 Teile, 4 Räume". */
  footer: string;
  crewLine: string;
  priceLine: string | null;
  host: string | null;
};

/** What the share card says in text (the bar carries the rooms): the m³, the vehicle, load and crew, and the price only when asked for. */
export function shareCardModel(
  o: { totals: Totals; priceGuide: PriceGuide | undefined; price: boolean; host: string | null; rooms?: number },
  t: Dict,
  locale: Locale,
): ShareCard {
  const { totals } = o;
  const fit = vehicleFit(totals);
  const s = t.app.share;
  const crew = [fmt(plural(t.app.result.helpersCount, totals.helpers), { n: totals.helpers }), ...(totals.boxes > 0 ? [boxesText(t, totals.boxes)] : [])].join(" · ");
  return {
    volume: formatNumber(totals.volumeM3, locale),
    fitLine: fmt(s.fit[fit.sentence], { n: fit.count }),
    factsLine: fmt(s.facts, { p: loadPercent(totals), crew }),
    footer: fmt(s.footer, { items: itemsText(t, totals.itemCount), rooms: fmt(plural(t.app.mein.plan.rooms, o.rooms ?? 0), { n: o.rooms ?? 0 }) }),
    crewLine: crewText(t, totals, locale),
    priceLine:
      o.price && o.priceGuide
        ? `${formatNumber(o.priceGuide.lowEur, locale, 0)}–${formatNumber(o.priceGuide.highEur, locale, 0)} €`
        : null,
    host: o.host,
  };
}

/**
 * The text that goes with a shared image: the result line with the public link (when the build knows its server),
 * then the room list when "Raumliste anhängen" is on.
 */
export function shareMessage(
  o: { totals: Totals; rooms: { room: string; vol: number; count: number }[]; attachRooms: boolean; url?: string },
  t: Dict,
  locale: Locale,
): string {
  const head = fmt(t.result.shareText, { volume: formatNumber(o.totals.volumeM3, locale), items: o.totals.itemCount });
  const list = o.attachRooms
    ? o.rooms.map((r) => fmt(t.app.share.roomLine, { room: r.room, v: formatNumber(r.vol, locale), items: itemsText(t, r.count) })).join("\n")
    : "";
  const first = o.url ? `${head} ${o.url}` : head;
  return list ? `${first}\n\n${list}` : first;
}
