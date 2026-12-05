import type { ComponentRef, RefObject } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import type { Dict } from "@/lib/i18n";
import { BrandMark } from "~/components/BrandMark";
import { LaderaumBar } from "~/components/result/LaderaumBar";
import { laderaum } from "~/lib/laderaum";
import { shareCardModel, type CardFormat } from "~/lib/shareCard";
import { colors, fonts } from "~/theme";

/** Logical size the card is laid out at; the capture scales it to 1080 px wide. */
export const CARD_LAYOUT: Record<CardFormat, { width: number; height: number }> = {
  image: { width: 360, height: 450 },
  story: { width: 360, height: 640 },
};

/**
 * The shared image: one number, one visual, one line (Befit's sharing card): the m³, the Laderaum bar with its
 * room labels, the crew, the price only when switched on, and the site in the footer.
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
  const story = format === "story";
  return (
    <View ref={cardRef} collapsable={false} style={[styles.card, CARD_LAYOUT[format], story && styles.story]}>
      <View style={story ? styles.storyBody : styles.body}>
        <View>
          <Text style={[styles.title, story && styles.titleStory]}>{t.app.share.cardTitle}</Text>
          <Text style={[styles.volume, story && styles.volumeStory]}>
            {m.volume}
            <Text style={[styles.unit, story && styles.unitStory]}> m³</Text>
          </Text>
        </View>
        <View style={styles.middle}>
          <LaderaumBar model={laderaum(items, totals)} t={t} locale={locale} size="card" animate={false} />
          {/* Crew and price share one line, so switching the price on never moves or crowds the card. */}
          <View style={styles.crewRow}>
            <Text style={[styles.crew, story && styles.crewStory]}>{m.crewLine}</Text>
            {m.priceLine ? <Text style={[styles.price, story && styles.priceStory]}>{m.priceLine}</Text> : null}
          </View>
        </View>
      </View>
      <View style={styles.footer}>
        <BrandMark label={t.brand} />
        {m.host ? <Text style={styles.host}>{m.host}</Text> : null}
      </View>
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  card: { backgroundColor: colors.coal950, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24, justifyContent: "space-between" },
  story: { paddingTop: 64, paddingBottom: 44 },
  body: { flex: 1, justifyContent: "space-between", paddingBottom: 18 },
  storyBody: { flex: 1, justifyContent: "center", gap: 56 },
  title: { fontFamily: fonts.sans500, fontSize: 17, lineHeight: 22, color: colors.soft },
  volume: { marginTop: 2, fontFamily: fonts.display600, fontSize: 84, lineHeight: 88, letterSpacing: -3.4, color: colors.cream, ...tabular },
  volumeStory: { fontSize: 112, lineHeight: 116, letterSpacing: -4.5 },
  titleStory: { fontSize: 20, lineHeight: 26 },
  unitStory: { fontSize: 40 },
  crewStory: { fontSize: 20, lineHeight: 26 },
  unit: { fontFamily: fonts.display500, fontSize: 34, letterSpacing: -0.5, color: "rgba(255,255,255,0.5)" },
  middle: { gap: 14 },
  crew: { fontFamily: fonts.sans400, fontSize: 18, lineHeight: 24, color: colors.soft, ...tabular },
  crewRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  price: { fontFamily: fonts.display500, fontSize: 22, lineHeight: 26, color: colors.cream, ...tabular },
  priceStory: { fontSize: 24, lineHeight: 28 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  host: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.muted },
});
