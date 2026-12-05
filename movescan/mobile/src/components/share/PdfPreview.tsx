import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { rowNotes, vehicleName, type InventoryListModel } from "~/lib/inventoryList";
import { colors, fonts } from "~/theme";

/** A4 at 72 dpi, the page the PDF is printed on. */
export const PAGE = { width: 595, height: 842 };

/** The first page of the Umzugsgutliste as it prints (light, totals first, one table per room), for the preview. */
export function PdfPreview({ model, t, locale }: { model: InventoryListModel; t: Dict; locale: Locale }) {
  const p = t.app.share.pdf;
  const summary = fmt(p.summary, { v: formatNumber(model.total.volumeM3, locale), kg: formatNumber(model.total.weightKg, locale, 0), n: model.total.count });
  return (
    <View style={styles.page}>
      <Text style={styles.h1}>{p.title}</Text>
      <Text style={styles.summary}>{summary}</Text>
      <Text style={styles.muted}>{fmt(p.vehicle, { vehicle: vehicleName(t, model.totals) })}</Text>
      {model.rooms.map((r) => (
        <View key={r.room} style={styles.section}>
          <Text style={styles.h2}>{r.room}</Text>
          <View style={[styles.tr, styles.th]}>
            <Text style={[styles.cell, styles.name, styles.head]}>{p.item}</Text>
            <Text style={[styles.cell, styles.num, styles.head]}>{p.qty}</Text>
            <Text style={[styles.cell, styles.num, styles.head]}>{p.volume}</Text>
            <Text style={[styles.cell, styles.num, styles.head]}>{p.weight}</Text>
            <Text style={[styles.cell, styles.note, styles.head]}>{p.notes}</Text>
          </View>
          {r.rows.map((row, i) => (
            <View key={i} style={styles.tr}>
              <Text style={[styles.cell, styles.name]} numberOfLines={1}>{row.name}</Text>
              <Text style={[styles.cell, styles.num]}>{row.qty}</Text>
              <Text style={[styles.cell, styles.num]}>{formatNumber(row.volumeM3, locale, 2)}</Text>
              <Text style={[styles.cell, styles.num]}>{formatNumber(row.weightKg, locale, 0)}</Text>
              <Text style={[styles.cell, styles.note]} numberOfLines={1}>{rowNotes(row, t).join(", ")}</Text>
            </View>
          ))}
          <View style={[styles.tr, styles.sub]}>
            <Text style={[styles.cell, styles.name, styles.strong]}>{p.subtotal}</Text>
            <Text style={[styles.cell, styles.num, styles.strong]}>{r.count}</Text>
            <Text style={[styles.cell, styles.num, styles.strong]}>{formatNumber(r.volumeM3, locale, 2)}</Text>
            <Text style={[styles.cell, styles.num, styles.strong]}>{formatNumber(r.weightKg, locale, 0)}</Text>
            <Text style={[styles.cell, styles.note]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const ink = colors.ink;
const muted = colors.umber;
const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  page: { ...PAGE, backgroundColor: colors.paper50, paddingHorizontal: 40, paddingTop: 44, overflow: "hidden" },
  h1: { fontFamily: fonts.display600, fontSize: 29, lineHeight: 34, letterSpacing: -0.6, color: ink },
  summary: { marginTop: 8, fontFamily: fonts.sans500, fontSize: 17, lineHeight: 22, color: ink, ...tabular },
  muted: { marginTop: 2, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: muted },
  section: { marginTop: 20 },
  h2: { fontFamily: fonts.display600, fontSize: 17, lineHeight: 22, color: ink, marginBottom: 4 },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderColor: colors.paper200, paddingVertical: 4 },
  th: { borderColor: colors.paper300 },
  sub: { borderBottomWidth: 0 },
  cell: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 17, color: ink, ...tabular },
  head: { fontFamily: fonts.sans500, color: muted },
  strong: { fontFamily: fonts.sans500 },
  name: { flex: 1 },
  num: { width: 52, textAlign: "right" },
  note: { width: 110, paddingLeft: 14, color: muted },
});
