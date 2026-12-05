import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { Icon } from "~/components/Icon";
import { useReduceMotion } from "~/components/useReduceMotion";
import { colors, radius, space, type } from "~/theme";

/** The analysing steps: done = sand check, active = spinner on a raised row, pending = dim ring (Cal AI, RockIn). */
export function StepList({ steps, step }: { steps: readonly string[]; step: number }) {
  return (
    <View style={styles.list}>
      {steps.map((s, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <View
            key={s}
            style={[styles.row, active && styles.rowActive]}
            accessible
            accessibilityState={{ checked: done, busy: active }}
          >
            {done ? (
              <View style={styles.check}>
                <Icon name="check" size={14} color={colors.black} strokeWidth={2.5} />
              </View>
            ) : active ? (
              <Spinner />
            ) : (
              <View style={styles.ring} />
            )}
            <Text style={[type.body, styles.text, !done && !active && styles.pending]}>{s}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** A sand ring with an open quarter, turning once a second; still with Reduce Motion. */
function Spinner() {
  const reduce = useReduceMotion();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [turn, reduce]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return <Animated.View style={[styles.ring, styles.spinner, { transform: [{ rotate }] }]} />;
}

const DOT = 20;
const styles = StyleSheet.create({
  list: { gap: space.xs },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 44, paddingHorizontal: space.lg, borderRadius: radius.lg },
  rowActive: { backgroundColor: colors.coal800 },
  text: { flex: 1, fontSize: 16 },
  pending: { color: "rgba(255,255,255,0.4)" },
  check: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  ring: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2, borderColor: "rgba(255,255,255,0.15)" },
  spinner: { borderColor: colors.sand, borderTopColor: "transparent" },
});
