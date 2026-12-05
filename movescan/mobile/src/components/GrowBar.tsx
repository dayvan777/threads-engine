import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import { radius } from "~/theme";

/** A bar track whose fill grows from the left once (1.6 s, as the web's ms-bar); static with Reduce Motion. */
export function GrowBar({ children, height = 6, delay = 300, track = true, style }: {
  children: ReactNode; height?: number; delay?: number;
  /** False for a segmented bar whose gaps stay see-through. */
  track?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReduceMotion();
  const grow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) return grow.setValue(1);
    Animated.timing(grow, { toValue: 1, duration: 1600, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [grow, reduce, delay]);

  return (
    <View style={[styles.clip, track && styles.track, { height, borderRadius: radius.pill }, style]} accessible={false}>
      <Animated.View style={[styles.fill, { transform: [{ scaleX: grow }] }]}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  track: { backgroundColor: "rgba(255,255,255,0.08)" },
  fill: { flex: 1, flexDirection: "row", transformOrigin: "left center" },
});
