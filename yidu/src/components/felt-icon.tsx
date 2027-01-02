import { memo, useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { faded, FELT, type FeltName, ICON } from '@/art/icons';
import { useTheme } from '@/theme';
import { Picture } from './art';

/** Повстяний значок вкладки. Коли її відкрили, підстрибує, а шлагбаум на ньому справді підіймається. */
export const FeltIcon = memo(function FeltIcon({ name, on, size = 32 }: { name: FeltName; on: boolean; size?: number }) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const { still, moving, pivot, swing = 0 } = FELT[name];
  const [a, b] = useMemo(() => {
    if (on) return [still, moving];
    // Сірі відтінки під тон полотна, щоб закриті вкладки не сперечались із відкритою.
    const tint = theme.dark
      ? (l: number) => `hsl(219,20%,${Math.round(30 + l * 42)}%)`
      : (l: number) => `hsl(217,24%,${Math.round(46 + l * 42)}%)`;
    return [faded(still, tint), moving && faded(moving, tint)];
  }, [on, still, moving, theme.dark]);

  const hop = useSharedValue(0);
  const turn = useSharedValue(0);
  const was = useRef(on);
  useEffect(() => {
    if (was.current === on) return;
    was.current = on;
    if (!on || calm) return;
    hop.set(withSequence(withTiming(1, { duration: 110 }), withSpring(0, { damping: 6, stiffness: 260, mass: 0.6 })));
    turn.set(withSequence(withTiming(1, { duration: 170 }), withSpring(0, { damping: 9, stiffness: 120, mass: 0.7 })));
  }, [on, calm, hop, turn]);

  const k = size / ICON.width;
  const jump = useAnimatedStyle(() => ({
    transform: [{ translateY: hop.get() * -6 }, { rotate: `${hop.get() * -7}deg` }, { scale: 1 + hop.get() * 0.08 }],
  }));
  const swung = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * swing}deg` }] }));
  const height = ICON.height * k;
  return (
    <Animated.View aria-hidden pointerEvents="none" style={[{ width: size, height, transformOrigin: 'bottom' }, jump]}>
      <Picture art={a} box={ICON} width={size} height={height} style={StyleSheet.absoluteFill} />
      {b && pivot && (
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `${pivot[0] * k}px ${pivot[1] * k}px` }, swung]}>
          <Picture art={b} box={ICON} width={size} height={height} />
        </Animated.View>
      )}
    </Animated.View>
  );
});
