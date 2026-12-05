import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, View } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import type { Frame } from "~/lib/progress";
import { colors, motion } from "~/theme";

const COLS = 6;
const GAP = 4;
const DIM = 0.25;

/**
 * The scan's frames as a 6-column grid. The first `filled` tiles are at full strength (uploaded, or all of them
 * once analysis runs); the rest are dimmed and light up as their upload finishes (150 ms, instant with Reduce
 * Motion). The frames are the user's own, so the grid is decorative for VoiceOver; the count is said elsewhere.
 */
export function Filmstrip({ frames, filled }: { frames: Frame[]; filled: number }) {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? (width - GAP * (COLS - 1)) / COLS : 0;
  return (
    <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible={false} importantForAccessibility="no-hide-descendants">
      {size > 0 ? frames.map((f, i) => <Tile key={f.n} uri={f.uri} size={size} on={i < filled} />) : null}
    </View>
  );
}

function Tile({ uri, size, on }: { uri: string; size: number; on: boolean }) {
  const reduce = useReduceMotion();
  const opacity = useRef(new Animated.Value(on ? 1 : DIM)).current;
  useEffect(() => {
    if (reduce) return opacity.setValue(on ? 1 : DIM);
    Animated.timing(opacity, { toValue: on ? 1 : DIM, duration: motion.fast, useNativeDriver: true }).start();
  }, [on, reduce, opacity]);
  return (
    <View style={[styles.tile, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  tile: { borderRadius: 8, overflow: "hidden", backgroundColor: colors.mistDeep },
});
