import { memo, type ReactNode, useEffect } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { Art } from '@/art/shape';
import { type Mood, PIVOT, STORK, storkEye, storkParts } from '@/art/stork';
import { Picture } from './art';

const PARTS = {
  legBack: [storkParts.legBack],
  legFront: [storkParts.legFront],
  body: [storkParts.body],
  beakLower: [storkParts.beakLower],
  beakUpper: [storkParts.beakUpper],
  skull: [storkParts.skull],
  wing: [storkParts.wing],
};
/** Настрій одразу видно з нахилу голови, крила і ноги. */
const STANCE: Record<Mood, { head: number; wing: number; open: number; lift: number }> = {
  ok: { head: 0, wing: 0, open: 0, lift: 0 },
  talk: { head: -3, wing: 0, open: 11, lift: 0 },
  wow: { head: -9, wing: 16, open: 14, lift: 0 },
  happy: { head: -8, wing: 24, open: 12, lift: 0 },
  worry: { head: 9, wing: 0, open: 0, lift: 0 },
  sleep: { head: 24, wing: 0, open: 0, lift: 56 },
};
const SOFT = { damping: 13, stiffness: 160, mass: 0.8 };
const BOUNCE = { damping: 7, stiffness: 220, mass: 0.7 };

type Props = {
  /** Зріст від маківки до землі. */
  size: number;
  mood?: Mood;
  /** Скільки пройдено, у точках. Ноги ступають разом із пальцем. */
  stride?: SharedValue<number>;
  /** Дивиться ліворуч. */
  flip?: boolean;
  /** Річ у дзьобі. Координати як у самого лелеки. */
  held?: readonly Art[];
  /** Щоразу, як число міняється, лелека підстрибує і клацає дзьобом. */
  cheer?: number;
  /** Летить: махає крилом, поки прапорець піднято. */
  fly?: boolean;
  /** Нерухомий: малюнок для картинки, яку зберігають. */
  still?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

const HEIGHT = STORK.ground - 36;
/** Де в малюнку стоять ноги: за цю точку його ставлять на дорогу. */
const FEET = 130;

export const storkSize = (size: number) => {
  const k = size / HEIGHT;
  return { width: STORK.width * k, height: STORK.height * k, feet: (FEET - STORK.x) * k, ground: (STORK.ground - STORK.y) * k, k };
};

/**
 * Лелека на ім'я Клек. Зшитий із клаптів, кожен рухається навколо своєї осі.
 * Стоїть на місці й живе сам: дихає, кліпає. Решту робить, коли є привід.
 */
export const Stork = memo(function Stork({ size, mood = 'ok', stride, flip, held, cheer = 0, fly, still, label, style }: Props) {
  const calm = useReducedMotion() || still;
  const { width, height, k } = storkSize(size);
  const stance = STANCE[mood];
  const head = useSharedValue(stance.head);
  const wing = useSharedValue(stance.wing);
  const open = useSharedValue(stance.open);
  const lift = useSharedValue(stance.lift);
  const hop = useSharedValue(0);

  useEffect(() => {
    const go = (to: number) => (calm ? to : withSpring(to, SOFT));
    head.set(go(stance.head));
    wing.set(go(stance.wing));
    open.set(go(stance.open));
    lift.set(go(stance.lift));
  }, [stance, calm, head, wing, open, lift]);

  useEffect(() => {
    if (!cheer || calm) return;
    hop.set(withSequence(withTiming(-18, { duration: 130 }), withSpring(0, BOUNCE)));
    wing.set(
      withSequence(
        withTiming(58, { duration: 110 }),
        withTiming(10, { duration: 110 }),
        withTiming(48, { duration: 110 }),
        withSpring(stance.wing, SOFT),
      ),
    );
    open.set(
      withSequence(
        ...[12, 0, 12, 0, 12].map((to) => withTiming(to, { duration: 55 })),
        withDelay(60, withTiming(stance.open, { duration: 90 })),
      ),
    );
    // Стрибає лише тоді, коли з'явився новий привід.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cheer]);

  const at = (p: readonly [number, number]) => `${(p[0] - STORK.x) * k}px ${(p[1] - STORK.y) * k}px`;
  const step = (phase: number) => {
    'worklet';
    return stride ? Math.sin(stride.get() / 17 + phase) * 24 : 0;
  };
  const front = useAnimatedStyle(() => ({ transform: [{ rotate: `${step(0)}deg` }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ rotate: `${step(Math.PI) + lift.get()}deg` }] }));
  const nod = useAnimatedStyle(() => ({ transform: [{ rotate: `${head.get() + (stride ? Math.sin(stride.get() / 8.5) * 2.5 : 0)}deg` }] }));
  const flap = useAnimatedStyle(() => ({ transform: [{ rotate: `${wing.get()}deg` }] }));
  const upper = useAnimatedStyle(() => ({ transform: [{ rotate: `${-open.get() * 0.7}deg` }] }));
  const lower = useAnimatedStyle(() => ({ transform: [{ rotate: `${open.get()}deg` }] }));
  const jump = useAnimatedStyle(() => ({
    transform: [{ translateY: (hop.get() - (stride ? Math.abs(Math.sin(stride.get() / 17)) * 3 : 0)) * k * 2 }],
  }));

  const part = (art: readonly Art[]) => <Picture art={art} box={STORK} width={width} height={height} style={StyleSheet.absoluteFill} />;
  const layer = (pivot: readonly [number, number], moving: ReturnType<typeof useAnimatedStyle>, children: ReactNode) => (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: at(pivot) }, moving]}>{children}</Animated.View>
  );

  return (
    <View
      pointerEvents="none"
      {...(label ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}
      style={[{ width, height }, flip && { transform: [{ scaleX: -1 }] }, style]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, jump]}>
        {layer(PIVOT.legBack, back, part(PARTS.legBack))}
        {layer(PIVOT.legFront, front, part(PARTS.legFront))}
        <Animated.View style={[StyleSheet.absoluteFill, !calm && BREATH]}>
          {part(PARTS.body)}
          {layer(
            PIVOT.head,
            nod,
            <>
              {layer(PIVOT.beak, lower, part(PARTS.beakLower))}
              {layer(PIVOT.beak, upper, part(PARTS.beakUpper))}
              {part(PARTS.skull)}
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  { transformOrigin: at(PIVOT.eye) },
                  !calm && mood !== 'sleep' && mood !== 'happy' && BLINK,
                ]}
              >
                {part([storkEye(mood)])}
              </Animated.View>
              {held && part(held)}
            </>,
          )}
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: at(PIVOT.wing) }, fly && !calm && FLAP]}>
            {layer(PIVOT.wing, flap, part(PARTS.wing))}
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
});

/** Дихання і кліпання крутить система: JavaScript у цей час відпочиває. */
const BREATH = {
  animationName: { from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: 1.6 }] } },
  animationDuration: 1500,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
} as const;
const BLINK = {
  animationName: {
    '0%': { transform: [{ scaleY: 1 }] },
    '46%': { transform: [{ scaleY: 1 }] },
    '48%': { transform: [{ scaleY: 0.08 }] },
    '50%': { transform: [{ scaleY: 1 }] },
    '90%': { transform: [{ scaleY: 1 }] },
    '92%': { transform: [{ scaleY: 0.08 }] },
    '94%': { transform: [{ scaleY: 1 }] },
    '100%': { transform: [{ scaleY: 1 }] },
  },
  animationDuration: 6400,
  animationIterationCount: 'infinite',
} as const;
const FLAP = {
  animationName: { from: { transform: [{ rotate: '-12deg' }] }, to: { transform: [{ rotate: '78deg' }] } },
  animationDuration: 260,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
} as const;
