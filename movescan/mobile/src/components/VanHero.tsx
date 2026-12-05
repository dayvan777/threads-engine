import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Line, Polygon } from "react-native-svg";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { useReduceMotion } from "~/components/useReduceMotion";
import type { Laderaum } from "~/lib/laderaum";
import { segmentDelays } from "~/lib/laderaum";
import { vanScene, type VanShape } from "~/lib/van";
import { colors, fonts } from "~/theme";

const DROP = 300;
const LIFT = 26;

/**
 * The hero: the suggested vehicle with its walls taken away and the load as cartons, one stack per room in the
 * room's colour, then "x m³ frei" on the empty floor. The smallest room is loaded against the cab and the largest
 * last, next to the free space: on screen the rooms read left to right in the order of the room cards, and the
 * stack end the camera sees in full belongs to the largest room. Several trucks show one truck
 * loaded to the shared level and a "2 ×" badge. The cartons drop in layer by layer, room by room (all landed
 * within 900 ms after `delay`); Reduce Motion or `animate={false}` draws the loaded vehicle at once.
 * VoiceOver reads one sentence with the volume, vehicle, load and free space.
 */
export function VanHero({ model, t, locale, width, maxHeight, pad = 24, animate = true, delay = 0, free = true }: {
  model: Laderaum;
  t: Dict;
  locale: Locale;
  width: number;
  maxHeight?: number;
  pad?: number;
  animate?: boolean;
  delay?: number;
  /** Show the "x m³ frei" tag. */
  free?: boolean;
}) {
  const reduce = useReduceMotion();
  const still = reduce || !animate;
  const scene = useMemo(
    () =>
      vanScene({
        vehicle: model.vehicle,
        capacityM3: model.capacityM3,
        rooms: [...model.segments].reverse().map((s) => ({ room: s.room, m3: s.vol, color: s.color })),
        width,
        maxHeight,
        pad,
      }),
    [model, width, maxHeight, pad],
  );
  const delays = useMemo(() => segmentDelays(scene.groups.length, 70, DROP, 900), [scene.groups.length]);
  const total = (delays[delays.length - 1] ?? 0) + DROP;

  const r = t.app.result;
  const spoken = model.vehicleCount > 1
    ? fmt(r.vehicleCount, { n: model.vehicleCount, vehicle: r.vehiclesSpoken[model.vehicle] })
    : r.vehiclesSpoken[model.vehicle];
  const freeText = fmt(r.free, { v: formatNumber(model.freeM3, locale) });
  const a11y = `${fmt(r.barA11y, { volume: formatNumber(model.volumeM3, locale), vehicle: spoken, p: model.loadPct })}. ${freeText}`;
  const box = { width: scene.width, height: scene.height };
  // The tag scales with the drawing (a van squeezed into a card gets a smaller tag).
  const tagSize = Math.max(12, Math.min(16, scene.height / 15));

  return (
    <View style={box} accessible accessibilityRole="image" accessibilityLabel={a11y}>
      <Layer shapes={scene.back} box={box} />
      {scene.groups.map((g, i) => (
        <Drop key={`${g.room}-${g.layer}`} still={still} delay={delay + delays[i]!}>
          <Layer shapes={g.shapes} box={box} />
        </Drop>
      ))}
      <Layer shapes={scene.front} box={box} />
      {free && scene.free && model.freeM3 > 0 ? (
        <FadeIn still={still} delay={delay + total} style={[styles.tagWrap, { left: scene.free.x - 90, top: scene.free.y - tagSize * 1.5 }]}>
          <View style={[styles.tag, { borderRadius: tagSize * 0.9, paddingHorizontal: tagSize * 0.7, paddingVertical: tagSize * 0.3 }]}>
            <Text style={[styles.tagText, { fontSize: tagSize, lineHeight: tagSize * 1.25 }]} numberOfLines={1}>{freeText}</Text>
          </View>
        </FadeIn>
      ) : null}
      {model.vehicleCount > 1 ? (
        <View style={[styles.badge, { left: scene.cab.x - 28, top: Math.max(0, scene.cab.y - 50) }]}>
          <Text style={styles.badgeText}>{`${model.vehicleCount} ×`}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Layer({ shapes, box }: { shapes: VanShape[]; box: { width: number; height: number } }) {
  return (
    <Svg width={box.width} height={box.height} style={StyleSheet.absoluteFill} accessible={false} pointerEvents="none">
      {shapes.map((s, i) =>
        s.k === "poly" ? (
          <Polygon key={i} points={s.pts.map((p) => `${p[0]},${p[1]}`).join(" ")} fill={s.fill} />
        ) : (
          <Line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={s.stroke} strokeWidth={s.sw} strokeLinecap="round" strokeDasharray={s.dash} />
        ),
      )}
    </Svg>
  );
}

/** One layer of cartons falling the last few points into place. */
function Drop({ still, delay, children }: { still: boolean; delay: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return v.setValue(1);
    Animated.timing(v, { toValue: 1, duration: DROP, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, still, delay]);
  const style = { opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-LIFT, 0] }) }] };
  return <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">{children}</Animated.View>;
}

function FadeIn({ still, delay, style, children }: { still: boolean; delay: number; style: object; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return v.setValue(1);
    Animated.timing(v, { toValue: 1, duration: 200, delay, useNativeDriver: true }).start();
  }, [v, still, delay]);
  return <Animated.View style={[style, { opacity: v }]} pointerEvents="none">{children}</Animated.View>;
}

const styles = StyleSheet.create({
  tagWrap: { position: "absolute", width: 180, alignItems: "center" },
  tag: { backgroundColor: colors.white, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 5 },
  tagText: { fontFamily: fonts.display800, fontSize: 16, lineHeight: 20, color: colors.ink, fontVariant: ["tabular-nums"] },
  badge: { position: "absolute", minWidth: 56, height: 36, borderRadius: 18, paddingHorizontal: 12, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  badgeText: { fontFamily: fonts.display800, fontSize: 18, lineHeight: 22, color: colors.white },
});
