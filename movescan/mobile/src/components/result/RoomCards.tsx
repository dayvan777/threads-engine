import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { itemsText } from "~/lib/crew";
import type { Segment } from "~/lib/laderaum";
import { shade } from "~/lib/van";
import { colors, fonts, radius } from "~/theme";

/**
 * One colour block per room, largest first, in the colours of its cartons in the van: name, m³ and pieces.
 * Two per row; an odd last room takes the full row. A tap opens the room's list.
 */
export function RoomCards({ segments, t, locale, onRoom, style }: {
  segments: Segment[];
  t: Dict;
  locale: Locale;
  onRoom: (room: string) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const r = t.app.result;
  return (
    <View style={[styles.grid, style]}>
      {segments.map((s, i) => {
        const v = formatNumber(s.vol, locale);
        const wide = i === segments.length - 1 && segments.length % 2 === 1;
        return (
          <Pressable
            key={s.room}
            accessibilityRole="button"
            accessibilityLabel={`${s.room}, ${fmt(r.roomLine, { v, n: s.count })}`}
            accessibilityHint={r.roomHint}
            onPress={() => onRoom(s.room)}
            style={({ pressed }) => [styles.card, wide && styles.wide, { backgroundColor: s.color }, pressed && styles.pressed]}
          >
            <View style={styles.head}>
              <Text style={[styles.name, s.room.length > 12 && styles.nameLong]} numberOfLines={1}>{s.room}</Text>
              <Cube color={s.color} />
            </View>
            <View style={styles.foot}>
              <Text style={[styles.value, v.length > 3 && styles.valueLong]}>
                {v}
                <Text style={styles.unit}>m³</Text>
              </Text>
              <Text style={styles.count} numberOfLines={1}>{itemsText(t, s.count)}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A taped carton in the room's colour, as in the van. */
function Cube({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 34 34" accessible={false}>
      <Path d="M17 3l13 7.5v15L17 33 4 25.5v-15z" fill={shade(color, -0.22)} />
      <Path d="M17 3l13 7.5L17 18 4 10.5z" fill={shade(color, 0.45)} />
      <Path d="M17 18v15L4 25.5v-15z" fill={shade(color, -0.08)} />
      <Path d="M10.5 6.8L23.5 14.2v4" stroke={shade(color, -0.3)} strokeWidth={2.6} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { flexBasis: "47%", flexGrow: 1, minHeight: 84, borderRadius: radius.xl, paddingTop: 12, paddingBottom: 12, paddingHorizontal: 16, justifyContent: "space-between" },
  wide: { flexBasis: "100%" },
  pressed: { opacity: 0.85 },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 },
  name: { flexShrink: 1, fontFamily: fonts.sans700, fontSize: 16, lineHeight: 21, color: colors.ink },
  nameLong: { fontSize: 14, letterSpacing: -0.2 },
  foot: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 6, marginTop: 2 },
  value: { fontFamily: fonts.display800, fontSize: 32, lineHeight: 34, letterSpacing: -0.8, color: colors.ink, fontVariant: ["tabular-nums"] },
  valueLong: { fontSize: 26 },
  unit: { fontSize: 17, letterSpacing: 0 },
  count: { flexShrink: 1, fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.ink, fontVariant: ["tabular-nums"] },
});
