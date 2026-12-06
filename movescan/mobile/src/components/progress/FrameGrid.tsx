import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Frame } from "~/lib/progress";
import { gridWindow } from "~/lib/progress";
import { colors, fonts, tabular } from "~/theme";
import { SFIcon } from "~/ui/SFIcon";

const COLS = 4;
const GAP = 5;
const TILE_H = 76;

export type TileState = "done" | "current" | "pending" | "plain";

/**
 * The user's own frames, four to a row: uploaded ones with a check, the one going up now outlined, the rest
 * dimmed; past eight, a "+N" tile. Decorative for VoiceOver: the screen says the count in text.
 */
export function FrameGrid({ frames, total, stateOf, current }: {
  frames: Frame[];
  /** All frames of the scan (the previews can be fewer while they are prepared). */
  total: number;
  stateOf: (i: number) => TileState;
  current: number | null;
}) {
  const [width, setWidth] = useState(0);
  const w = width > 0 ? (width - GAP * (COLS - 1)) / COLS : 0;
  const win = gridWindow(total, current);
  const idx = Array.from({ length: win.shown }, (_, k) => win.start + k);
  return (
    <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible={false}
      importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {w > 0
        ? idx.map((i) => {
            const f = frames[i];
            const s = stateOf(i);
            return (
              <View key={i} style={[styles.tile, { width: w }]}>
                {f ? <Image source={{ uri: f.uri }} style={[StyleSheet.absoluteFill, s === "pending" && styles.dim]} contentFit="cover" transition={150} /> : null}
                {s === "done" ? (
                  <View style={styles.ok}>
                    <SFIcon name="checkmark" size={11} color={colors.ink} weight="bold" />
                  </View>
                ) : null}
                {s === "current" ? <View style={styles.outline} /> : null}
              </View>
            );
          })
        : null}
      {w > 0 && win.more > 0 ? (
        <View style={[styles.tile, styles.more, { width: w }]}>
          <Text style={styles.moreText}>{`+${win.more}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP, minHeight: TILE_H },
  tile: { height: TILE_H, borderRadius: 12, overflow: "hidden", backgroundColor: colors.tile },
  dim: { opacity: 0.38 },
  ok: {
    position: "absolute", right: 6, bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white,
    alignItems: "center", justifyContent: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
  },
  outline: { ...StyleSheet.absoluteFill, borderRadius: 12, borderWidth: 3, borderColor: colors.ink },
  more: { alignItems: "center", justifyContent: "center" },
  moreText: { fontFamily: fonts.sans600, fontSize: 15, color: colors.ink2, fontVariant: tabular },
});
