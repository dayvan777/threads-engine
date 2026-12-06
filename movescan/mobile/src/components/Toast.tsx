import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import { colors, fonts, motion, radius, space } from "~/theme";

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
        <Text style={styles.message} numberOfLines={2}>{message}</Text>
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
          <Text style={styles.actionText}>{action}</Text>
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
    backgroundColor: colors.ink,
  },
  message: { flex: 1, fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.white },
  action: { minHeight: 44, justifyContent: "center", paddingHorizontal: space.md },
  /** The light kraft tone: the accent, readable on ink. */
  actionText: { fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: "#E7CBA8" },
});
