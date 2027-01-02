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
import type { Art } from '@/art/shape';
import type { Mood } from '@/art/stork';
import type { SceneColors } from '@/theme';
import { ROAD } from './checkpoint';
import { Dash } from './dash';
import { Scene } from './scene';
import { Stork, storkSize } from './stork';

/** Скільки точок дороги Клек минає за секунду. */
const SPEED = 88;
/** Після стількох точок усі пагорби знову стоять так само: коло можна починати спочатку. */
const LAP = TILE * 50;
const FROM = 1780;

type Props = {
  width: number;
  colors: SceneColors;
  /** Клек іде. */
  walking?: boolean;
  mood?: Mood;
  cheer?: number;
  /** Що Клек несе у дзьобі. */
  held?: Art[];
  /** Зріст Клека. */
  size: number;
  /** Скільки пейзажу видно над дорогою. */
  land?: number;
  /** Де Клек стоїть, частка ширини. */
  place?: number;
  /** Без сонця й хмар: у небі вже є що читати. */
  bare?: boolean;
  /** Наскільки пагорби сховано за дорогою, щоб не лізли під текст. */
  dip?: number;
};

/** Дорога під небом, а на ній Клек: стоїть або йде. */
export const Road = memo(function Road({
  width,
  colors,
  walking,
  mood,
  cheer,
  held,
  size,
  land = LAND,
  place = 0.5,
  bare,
  dip = 0,
}: Props) {
  const calm = useReducedMotion();
  // Гніздо й тополі стоять праворуч: зупинка не стирчить із голови Клека.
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
        <Stork size={size} mood={mood} cheer={cheer} stride={walking && !calm ? x : undefined} held={held} />
      </View>
    </View>
  );
});
