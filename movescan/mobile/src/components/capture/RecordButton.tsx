import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import type { CaptureMode } from "~/lib/capture";
import { colors, motion } from "~/theme";

const SIZE = 72;
const INNER = 58;
const STOP = 24;

/**
 * Video: cream ring with a sand disc; while recording a coal rounded square grows out of a circle (150 ms).
 * Photos: a plain cream shutter.
 */
export function RecordButton({ mode, recording, label, disabled, onPress }: {
  mode: CaptureMode;
  recording: boolean;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const reduce = useReduceMotion();
  const morph = useRef(new Animated.Value(recording ? 1 : 0)).current;

  useEffect(() => {
    const to = recording ? 1 : 0;
    if (reduce) return morph.setValue(to);
    Animated.timing(morph, { toValue: to, duration: motion.fast, useNativeDriver: false }).start();
  }, [recording, reduce, morph]);

  const stopSize = morph.interpolate({ inputRange: [0, 1], outputRange: [INNER, STOP] });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.ring, pressed && styles.pressed]}>
      <View style={[styles.inner, { backgroundColor: mode === "photos" ? colors.cream : colors.sand }]}>
        {mode === "video" ? (
          <Animated.View
            style={{
              width: stopSize,
              height: stopSize,
              borderRadius: morph.interpolate({ inputRange: [0, 1], outputRange: [INNER / 2, 6] }),
              opacity: morph,
              backgroundColor: colors.coal950,
            }}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 4,
    borderColor: colors.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: { width: INNER, height: INNER, borderRadius: INNER / 2, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.8 },
});
