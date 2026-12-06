import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item, Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { plural } from "~/lib/crew";
import { vehicleName } from "~/lib/inventoryList";
import { laderaum, legendRooms } from "~/lib/laderaum";
import { colors, fonts, tabular, type } from "~/theme";
import { LoadBar } from "~/ui/LoadBar";
import { ObjectImage } from "~/ui/ObjectImage";
import { CountUp } from "~/components/CountUp";

/**
 * The move in one card: the m³ (count-up), the loaded van, the vehicle and how full it is, the load bar with the
 * rooms in kraft tones and their legend, then helpers, hours and boxes. Numbers from totals.ts, nothing invented.
 */
export function HeroCard({ items, totals, t, locale }: { items: Item[]; totals: Totals; t: Dict; locale: Locale }) {
  const load = useMemo(() => laderaum(items, totals), [items, totals]);
  const legend = legendRooms(load.segments);
  const m = t.app.mein;
  const fitSub = load.freeM3 > 0 ? fmt(m.free, { p: load.loadPct, v: formatNumber(load.freeM3, locale) }) : fmt(m.full, { p: load.loadPct });
  const vehicle = vehicleName(t, totals);
  return (
    <View style={styles.card}>
      <ObjectImage name="van" width={178} style={styles.van} />
      <View accessible accessibilityLabel={fmt(t.app.result.barA11y, { volume: formatNumber(totals.volumeM3, locale), vehicle, p: load.loadPct })}>
        <View style={styles.bigRow}>
          <CountUp value={totals.volumeM3} locale={locale} style={styles.big} />
          <Text style={styles.unit}>m³</Text>
        </View>
        <Text style={styles.fit}>{vehicle}</Text>
        <Text style={[type.sub, styles.fitSub]}>{fitSub}</Text>
      </View>
      <View style={styles.bar}>
        <LoadBar model={load} />
      </View>
      <View style={styles.legend}>
        {legend.shown.map((s) => (
          <View key={s.room} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <Text style={styles.legendText}>
              {s.room} <Text style={styles.legendValue}>{formatNumber(s.vol, locale)}</Text>
            </Text>
          </View>
        ))}
        {legend.more > 0 ? <Text style={styles.legendText}>{fmt(t.app.result.moreRooms, { n: legend.more })}</Text> : null}
      </View>
      <View style={styles.stats}>
        <Stat value={String(totals.helpers)} label={plural(m.helpers, totals.helpers)} />
        <Stat value={fmt(m.hours, { n: formatNumber(totals.crewHours, locale) })} label={m.hoursLabel} />
        <Stat value={String(totals.boxes)} label={plural(m.boxes, totals.boxes)} />
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={type.stat}>{value}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 26, paddingTop: 20, paddingHorizontal: 18, paddingBottom: 16, overflow: "hidden" },
  van: { position: "absolute", right: -2, top: 14 },
  bigRow: { flexDirection: "row", alignItems: "flex-start" },
  big: { fontFamily: fonts.display700, fontSize: 58, lineHeight: 62, letterSpacing: -2, color: colors.ink, fontVariant: tabular },
  unit: { marginLeft: 4, marginTop: 16, fontFamily: fonts.display700, fontSize: 28, lineHeight: 32, color: colors.ink },
  fit: { marginTop: 8, fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink, maxWidth: 170 },
  fitSub: { marginTop: 1, maxWidth: 180 },
  bar: { marginTop: 22 },
  legend: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 6 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  swatch: { width: 9, height: 9, borderRadius: 3 },
  legendText: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 17, color: colors.ink2 },
  legendValue: { fontFamily: fonts.sans600, color: colors.ink, fontVariant: tabular },
  stats: { marginTop: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep, flexDirection: "row" },
  stat: { flex: 1, gap: 2 },
});

