import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import { colors, motion, radius, space, type } from "~/theme";

/** A bottom toast with one action; fades in 150 ms (instant with Reduce Motion). */
export function Toast({ message, action, onAction, bottom }: { message: string; action: string; onAction: () => void; bottom: number }) {
  const reduce = useReduceMotion();
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return enter.setValue(1);
    Animated.timing(enter, { toValue: 1, duration: motion.fast, useNativeDriver: true }).start();
  }, [enter, reduce]);

  return (
    <Animated.View style={[styles.wrap, { bottom, opacity: enter }]} accessibilityLiveRegion="polite" pointerEvents="box-none">
      <View style={styles.toast}>
        <Text style={[type.ui, styles.message]} numberOfLines={2}>{message}</Text>
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
          <Text style={[type.ui, styles.actionText]}>{action}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: space.lg, right: space.lg },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 52,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.coal700,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  message: { flex: 1, color: colors.text },
  action: { minHeight: 44, justifyContent: "center", paddingHorizontal: space.md },
  actionText: { color: colors.sand },
});
