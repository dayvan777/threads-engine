import { memo, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme';

const SIZE = 30;

/** Галочка з двох стібків. Порожнє місце під неї обкреслене пунктиром. */
export const Check = memo(function Check({ on, size = SIZE }: { on: boolean; size?: number }) {
  const { patch, faint } = useTheme();
  const calm = useReducedMotion();
  const first = useSharedValue(on ? 1 : 0);
  const second = useSharedValue(on ? 1 : 0);
  const pop = useSharedValue(1);
  const was = useRef(on);
  useEffect(() => {
    if (was.current === on) return;
    was.current = on;
    if (calm || !on) {
      first.set(on ? 1 : 0);
      second.set(on ? 1 : 0);
      return;
    }
    pop.set(withSequence(withTiming(0.86, { duration: 60 }), withSpring(1, { damping: 7, stiffness: 320, mass: 0.6 })));
    first.set(withDelay(40, withTiming(1, { duration: 90 })));
    second.set(withDelay(130, withTiming(1, { duration: 150 })));
  }, [on, calm, first, second, pop]);
  const k = size / SIZE;
  const box = { width: size, height: size + 3 * k };
  const squeeze = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  // Стібок росте зі свого початку, як нитка за голкою.
  const down = useAnimatedStyle(() => ({ opacity: first.get() > 0 ? 1 : 0, transform: [{ scale: first.get() }] }));
  const up = useAnimatedStyle(() => ({ opacity: second.get() > 0 ? 1 : 0, transform: [{ scale: second.get() }] }));
  const stitch = (d: string, color: string) => (
    <Svg width={size} height={size} viewBox="0 0 30 30">
      <Path d={d} stroke={color} strokeWidth={4.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
  const { face, edge, seam } = patch.blue;
  return (
    <Animated.View aria-hidden pointerEvents="none" style={[box, squeeze]}>
      <Svg width={box.width} height={box.height} viewBox="0 0 30 33">
        {on ? (
          <>
            <Rect y={3} width={30} height={30} rx={9} fill={edge} />
            <Rect width={30} height={30} rx={9} fill={face} />
          </>
        ) : (
          <Rect x={1.2} y={1.2} width={27.6} height={27.6} rx={8} fill="none" stroke={faint} strokeWidth={2.2} strokeDasharray="6 4.6" />
        )}
      </Svg>
      {on && (
        <View style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `${7.5 * k}px ${15.5 * k}px` }, down]}>
            {stitch('M7.5 15.5L12.5 20.5', seam)}
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `${12.5 * k}px ${20.5 * k}px` }, up]}>
            {stitch('M12.5 20.5L22.5 9.5', '#FFFFFF')}
          </Animated.View>
        </View>
      )}
    </Animated.View>
  );
});
