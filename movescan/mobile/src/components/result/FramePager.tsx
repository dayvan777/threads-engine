import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { fmt, type Dict } from "@/lib/i18n";
import type { Frame } from "~/lib/progress";
import { colors, fonts, radius, space } from "~/theme";

const INSET = 12;

/**
 * The user's own keyframes, 4:3 with rounded corners, paged sideways. Each says which of the scan's frames it is
 * ("Bild 3 von 24"); there is no frame-to-room mapping, so no room pill and no pins.
 */
export function FramePager({ frames, total, t }: { frames: Frame[]; total: number; t: Dict }) {
  const { width } = useWindowDimensions();
  const w = width - INSET * 2;
  return (
    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} decelerationRate="fast" style={styles.pager}>
      {frames.map((f) => {
        const label = fmt(t.app.result.frameOf, { n: f.n, total: Math.max(total, f.n) });
        return (
          <View key={f.n} style={[styles.page, { width }]}>
            <View style={[styles.frame, { width: w, height: (w * 3) / 4 }]}>
              <Image source={{ uri: f.uri }} resizeMode="cover" style={StyleSheet.absoluteFill} accessibilityLabel={label} />
              <View style={styles.pill}>
                <Text style={styles.pillText}>{label}</Text>
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pager: { flexGrow: 0 },
  page: { paddingHorizontal: INSET },
  frame: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.coal800 },
  pill: {
    position: "absolute",
    left: space.md,
    bottom: space.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.scrim,
  },
  pillText: { fontFamily: fonts.sans500, fontSize: 13, lineHeight: 17, color: colors.cream, fontVariant: ["tabular-nums"] },
});
