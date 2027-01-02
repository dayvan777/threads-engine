import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, useTheme } from '@/theme';

/** Місце, де зараз з'явиться картка. Дихає, поки чекаємо; коли рух вимкнено, просто стоїть. */
export function Skeleton({ height, style }: { height: number; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const calm = useReducedMotion();
  // Коротке чекання не показуємо взагалі: блимання гірше за тишу.
  const glow = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (calm) return;
    glow.set(withDelay(120, withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true)));
  }, [calm, glow]);
  const breath = useAnimatedStyle(() => ({ opacity: glow.get() * 0.7 }));
  return (
    <Animated.View
      aria-hidden
      style={[{ height, borderRadius: radius.l, borderCurve: 'continuous', backgroundColor: theme.fillStrong }, breath, style]}
    />
  );
}
