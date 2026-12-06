import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { useReduceMotion } from "~/components/useReduceMotion";
import { camera, fonts, motion } from "~/theme";
import { Glass } from "~/ui/Glass";

/** One guidance line at a time on dark glass; a new line cross-fades in 150 ms (instant with Reduce Motion). */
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
    <Glass dark style={styles.pill}>
      <Animated.Text accessibilityLiveRegion="polite" style={[styles.text, { opacity }]}>
        {shown}
      </Animated.Text>
    </Glass>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: "center", maxWidth: "90%", minHeight: 40, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9, justifyContent: "center", overflow: "hidden" },
  text: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 21, color: camera.text, textAlign: "center" },
});
