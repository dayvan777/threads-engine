import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { fmt, type Dict } from "@/lib/i18n";
import { useReduceMotion } from "~/components/useReduceMotion";
import { colors, fonts, radius } from "~/theme";

const CYCLE_MS = 1400;
const FADE_MS = 700;
const SWEEP_MS = 2600;
const TAIL = 112;
const LINE = 2;

/**
 * The user's own frames, cross-fading every 1.4 s, under viewfinder corners and (while analysing) a sweeping
 * sand scan band, as on the web. Reduce Motion: one still frame, no band. Without frames (a relaunched scan,
 * or frames not ready yet) the empty card keeps the corners and the band.
 */
export function FrameStage({ frames, scanning, t }: { frames: string[]; scanning: boolean; t: Dict }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(0);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    setShown(0);
    if (frames.length < 2 || reduce) return;
    const id = setInterval(() => setShown((i) => (i + 1) % frames.length), CYCLE_MS);
    return () => clearInterval(id);
  }, [frames.length, reduce]);

  return (
    <View style={styles.stage} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} accessible={false} importantForAccessibility="no-hide-descendants">
      {frames.map((uri, i) => (
        <FadeImage key={uri} uri={uri} visible={i === shown} instant={reduce} />
      ))}
      <View style={styles.dim} />
      {scanning && !reduce && height > 0 ? <ScanBand height={height} /> : null}
      <Corners />
      {frames.length > 0 ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{fmt(t.scan.frameOf, { n: shown + 1, total: frames.length })}</Text>
        </View>
      ) : null}
    </View>
  );
}

function FadeImage({ uri, visible, instant }: { uri: string; visible: boolean; instant: boolean }) {
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current;
  useEffect(() => {
    if (instant) return opacity.setValue(visible ? 1 : 0);
    Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: FADE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
  }, [visible, instant, opacity]);
  return <Animated.Image source={{ uri }} resizeMode="cover" style={[StyleSheet.absoluteFill, { opacity }]} />;
}

/**
 * The web `ms-scanline`, made clearly visible: a 2 px sand line with a glow and a soft sand fade trailing above
 * it, sweeping top to bottom inside the stage. It fades out in the last few percent and in again at the top,
 * so the jump back is never seen. Off under Reduce Motion (the caller does not render it).
 */
function ScanBand({ height }: { height: number }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    // The jump back to the top is an explicit zero-length step: a loop of one timing does not restart on web.
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1, duration: SWEEP_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(p, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [p]);
  // The band's bottom edge (the line) runs from the top of the stage to its bottom.
  const translateY = p.interpolate({ inputRange: [0, 1], outputRange: [-TAIL, height - TAIL - LINE] });
  const opacity = p.interpolate({ inputRange: [0, 0.08, 0.9, 1], outputRange: [0, 1, 1, 0] });
  return (
    <Animated.View pointerEvents="none" style={[styles.band, { opacity, transform: [{ translateY }] }]}>
      <Svg width="100%" height={TAIL}>
        <Defs>
          <LinearGradient id="tail" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.sand} stopOpacity={0} />
            <Stop offset="0.7" stopColor={colors.sand} stopOpacity={0.14} />
            <Stop offset="1" stopColor={colors.sand} stopOpacity={0.38} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={TAIL} fill="url(#tail)" />
      </Svg>
      <View style={styles.line} />
    </Animated.View>
  );
}

function Corners() {
  return (
    <View pointerEvents="none" style={styles.corners}>
      <View style={[styles.corner, styles.tl]} />
      <View style={[styles.corner, styles.tr]} />
      <View style={[styles.corner, styles.bl]} />
      <View style={[styles.corner, styles.br]} />
    </View>
  );
}

const C = 20;
const styles = StyleSheet.create({
  stage: { width: "100%", aspectRatio: 16 / 10, borderRadius: 28, overflow: "hidden", backgroundColor: colors.coal800 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.3)" },
  band: { position: "absolute", left: 0, right: 0, top: 0 },
  line: {
    height: LINE,
    backgroundColor: colors.sand,
    shadowColor: colors.sand,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  corners: { position: "absolute", top: 16, left: 16, right: 16, bottom: 16 },
  corner: { position: "absolute", width: C, height: C, borderColor: "rgba(255,255,255,0.9)" },
  tl: { left: 0, top: 0, borderLeftWidth: 2, borderTopWidth: 2, borderTopLeftRadius: radius.sm },
  tr: { right: 0, top: 0, borderRightWidth: 2, borderTopWidth: 2, borderTopRightRadius: radius.sm },
  bl: { left: 0, bottom: 0, borderLeftWidth: 2, borderBottomWidth: 2, borderBottomLeftRadius: radius.sm },
  br: { right: 0, bottom: 0, borderRightWidth: 2, borderBottomWidth: 2, borderBottomRightRadius: radius.sm },
  chip: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  chipText: { fontFamily: fonts.sans500, fontSize: 12, lineHeight: 16, color: "rgba(255,255,255,0.85)", fontVariant: ["tabular-nums"] },
});

