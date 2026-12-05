import { StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { Item } from "@/domain/inventory";
import { roomTone, roomTotals } from "@/domain/rooms";
import { formatNumber } from "@/lib/i18n";
import { GrowBar } from "~/components/GrowBar";
import { colors, fonts, space } from "~/theme";

/** Volume split by room: a segmented bar with a dot legend, as the web's RoomBar. Hidden for one room. */
export function RoomBar({ items, locale }: { items: Item[]; locale: Locale }) {
  const rooms = roomTotals(items);
  if (rooms.length < 2) return null;
  return (
    <View>
      <GrowBar height={10} track={false} delay={450}>
        {rooms.map((r, i) => (
          <View key={r.room} style={{ flex: r.vol, backgroundColor: roomTone(i), marginRight: i < rooms.length - 1 ? 3 : 0 }} />
        ))}
      </GrowBar>
      <View style={styles.legend}>
        {rooms.map((r, i) => (
          <View key={r.room} style={styles.entry} accessible accessibilityLabel={`${r.room}, ${formatNumber(r.vol, locale)} m³`}>
            <View style={[styles.dot, { backgroundColor: roomTone(i) }]} />
            <Text style={styles.room} numberOfLines={1}>{r.room}</Text>
            <Text style={styles.vol}>{formatNumber(r.vol, locale)} m³</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { marginTop: space.md, flexDirection: "row", flexWrap: "wrap", rowGap: space.sm, columnGap: space.xl },
  entry: { width: "45%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  room: { flex: 1, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.soft },
  vol: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: "rgba(255,255,255,0.45)", fontVariant: ["tabular-nums"] },
});
