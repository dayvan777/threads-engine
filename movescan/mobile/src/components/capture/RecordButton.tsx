import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import type { CaptureMode } from "~/lib/capture";
import { camera, colors, motion } from "~/theme";

const SIZE = 80;
const INNER = 64;
const STOP = 32;

/**
 * The system shutter: a white ring; video has a red disc that becomes a red rounded square while recording
 * (150 ms, instant with Reduce Motion); photos a white disc.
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

  const size = morph.interpolate({ inputRange: [0, 1], outputRange: [INNER, STOP] });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.ring, pressed && styles.pressed, disabled && styles.disabled]}>
      {mode === "photos" ? (
        <View style={[styles.disc, { backgroundColor: camera.text }]} />
      ) : (
        <Animated.View
          style={{
            width: size,
            height: size,
            borderRadius: morph.interpolate({ inputRange: [0, 1], outputRange: [INNER / 2, 8] }),
            backgroundColor: colors.rec,
          }}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 4, borderColor: camera.text, alignItems: "center", justifyContent: "center" },
  disc: { width: INNER, height: INNER, borderRadius: INNER / 2 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});
