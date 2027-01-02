import { memo, useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  type CSSAnimationProperties,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { BUS, busArt, carArt, GATE, gateArm, gatePost, HINGE } from '@/art/icons';
import { inBeak } from '@/art/props';
import type { Mode } from '@/domain/changes';
import { LAND } from '@/art/scene';
import type { Mood } from '@/art/stork';
import { useTheme, type Verdict } from '@/theme';
import { Picture } from './art';
import { Dash } from './dash';
import { Scene } from './scene';
import { Stork, storkSize } from './stork';

/** Дорога під пагорбами. */
export const ROAD = 40;
const CAR = 46;
const GAP = 7;
/** Скільки хвилин черги означає ще одну машину на дорозі. */
const EACH = 25;

/** Скільки машин стоїть перед шлагбаумом: черга росте разом із часом, доки вистачає дороги. */
export const inLine = (minutes: number, room: number): number =>
  Math.max(1, Math.min(Math.floor(room / (CAR + GAP)), 1 + Math.floor(minutes / EACH)));

const MOOD: Record<Verdict, Mood> = { go: 'happy', warn: 'ok', stop: 'worry' };

type Props = {
  state: Verdict | 'neutral';
  width: number;
  /** Скільки чекати. Без числа дорога порожня. */
  minutes?: number;
  mode?: Mode;
  /** В Україну: дорога веде ліворуч. */
  back?: boolean;
  /** Скільки пейзажу видно над дорогою. */
  land?: number;
  /** Клек стоїть біля шлагбаума. */
  guard?: boolean;
};

/** Пункт пропуску одним поглядом: шлагбаум, черга перед ним і Клек на посту. */
export const Checkpoint = memo(function Checkpoint({ state, width, minutes, mode = 'bus', back, land = 140, guard = true }: Props) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const verdict = state === 'neutral' ? 'go' : state;
  const scene = theme.scene[verdict];
  const open = state === 'go';
  const right = 78;
  // Гніздо і тополі стоять праворуч, щоб не заходити під текст над пейзажем.
  const parked = useSharedValue(1780);
  const count = minutes === undefined || width === 0 ? 0 : inLine(minutes, width - right - 12);
  const height = land + ROAD;
  if (width === 0) return <View style={{ height }} />;
  return (
    <View aria-hidden pointerEvents="none" style={{ height }}>
      {/* Дорога додому веде ліворуч: Україна на сході. */}
      <View style={[{ flex: 1 }, back && { transform: [{ scaleX: -1 }] }]}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: ROAD, height: LAND }}>
          <Scene colors={scene} width={width} x={parked} bare />
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ROAD, backgroundColor: scene.road }}>
          <Dash
            color={scene.onRoad}
            opacity={0.3}
            width={3}
            dash={[14, 10]}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 6 }}
          />
        </View>
        {guard && (
          <View style={{ position: 'absolute', right: -2, bottom: ROAD - 4, height: storkSize(66).ground }}>
            <Stork
              size={66}
              flip
              mood={MOOD[verdict]}
              cheer={open ? 1 : 0}
              held={state === 'warn' || state === 'stop' ? HELD : undefined}
            />
          </View>
        )}
        <Gate open={open} right={right - 62} />
        {Array.from({ length: count }, (_, i) => (
          <Queued
            key={`${mode}${i}`}
            index={i}
            x={width - right - (i + 1) * (CAR + GAP)}
            mode={mode}
            moving={open && i === 0 && !calm}
            width={width}
          />
        ))}
      </View>
    </View>
  );
});

const HELD = [inBeak.tea];

function Gate({ open, right }: { open: boolean; right: number }) {
  const calm = useReducedMotion();
  const lift = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    lift.set(calm ? Number(open) : withSpring(Number(open), { damping: 10, stiffness: 90 }));
  }, [open, calm, lift]);
  const arm = useAnimatedStyle(() => ({ transform: [{ rotate: `${lift.get() * 66}deg` }] }));
  const { width } = GATE;
  return (
    <View style={{ position: 'absolute', right, bottom: 2, width, height: GATE.height }}>
      <Animated.View style={[{ position: 'absolute', width, height: GATE.height, transformOrigin: `${HINGE[0]}px ${HINGE[1]}px` }, arm]}>
        <Picture art={gateArm} box={GATE} width={width} />
      </Animated.View>
      <Picture art={gatePost} box={GATE} width={width} />
    </View>
  );
}

/** Одна машина в черзі: заїжджає зліва, стає і тихо гуде. Якщо шлагбаум піднято, перша проїжджає. */
function Queued({ index, x, mode, moving, width }: { index: number; x: number; mode: Mode; moving: boolean; width: number }) {
  const calm = useReducedMotion();
  const place = useSharedValue(calm ? x : -CAR - 20 - index * 30);
  useEffect(() => {
    place.set(calm ? x : withDelay(120 + index * 90, withSpring(x, { damping: 17, stiffness: 70, mass: 0.9 })));
  }, [x, calm, index, place]);
  const drive = useAnimatedStyle(() => ({ transform: [{ translateX: place.get() }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, bottom: ROAD - 28 }, drive]}>
      <Animated.View style={moving ? pass(x, width) : !calm && HUM}>
        <Vehicle mode={mode} />
      </Animated.View>
    </Animated.View>
  );
}

/** Чим стоять у черзі. Пішки, значить разом із Клеком. */
export const Vehicle = ({ mode }: { mode: Mode }) =>
  mode === 'foot' ? (
    <View style={{ width: CAR, height: 34, alignItems: 'center' }}>
      <View style={{ position: 'absolute', bottom: storkSize(44).ground - storkSize(44).height + 2 }}>
        <Stork size={44} />
      </View>
    </View>
  ) : (
    <Picture art={mode === 'car' ? carArt : busArt} box={BUS} width={CAR} />
  );

/** Двигун працює на місці. */
export const HUM: CSSAnimationProperties = {
  animationName: { from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: 1 }] } },
  animationDuration: 260,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
};

/** Черги немає: автобус під'їздить, минає шлагбаум і зникає, а за ним наступний. */
const pass = (x: number, width: number): CSSAnimationProperties => ({
  animationName: {
    '0%': { transform: [{ translateX: 0 }] },
    '22%': { transform: [{ translateX: 0 }] },
    '48%': { transform: [{ translateX: width - x + 20 }] },
    '48.01%': { transform: [{ translateX: -x - CAR - 20 }] },
    '78%': { transform: [{ translateX: 0 }] },
    '100%': { transform: [{ translateX: 0 }] },
  },
  animationDuration: 7000,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
});
