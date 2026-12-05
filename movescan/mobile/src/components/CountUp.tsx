import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Text, type StyleProp, type TextStyle } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { formatNumber } from "@/lib/i18n";
import { useReduceMotion } from "~/components/useReduceMotion";

/**
 * Counts a real number up from 0 once (ease-out); shows the final value at once with Reduce Motion.
 * Use tabular figures in `style`, so the width does not jump while it counts.
 */
export function CountUp({ value, locale, digits = 1, duration = 600, delay = 0, style }: {
  value: number; locale: Locale; digits?: number; duration?: number; delay?: number; style?: StyleProp<TextStyle>;
}) {
  const reduce = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(value);
  const ran = useRef(false);

  useEffect(() => {
    if (reduce || ran.current) return setShown(value);
    ran.current = true;
    setShown(0);
    const id = progress.addListener(({ value: p }) => setShown(value * p));
    Animated.timing(progress, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() =>
      setShown(value),
    );
    return () => progress.removeListener(id);
  }, [value, reduce, duration, delay, progress]);

  return <Text style={style}>{formatNumber(shown, locale, digits)}</Text>;
}
