import { Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { fmt, type Dict } from "@/lib/i18n";
import { BrandMark } from "~/components/BrandMark";
import { colors, fonts, radius, space } from "~/theme";

/**
 * The user's room on top of the result, as the web Result header: a 4:3 frame from the scan under a dark
 * top-and-bottom gradient (so the status bar and logo stay readable), with the logo and a "{n} Bilder analysiert" chip.
 */
export function ResultPhoto({ uri, frameCount, t }: { uri: string; frameCount: number; t: Dict }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.photo}>
      <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} accessible={false} />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" accessible={false}>
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
            <Stop offset="0.5" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.3} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#shade)" />
      </Svg>
      <View style={[styles.brand, { top: insets.top }]}>
        <BrandMark label={t.brand} />
      </View>
      {frameCount > 0 ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{fmt(t.result.frames, { n: frameCount })}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: "100%", aspectRatio: 4 / 3, backgroundColor: colors.coal800 },
  brand: { position: "absolute", left: space.xl, right: space.xl, height: 48, justifyContent: "center" },
  chip: {
    position: "absolute",
    left: space.xl,
    bottom: 36,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  chipText: { fontFamily: fonts.sans500, fontSize: 12, lineHeight: 16, color: "rgba(255,255,255,0.85)", fontVariant: ["tabular-nums"] },
});
