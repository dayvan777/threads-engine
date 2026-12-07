import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { dayTile, formatDay } from "@/client/festpreis";
import type { Locale } from "@/domain/funFacts";
import type { FestpreisDict } from "@/lib/i18n/festpreis";
import { colors, fonts, space, tabular } from "~/theme";
import { haptics } from "~/ui/haptics";

/** The bookable days as tiles (weekday over the day); the chosen one is ink. Scrolls sideways past six. */
export function DateStrip({ days, value, onChange, ft, locale }: {
  days: string[];
  value: string;
  onChange: (iso: string) => void;
  ft: FestpreisDict;
  locale: Locale;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.wrap} contentContainerStyle={styles.row} accessibilityRole="radiogroup">
      {days.map((iso) => {
        const on = iso === value;
        const t = dayTile(iso, ft);
        return (
          <Pressable key={iso} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={formatDay(iso, locale, ft)}
            onPress={() => {
              if (!on) haptics.tick();
              onChange(iso);
            }}
            style={({ pressed }) => [styles.tile, on && styles.on, pressed && !on && styles.pressed]}>
            <Text style={[styles.wd, on && styles.onText]}>{t.weekday}</Text>
            <Text style={[styles.day, on && styles.onText]}>{t.day}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: -space.lg, flexGrow: 0 },
  row: { gap: 6, paddingHorizontal: space.lg },
  tile: { width: 56, height: 72, borderRadius: 18, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", gap: 1 },
  on: { backgroundColor: colors.ink },
  pressed: { backgroundColor: "#F8F7F5" },
  wd: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 19, color: colors.ink2 },
  day: { fontFamily: fonts.display700, fontSize: 24, lineHeight: 28, letterSpacing: -0.4, color: colors.ink, fontVariant: tabular },
  onText: { color: colors.white },
});
