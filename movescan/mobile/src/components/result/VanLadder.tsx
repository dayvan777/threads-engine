import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { useReduceMotion } from "~/components/useReduceMotion";
import type { Ladder } from "~/lib/ladder";
import { colors, fonts, space } from "~/theme";

const MARK = 12;

/**
 * "Welches Fahrzeug?": car, van and truck as stops on one scale from 0 to a truck's load space, the scan's m³ as
 * a sand marker on it (it slides in over 250 ms, Reduce Motion: in place). The chosen vehicle is cream, the
 * others muted, and a full sentence says what it means.
 */
export function VanLadder({ model, volumeM3, t, locale, delay = 0 }: { model: Ladder; volumeM3: number; t: Dict; locale: Locale; delay?: number }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const slide = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const r = t.app.result;

  useEffect(() => {
    if (reduce) return slide.setValue(1);
    Animated.timing(slide, { toValue: 1, duration: 250, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [slide, reduce, delay]);

  const x = model.marker * width;
  const sentence = fmt(r.ladder[model.sentence], { n: model.count });

  return (
    <View>
      <View style={styles.scale} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityLabel={sentence}>
        <View style={styles.track} />
        <View style={[styles.reach, { width: x }]} />
        {width > 0
          ? model.stops.map((s, i) => {
              const on = s.vehicle === model.chosen;
              const at = s.at * width;
              const align = i === 0 ? "flex-start" : i === model.stops.length - 1 ? "flex-end" : "center";
              const labelLeft = i === 0 ? Math.max(0, at - 2) : i === model.stops.length - 1 ? at - 120 : at - 60;
              return (
                <View key={s.vehicle}>
                  <View style={[styles.tick, { left: at - 1 }, on && styles.tickOn]} />
                  <View style={[styles.stopLabel, { left: labelLeft, alignItems: align }]}>
                    <Text style={[styles.stopName, on && styles.on]} numberOfLines={1}>{r.ladderStops[s.vehicle]}</Text>
                    <Text style={[styles.stopCap, on && styles.capOn]}>{formatNumber(s.capM3, locale)} m³</Text>
                  </View>
                </View>
              );
            })
          : null}
        {width > 0 ? (
          <Animated.View
            style={[
              styles.marker,
              { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, x - MARK / 2] }) }] },
            ]}
          >
            <View style={styles.dot} />
          </Animated.View>
        ) : null}
        {width > 0 ? (
          <Animated.View
            style={[
              styles.valueWrap,
              { opacity: slide, left: Math.min(Math.max(0, x - 40), width - 80) },
            ]}
          >
            <Text style={styles.value}>{formatNumber(volumeM3, locale)} m³</Text>
          </Animated.View>
        ) : null}
      </View>
      <Text style={styles.sentence}>{sentence}</Text>
    </View>
  );
}

const TRACK_Y = 30;
const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  scale: { height: 92, position: "relative" },
  track: { position: "absolute", left: 0, right: 0, top: TRACK_Y, height: 2, borderRadius: 1, backgroundColor: "rgba(255,255,255,0.14)" },
  reach: { position: "absolute", left: 0, top: TRACK_Y, height: 2, borderRadius: 1, backgroundColor: colors.sand },
  tick: { position: "absolute", top: TRACK_Y - 6, width: 2, height: 14, borderRadius: 1, backgroundColor: "rgba(255,255,255,0.3)" },
  tickOn: { backgroundColor: colors.cream },
  stopLabel: { position: "absolute", top: TRACK_Y + 16, width: 120 },
  stopName: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: "rgba(255,255,255,0.45)" },
  on: { fontFamily: fonts.sans500, color: colors.cream },
  stopCap: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 17, color: "rgba(255,255,255,0.35)", ...tabular },
  capOn: { color: colors.soft },
  marker: { position: "absolute", left: 0, top: TRACK_Y + 1 - MARK / 2 },
  dot: { width: MARK, height: MARK, borderRadius: MARK / 2, backgroundColor: colors.sand, borderWidth: 2, borderColor: colors.coal950 },
  valueWrap: { position: "absolute", top: 0, width: 80, alignItems: "center" },
  value: { fontFamily: fonts.sans500, fontSize: 13, lineHeight: 17, color: colors.sand, ...tabular },
  sentence: { marginTop: space.xs, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.soft },
});
