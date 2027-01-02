import { memo, useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { landArt } from '@/art/patch';
import { LAND, TILE } from '@/art/scene';
import { type Art, at, felt } from '@/art/shape';
import type { Mood } from '@/art/stork';
import { THREAD } from '@/art/thread';
import { Picture } from '@/components/art';
import { ROAD } from '@/components/checkpoint';
import { Dash } from '@/components/dash';
import { CountryPatch } from '@/components/land';
import { Scene } from '@/components/scene';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { country, type CountryCode } from '@/data/countries';
import { haptic } from '@/lib/haptics';
import { type SceneColors, time } from '@/theme';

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

/** Дорога, якою Клек іде назад у часі. */
export const Road = memo(function Road({ width, colors, walking, mood, cheer, size, land = LAND, place = 0.5, bare, dip = 0 }: Props) {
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
        <Stork size={size} mood={mood} cheer={cheer} stride={walking && !calm ? x : undefined} />
      </View>
    </View>
  );
});

const SNAP = { x: -4, y: -14, width: 88, height: 122 } as const;
const PAPER = 'M8 0L72 0C77 0 80 3 80 8L80 92C80 97 77 100 72 100L8 100C3 100 0 97 0 92L0 8C0 3 3 0 8 0Z';
const WINDOW = 'M13 8L67 8C70 8 72 10 72 13L72 69C72 72 70 74 67 74L13 74C10 74 8 72 8 69L8 13C8 10 10 8 13 8Z';
const PEG = 'M36 -12L44 -12L45 10L35 10Z';

/** Знімок на мотузці. Із місця, де його зроблено, видно країну. */
const snapArt = (code: CountryCode, sky: string): Art[] => [
  ...felt(PAPER, { fill: THREAD.white, edge: THREAD.whiteEdge, thick: 4 }),
  { d: WINDOW, fill: sky },
  at(13, 12, landArt(code), { scale: 0.54 }),
  { d: 'M22 87L58 87', stroke: THREAD.whiteEdge, width: 4 },
  ...felt(PEG, { fill: THREAD.yellow, edge: THREAD.yellowEdge, thick: 2 }),
];
const SHOWN: { code: CountryCode; sky: string; tilt: number }[] = [
  { code: 'IT', sky: '#CFE2FF', tilt: -5 },
  { code: 'PL', sky: '#FFE1B0', tilt: 3 },
  { code: 'HU', sky: '#CDEFD9', tilt: -2 },
  { code: 'ES', sky: '#FFD3CB', tilt: 5 },
  { code: 'CZ', sky: '#D9DDF8', tilt: -4 },
  { code: 'HR', sky: '#CFE2FF', tilt: 3 },
  { code: 'DE', sky: '#FFE1B0', tilt: -3 },
];

/** Мотузка над дорогою, а на ній сушаться знімки: від кожного видно лише, з якої він країни. */
export function Line({ width, ink, size }: { width: number; ink: string; size: number }) {
  const calm = useReducedMotion();
  const step = size * 1.36;
  const count = Math.max(3, Math.min(SHOWN.length, Math.floor((width - 12) / step)));
  const sag = size * 0.3;
  const from = (width - (count - 1) * step) / 2;
  const drop = (x: number) => 4 * sag * (x / width) * (1 - x / width);
  const rope = useMemo<Art[]>(
    () => [{ d: `M0 2Q${width / 2} ${2 + sag * 2} ${width} 2`, stroke: ink, width: 2.4, dash: [7, 5], opacity: 0.8 }],
    [width, sag, ink],
  );
  return (
    <View style={{ height: sag + (size * SNAP.height) / 80 }}>
      <Picture art={rope} box={{ x: 0, y: 0, width, height: sag + 6 }} width={width} style={{ position: 'absolute', left: 0, top: 0 }} />
      {SHOWN.slice(0, count).map(({ code, sky, tilt }, i) => {
        const x = from + i * step;
        return (
          <Animated.View
            key={code}
            style={[
              {
                position: 'absolute',
                left: x - (size * 44) / 80,
                top: drop(x) - (size * 6) / 80,
                transformOrigin: 'top',
                transform: [{ rotate: `${tilt}deg` }],
              },
              !calm && sway(tilt, i),
            ]}
          >
            <Picture art={snapArt(code, sky)} box={SNAP} width={(size * SNAP.width) / 80} />
          </Animated.View>
        );
      })}
    </View>
  );
}

const sway = (tilt: number, i: number) =>
  ({
    animationName: { from: { transform: [{ rotate: `${tilt - 2.4}deg` }] }, to: { transform: [{ rotate: `${tilt + 2.4}deg` }] } },
    animationDuration: 2100 + i * 230,
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
    animationTimingFunction: 'ease-in-out',
  }) as const;

/** Наскільки підпис ширший за нашивку. */
export const SIDE = 14;

/** Знайшлась країна: з неба падає її нашивка. */
export function Falling({ code, size, ink }: { code: CountryCode; size: number; ink: string }) {
  const calm = useReducedMotion();
  const p = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (!calm) p.set(withSpring(1, { damping: 10, stiffness: 110, mass: 0.9 }));
    const timer = setTimeout(haptic.tap, calm ? 0 : 260);
    return () => clearTimeout(timer);
  }, [calm, p]);
  const fall = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.get() * 4),
    transform: [{ translateY: (p.get() - 1) * 320 }, { rotate: `${(1 - p.get()) * -42}deg` }],
  }));
  return (
    <Animated.View style={[{ width: size + SIDE, alignItems: 'center', gap: 4 }, fall]}>
      <CountryPatch code={code} size={size} />
      <T v="metaStrong" color={ink} center numberOfLines={1}>
        {country(code).name}
      </T>
    </Animated.View>
  );
}

const NEEDLE: Art[] = [
  { d: 'M2 9L30 9', stroke: '#8FA0BC', width: 3.4 },
  { d: 'M2 8.4L30 8.4', stroke: '#FFFFFF', width: 1.8 },
  { d: 'M24.5 8.6H28', stroke: '#53617A', width: 1.4 },
];
const STITCH = 9;

/** Скільки часу вже переглянуто: Клек іде, а нитка лягає стібок за стібком. */
export function Thread({ done, width, ink, faint }: { done: number; width: number; ink: string; faint: string }) {
  const count = Math.max(1, Math.floor(width / STITCH));
  const sewn = Math.round(done * count);
  return (
    <View aria-hidden style={{ height: 18, width, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: count }, (_, i) => (
          <View
            key={i}
            style={{
              width: STITCH - 2.5,
              marginRight: 2.5,
              height: 4,
              borderRadius: 2,
              backgroundColor: i < sewn ? ink : faint,
              transform: [{ rotate: '-14deg' }],
            }}
          />
        ))}
      </View>
      <Animated.View
        style={{
          position: 'absolute',
          left: -2,
          top: 0,
          transform: [{ translateX: Math.min(sewn * STITCH, width - 24) }, { rotate: sewn % 2 ? '-10deg' : '6deg' }],
          transitionProperty: 'transform',
          transitionDuration: time.quick,
        }}
      >
        <Picture art={NEEDLE} box={{ x: 0, y: 0, width: 32, height: 18 }} width={32} />
      </Animated.View>
    </View>
  );
}
