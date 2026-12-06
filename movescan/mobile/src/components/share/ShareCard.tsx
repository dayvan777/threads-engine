import { useMemo, type ComponentRef, type RefObject } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import { roomTotals } from "@/domain/rooms";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { laderaum, legendRooms } from "~/lib/laderaum";
import { shareCardModel, type CardFormat } from "~/lib/shareCard";
import { colors, fonts, tabular } from "~/theme";
import { LoadBar } from "~/ui/LoadBar";
import { ObjectImage } from "~/ui/ObjectImage";

/** Logical size the card is laid out at; the capture scales it to 1080 px wide. */
export const CARD_LAYOUT: Record<CardFormat, { width: number; height: number }> = {
  image: { width: 360, height: 450 },
  story: { width: 360, height: 640 },
};

/**
 * The shared picture: a white card with "Unser Umzug", the m³, the vehicle it fits, the loaded van, the load bar
 * in kraft tones, load · helpers · boxes, and the items, rooms and site. The price only when switched on. The
 * story adds the rooms with their m³.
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
  const rooms = useMemo(() => roomTotals(items).length, [items]);
  const m = shareCardModel({ totals, priceGuide, price, host, rooms }, t, locale);
  const load = useMemo(() => laderaum(items, totals), [items, totals]);
  const story = format === "story";
  const s = story ? big : small;
  const legend = legendRooms(load.segments, 3);
  return (
    <View ref={cardRef} collapsable={false} style={[styles.card, CARD_LAYOUT[format], s.card]}>
      <View style={styles.top}>
        <Text style={s.title}>{t.app.share.cardTitle}</Text>
        {m.priceLine ? <Text style={s.price}>{m.priceLine}</Text> : null}
      </View>
      <View style={styles.numberRow}>
        <Text style={s.number}>{m.volume}</Text>
        <Text style={s.unit}>m³</Text>
      </View>
      <Text style={s.fit}>{m.fitLine}</Text>
      <ObjectImage name="van" width={story ? 220 : 236} style={s.van} />
      <LoadBar model={load} height={story ? 16 : 13} />
      <Text style={s.facts}>{m.factsLine}</Text>
      {story ? (
        <View style={styles.rooms}>
          {legend.shown.map((r) => (
            <View key={r.room} style={styles.room}>
              <View style={[styles.swatch, { backgroundColor: r.color }]} />
              <Text style={styles.roomName} numberOfLines={1}>{r.room}</Text>
              <Text style={styles.roomVol}>{`${formatNumber(r.vol, locale)} m³`}</Text>
            </View>
          ))}
          {legend.more > 0 ? (
            <View style={styles.room}>
              <View style={[styles.swatch, styles.moreSwatch]} />
              <Text style={styles.roomName}>{fmt(t.app.result.moreRooms, { n: legend.more })}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.footer, s.footer]}>
        <Text style={s.foot}>{m.footer}</Text>
        {m.host ? <Text style={s.foot}>{m.host}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card },
  top: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  numberRow: { flexDirection: "row", alignItems: "flex-start" },
  rooms: { marginTop: 14, gap: 6 },
  room: { flexDirection: "row", alignItems: "center", gap: 10 },
  swatch: { width: 12, height: 12, borderRadius: 4 },
  moreSwatch: { backgroundColor: colors.tile },
  roomName: { flex: 1, fontFamily: fonts.sans500, fontSize: 17, lineHeight: 21, color: colors.ink },
  roomVol: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 21, color: colors.ink, fontVariant: tabular },
  footer: { position: "absolute", flexDirection: "row", justifyContent: "space-between" },
});

/** The feed image (4:5), laid out at 360 × 450. */
const small = StyleSheet.create({
  card: { paddingTop: 30, paddingHorizontal: 27 },
  title: { fontFamily: fonts.sans600, fontSize: 20, lineHeight: 25, color: colors.ink },
  price: { fontFamily: fonts.sans600, fontSize: 18, lineHeight: 23, color: colors.ink, fontVariant: tabular },
  number: { marginTop: 6, fontFamily: fonts.display700, fontSize: 64, lineHeight: 66, letterSpacing: -2.2, color: colors.ink, fontVariant: tabular },
  unit: { marginTop: 24, marginLeft: 3, fontFamily: fonts.display700, fontSize: 30, lineHeight: 34, color: colors.ink },
  fit: { marginTop: 8, fontFamily: fonts.sans400, fontSize: 19, lineHeight: 24, color: colors.ink2 },
  van: { alignSelf: "center", marginTop: 2, marginBottom: 6 },
  facts: { marginTop: 12, fontFamily: fonts.sans500, fontSize: 18, lineHeight: 23, color: colors.ink, fontVariant: tabular },
  footer: { left: 27, right: 27, bottom: 20 },
  foot: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.ink3, fontVariant: tabular },
});

/** The story (9:16), laid out at 360 × 640: more room, so bigger and with the rooms listed. */
const big = StyleSheet.create({
  card: { paddingTop: 44, paddingHorizontal: 28 },
  title: { fontFamily: fonts.sans600, fontSize: 22, lineHeight: 28, color: colors.ink },
  price: { fontFamily: fonts.sans600, fontSize: 20, lineHeight: 25, color: colors.ink, fontVariant: tabular },
  number: { marginTop: 6, fontFamily: fonts.display700, fontSize: 80, lineHeight: 82, letterSpacing: -2.8, color: colors.ink, fontVariant: tabular },
  unit: { marginTop: 30, marginLeft: 4, fontFamily: fonts.display700, fontSize: 38, lineHeight: 42, color: colors.ink },
  fit: { marginTop: 8, fontFamily: fonts.sans400, fontSize: 21, lineHeight: 27, color: colors.ink2 },
  van: { alignSelf: "center", marginTop: 8, marginBottom: 10 },
  facts: { marginTop: 14, fontFamily: fonts.sans500, fontSize: 20, lineHeight: 26, color: colors.ink, fontVariant: tabular },
  footer: { left: 28, right: 28, bottom: 36 },
  foot: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 22, color: colors.ink3, fontVariant: tabular },
});
