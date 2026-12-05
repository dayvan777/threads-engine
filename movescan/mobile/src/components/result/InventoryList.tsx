import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item } from "@/domain/inventory";
import { groupByRoom } from "@/domain/rooms";
import { formatNumber } from "@/lib/i18n";
import { CategoryIcon } from "~/components/CategoryIcon";
import { colors, fonts, radius, space } from "~/theme";

const sum = (list: Item[], f: (it: Item) => number) => list.reduce((s, it) => s + f(it), 0);

/** Items grouped by room with a subtotal per room; each row: icon tile, name, weight, qty, m³ (as the web). */
export function InventoryList({ items, locale }: { items: Item[]; locale: Locale }) {
  return (
    <View style={styles.sections}>
      {groupByRoom(items).map(([room, list]) => (
        <View key={room}>
          <View style={styles.head}>
            <Text style={styles.room} accessibilityRole="header">{room}</Text>
            <Text style={styles.sub}>
              {sum(list, (it) => it.qty)} · {formatNumber(sum(list, (it) => it.qty * it.volumeM3), locale)} m³
            </Text>
          </View>
          <View style={styles.card}>
            {list.map((it, i) => (
              <View key={it.id} style={[styles.row, i > 0 && styles.divider]} accessible>
                <View style={styles.tile}>
                  <CategoryIcon category={it.category} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={1}>{it.name}</Text>
                  <Text style={styles.kg}>{formatNumber(it.qty * it.weightKg, locale, 0)} kg</Text>
                </View>
                <Text style={styles.qty}>{it.qty}×</Text>
                <Text style={styles.vol}>{formatNumber(it.qty * it.volumeM3, locale)} m³</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  sections: { gap: space.xxl },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md, paddingHorizontal: space.xs },
  room: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.text },
  sub: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.muted, ...tabular },
  card: { marginTop: 10, borderRadius: 20, backgroundColor: colors.coal800 },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.md, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.08)" },
  tile: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.coal700, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.text },
  kg: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 17, color: "rgba(255,255,255,0.4)", ...tabular },
  qty: { width: 32, textAlign: "right", fontFamily: fonts.sans400, fontSize: 14, color: "rgba(255,255,255,0.4)", ...tabular },
  vol: { width: 60, textAlign: "right", fontFamily: fonts.sans400, fontSize: 14, color: "rgba(255,255,255,0.7)", ...tabular },
});
