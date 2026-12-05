import type { ComponentRef, RefObject } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { BrandMark } from "~/components/BrandMark";
import { FitPill } from "~/components/result/FitPill";
import { VanHero } from "~/components/VanHero";
import { itemsText } from "~/lib/crew";
import { laderaum, legendRooms } from "~/lib/laderaum";
import { shareCardModel, type CardFormat } from "~/lib/shareCard";
import { colors, fonts } from "~/theme";

/** Logical size the card is laid out at; the capture scales it to 1080 px wide. */
export const CARD_LAYOUT: Record<CardFormat, { width: number; height: number }> = {
  image: { width: 360, height: 450 },
  story: { width: 360, height: 640 },
};

const PAD = 24;

/**
 * The shared image is the result's yellow block: the m³, the loaded van with its free space, the black "fits"
 * pill, the crew (and the price only when switched on), the brand and site. The story adds the rooms by colour.
 */
export function ShareCard({ cardRef, format, items, totals, priceGuide, price, host, t, locale }: {
  /** The view the share captures. */
  cardRef?: RefObject<ComponentRef<typeof View> | null>;
  format: CardFormat;
  items: Item[];
  totals: Totals;
  priceGuide: PriceGuide | undefined;
  price: boolean;
  host: string | null;
  t: Dict;
  locale: Locale;
}) {
  const m = shareCardModel({ totals, priceGuide, price, host }, t, locale);
  const load = laderaum(items, totals);
  const story = format === "story";
  const legend = legendRooms(load.segments);
  const { width } = CARD_LAYOUT[format];
  return (
    <View ref={cardRef} collapsable={false} style={[styles.card, CARD_LAYOUT[format], story && styles.story]}>
      <View>
        <View style={styles.header}>
          <BrandMark label={t.brand} size={story ? 19 : 16} />
          {m.host ? <Text style={styles.host}>{m.host}</Text> : null}
        </View>
        {story ? <Text style={styles.titleStory}>{`${t.app.share.cardTitle} · ${itemsText(t, totals.itemCount)}`}</Text> : null}
        <View style={[styles.volumeRow, story && styles.volumeRowStory]}>
          <Text style={[styles.volume, story && styles.volumeStory]}>{m.volume}</Text>
          <Text style={[styles.unit, story && styles.unitStory]}>m³</Text>
          {story ? null : <Text style={styles.title}>{`${t.app.share.cardTitle}\n${itemsText(t, totals.itemCount)}`}</Text>}
        </View>
      </View>
      <View style={styles.van}>
        <VanHero model={load} t={t} locale={locale} width={width} maxHeight={story ? 250 : 215} pad={14} animate={false} />
      </View>
      <View style={styles.bottom}>
        <FitPill model={load} totals={totals} t={t} size="card" style={styles.fit} />
        {story ? (
          <View style={styles.legend}>
            {legend.shown.map((s) => (
              <View key={s.room} style={[styles.room, { backgroundColor: s.color }]}>
                <Text style={styles.roomText} numberOfLines={1}>{`${s.room} ${formatNumber(s.vol, locale)} m³`}</Text>
              </View>
            ))}
            {legend.more > 0 ? (
              <View style={[styles.room, styles.more]}>
                <Text style={styles.roomText}>{fmt(t.app.result.moreRooms, { n: legend.more })}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        {/* Crew and price share one line, so switching the price on never moves or crowds the card. */}
        <View style={styles.crewRow}>
          <Text style={[styles.crew, story && styles.crewStory]}>{m.crewLine}</Text>
          {m.priceLine ? <Text style={[styles.price, story && styles.priceStory]}>{m.priceLine}</Text> : null}
        </View>
      </View>
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  card: { backgroundColor: colors.yellow, paddingTop: 20, paddingBottom: 20, justifyContent: "space-between" },
  story: { paddingTop: 56, paddingBottom: 48 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: PAD },
  title: { flex: 1, textAlign: "right", marginBottom: 6, fontFamily: fonts.sans700, fontSize: 15, lineHeight: 20, color: colors.ink, ...tabular },
  titleStory: { marginTop: 28, paddingHorizontal: PAD, fontFamily: fonts.sans700, fontSize: 20, lineHeight: 26, color: colors.ink, ...tabular },
  volumeRow: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: PAD, marginTop: 14 },
  volume: { fontFamily: fonts.display800, fontSize: 78, lineHeight: 74, letterSpacing: -3.2, color: colors.ink, ...tabular },
  volumeStory: { fontSize: 112, lineHeight: 104, letterSpacing: -4.6 },
  unit: { marginLeft: 4, marginBottom: 4, fontFamily: fonts.display800, fontSize: 30, lineHeight: 32, color: colors.ink },
  unitStory: { fontSize: 42, lineHeight: 44 },
  volumeRowStory: { marginTop: 2 },
  van: { marginTop: -6, alignItems: "center" },
  bottom: { paddingHorizontal: PAD - 6, gap: 12 },
  fit: { minHeight: 44 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  room: { borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  more: { backgroundColor: colors.onColor },
  roomText: { fontFamily: fonts.sans700, fontSize: 14, lineHeight: 18, color: colors.ink, ...tabular },
  crewRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingHorizontal: 6 },
  crew: { fontFamily: fonts.sans600, fontSize: 16, lineHeight: 21, color: colors.ink, ...tabular },
  crewStory: { fontSize: 19, lineHeight: 25 },
  price: { fontFamily: fonts.display800, fontSize: 20, lineHeight: 24, color: colors.ink, ...tabular },
  priceStory: { fontSize: 24, lineHeight: 28 },
  host: { fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.ink },
});
