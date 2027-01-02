import { memo, useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LAND, TILE } from '@/art/scene';
import { type Art, at, felt } from '@/art/shape';
import type { Mood } from '@/art/stork';
import { THREAD as C } from '@/art/thread';
import { ROAD } from '@/components/checkpoint';
import { Dash } from '@/components/dash';
import { Scene } from '@/components/scene';
import { Stork, storkSize } from '@/components/stork';
import type { SceneColors } from '@/theme';

/** Паперовий квиток із відривним корінцем. Поле 96×60. */
const ticketArt: Art[] = [
  ...felt(
    'M8 0L54 0C54 8 70 8 70 0L88 0C93 0 96 3 96 8L96 52C96 57 93 60 88 60L70 60C70 52 54 52 54 60L8 60C3 60 0 57 0 52L0 8C0 3 3 0 8 0Z',
    {
      fill: C.white,
      edge: C.whiteEdge,
      thick: 4,
      print: [
        { d: 'M62 -2L98 -2L98 62L62 62Z', fill: C.yellow },
        { d: 'M14 20H44', stroke: C.whiteEdge, width: 3, dash: [4, 5], cap: 'butt' },
        { d: 'M10 20A5 5 0 1 0 20 20A5 5 0 1 0 10 20Z', fill: C.blue },
        { d: 'M38 20A5 5 0 1 0 48 20A5 5 0 1 0 38 20Z', fill: C.red },
        { d: 'M12 36H46M12 46H34', stroke: C.whiteEdge, width: 4 },
      ],
    },
  ),
  { d: 'M62 11V50', stroke: C.yellowEdge, width: 2, dash: [4, 4], cap: 'butt' },
];
const TICKET = [at(238, 86, ticketArt, { rotate: 7 })];

/** Скільки точок дороги Клек минає за секунду, і коло, після якого пагорби стоять так само. */
const SPEED = 88;
const LAP = TILE * 50;
const FROM = 1780;

type Props = {
  width: number;
  colors: SceneColors;
  /** Зріст Клека і скільки пейзажу видно над дорогою. */
  size: number;
  land?: number;
  mood?: Mood;
  cheer?: number;
  /** Клек іде. */
  walking?: boolean;
  /** Клек несе квиток у дзьобі. */
  carries?: boolean;
  /** Де стоїть, частка ширини. */
  place?: number;
  /** Без сонця й хмар: у небі вже є що читати. */
  bare?: boolean;
  /** Наскільки пагорби сховано за дорогою, щоб не лізли під текст. */
  dip?: number;
};

/** Дорога під небом, а на ній Клек із квитком. */
export const Way = memo(function Way({
  width,
  colors,
  size,
  land = LAND,
  mood,
  cheer,
  walking,
  carries,
  place = 0.5,
  bare,
  dip = 0,
}: Props) {
  const calm = useReducedMotion();
  const x = useSharedValue(FROM);
  useEffect(() => {
    if (!walking || calm) return;
    x.set(withRepeat(withTiming(FROM + LAP, { duration: (LAP / SPEED) * 1000, easing: Easing.linear }), -1));
    return () => cancelAnimation(x);
  }, [walking, calm, x]);
  const lines = useAnimatedStyle(() => ({ transform: [{ translateX: -(x.get() % 24) }] }));
  const s = storkSize(size);
  return (
    <View aria-hidden pointerEvents="none" style={{ height: land + ROAD }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: ROAD - dip, height: LAND }}>
        <Scene colors={colors} width={width} x={x} bare={bare} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ROAD, backgroundColor: colors.road, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: 0, width: width + 24, bottom: 6 }, lines]}>
          <Dash color={colors.onRoad} opacity={0.3} width={3} dash={[14, 10]} />
        </Animated.View>
      </View>
      <View style={{ position: 'absolute', left: width * place - s.feet, bottom: ROAD - 14 + s.ground - s.height }}>
        <Stork size={size} mood={mood} cheer={cheer} stride={walking && !calm ? x : undefined} held={carries ? TICKET : undefined} />
      </View>
    </View>
  );
});
