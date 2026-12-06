import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import type { PriceGuide } from "@/domain/inventory";
import { formatNumber, type Dict } from "@/lib/i18n";
import { colors, fonts, tabular, type } from "~/theme";
import { SFIcon } from "~/ui/SFIcon";

/** "Preisrahmen · Richtwert, ohne Anfahrt · 430–700 €", opening "So rechnen wir" when it can. */
export function PriceRow({ guide, t, locale, onPress }: { guide: PriceGuide; t: Dict; locale: Locale; onPress?: () => void }) {
  const m = t.app.mein;
  const range = `${formatNumber(guide.lowEur, locale, 0)}–${formatNumber(guide.highEur, locale, 0)} €`;
  return (
    <Pressable accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${m.price}, ${range}, ${m.priceNote}`}
      accessibilityHint={onPress ? t.app.result.how.open : undefined} disabled={!onPress}
      onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <Text style={type.bodyMedium}>{m.price}</Text>
        <Text style={type.caption}>{m.priceNote}</Text>
      </View>
      <Text style={styles.range}>{range}</Text>
      {onPress ? <SFIcon name="chevron.right" size={13} color={colors.chevron} weight="bold" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 64, borderRadius: 26, backgroundColor: colors.card, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 8 },
  pressed: { backgroundColor: "#F8F7F5" },
  flex: { flex: 1 },
  range: { fontFamily: fonts.display600, fontSize: 21, letterSpacing: -0.2, color: colors.ink, fontVariant: tabular },
});
