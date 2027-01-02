import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const COVER = 280;
const HOLD = 90;
const CLEAR = 220;

type Point = { nativeEvent?: { pageX?: number; pageY?: number } } | undefined;

/**
 * Кнопка заливає екран своїм кольором, і з-під нього виходить наступний крок.
 * Повертає шар, який треба покласти поверх усього, і функцію, що його запускає.
 */
export function useFlood(): { layer: ReactNode; flood: (color: string, from: Point, then: () => void) => void } {
  const calm = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [drop, setDrop] = useState<{ color: string; x: number; y: number } | null>(null);
  const grow = useSharedValue(0);
  const fade = useSharedValue(1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const reach = Math.hypot(width, height);

  const flood = useCallback(
    (color: string, from: Point, then: () => void) => {
      if (calm) return then();
      const { pageX, pageY } = from?.nativeEvent ?? {};
      // Клавіатура натискає без координат: тоді колір росте знизу посередині.
      setDrop({ color, x: pageX || width / 2, y: pageY || height * 0.85 });
      grow.set(0);
      fade.set(1);
      grow.set(withTiming(1, { duration: COVER, easing: Easing.in(Easing.quad) }));
      fade.set(withDelay(COVER + HOLD, withTiming(0, { duration: CLEAR })));
      timers.current = [setTimeout(then, COVER + 20), setTimeout(() => setDrop(null), COVER + HOLD + CLEAR + 40)];
    },
    [calm, width, height, grow, fade],
  );

  const spread = useAnimatedStyle(() => ({ opacity: fade.get(), transform: [{ scale: grow.get() }] }));
  const layer = drop && (
    <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', zIndex: 10 }]}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: drop.x - reach,
            top: drop.y - reach,
            width: reach * 2,
            height: reach * 2,
            borderRadius: reach,
            backgroundColor: drop.color,
          },
          spread,
        ]}
      />
    </View>
  );
  return { layer, flood };
}
