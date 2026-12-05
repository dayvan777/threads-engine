import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import { camera, motion, radius, space, type } from "~/theme";

/** One guidance line at a time; a new line cross-fades in 150 ms (instant with Reduce Motion). */
export function GuidancePill({ text }: { text: string }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(text);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (text === shown) return;
    if (reduce) return setShown(text);
    const half = motion.fast / 2;
    Animated.timing(opacity, { toValue: 0, duration: half, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return; // a newer line interrupted this fade and will finish it
      setShown(text);
      Animated.timing(opacity, { toValue: 1, duration: half, useNativeDriver: true }).start();
    });
  }, [text, shown, reduce, opacity]);

  return (
    <Animated.Text accessibilityLiveRegion="polite" style={[type.ui, styles.pill, { color: camera.text, opacity }]}>
      {shown}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "center",
    maxWidth: "88%",
    textAlign: "center",
    overflow: "hidden",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radius.lg,
    backgroundColor: camera.panel,
  },
});
