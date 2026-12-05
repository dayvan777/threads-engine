import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReduceMotion } from "~/components/useReduceMotion";
import { colors, motion, radius, space } from "~/theme";

/**
 * Bottom sheet drawn inside the screen (not a Modal), so the screen's close button stays reachable above it.
 * Slides up 250 ms; appears instantly with Reduce Motion.
 */
export function Sheet({ children, dim = true }: { children: ReactNode; dim?: boolean }) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) return enter.setValue(1);
    Animated.timing(enter, { toValue: 1, duration: motion.sheet, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [enter, reduce]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {dim ? <Animated.View style={[styles.backdrop, { opacity: enter }]} /> : null}
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.panel,
          { paddingBottom: insets.bottom + space.lg },
          { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.55)" },
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.coal900,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    paddingHorizontal: space.xxl,
    paddingTop: space.xxl,
    gap: space.lg,
  },
});
