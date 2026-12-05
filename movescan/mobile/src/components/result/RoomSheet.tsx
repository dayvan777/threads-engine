import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Sheet } from "~/components/Sheet";
import { SheetHeader } from "~/components/edit/SheetHeader";
import { roomItems } from "~/lib/resultFacts";
import { colors, fonts, space } from "~/theme";

/** One room's items, the most volume first: quantity, name in full, m³ for that quantity. */
export function RoomSheet({ room, items, t, locale, onClose }: { room: string; items: Item[]; t: Dict; locale: Locale; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const list = roomItems(items, room);
  const vol = list.reduce((s, it) => s + it.qty * it.volumeM3, 0);
  const count = list.reduce((s, it) => s + it.qty, 0);
  const r = t.app.result;
  return (
    <Sheet onDismiss={onClose} dismissLabel={r.how.close}>
      <View>
        <SheetHeader title={room} action={r.how.close} onAction={onClose} />
        <Text style={styles.sub}>{fmt(r.roomLine, { v: formatNumber(vol, locale), n: count })}</Text>
      </View>
      <ScrollView style={{ maxHeight: height * 0.55 }}>
        {list.map((it, i) => (
          <View key={it.id} style={[styles.row, i > 0 && styles.divider]}>
            <Text style={styles.qty}>{fmt(r.qty, { n: it.qty })}</Text>
            <Text style={styles.name}>{it.name}</Text>
            <Text style={styles.vol}>{formatNumber(it.qty * it.volumeM3, locale, 2)} m³</Text>
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  sub: { marginTop: 2, fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.muted, ...tabular },
  row: { flexDirection: "row", alignItems: "baseline", gap: space.md, paddingVertical: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  qty: { width: 32, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.muted, ...tabular },
  name: { flex: 1, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.cream },
  vol: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.soft, ...tabular },
});
