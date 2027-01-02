import { memo, useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { cloudArt, hills, LAND, type Layer, sewButton, TILE } from '@/art/scene';
import { type SceneColors, time } from '@/theme';
import { Picture } from './art';

const SUN = 27;
/** На скільки точок сонце опускається, щоб зникнути за дальнім пагорбом. */
const SET = 62;
/** Небо над пагорбами: сонце пружинить угору й не має впертись у край. */
const SKY = LAND + 24;

type Props = {
  colors: SceneColors;
  width: number;
  /** Скільки проїхали, у точках: дальні пагорби пливуть повільніше за ближні. */
  x?: SharedValue<number>;
  /** 1 сонце високо, 0 сіло. */
  sun?: number;
  /** Без хмар і сонця: лише земля. */
  bare?: boolean;
  height?: number;
};

const Land = memo(function Land({ layer, x, speed }: { layer: Layer; x?: SharedValue<number>; speed: number }) {
  const slide = useAnimatedStyle(() => {
    const gone = x ? (x.get() * speed) % TILE : 0;
    return { transform: [{ translateX: -(gone < 0 ? gone + TILE : gone) }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, bottom: 0, width: layer.width, height: LAND }, slide]}>
      <Picture art={layer.kids} box={{ x: 0, y: 0, width: layer.width, height: LAND }} width={layer.width} height={LAND} />
    </Animated.View>
  );
});

/** Краєвид за вікном автобуса. Гортаєш дати, і він їде. */
export const Scene = memo(function Scene({ colors, width, x, sun = 1, bare, height = SKY }: Props) {
  const calm = useReducedMotion();
  const land = useMemo(() => hills(colors, width), [colors, width]);
  const cloud = useMemo(() => cloudArt(colors), [colors]);
  const disc = useMemo(() => sewButton(SUN, { face: colors.sun, edge: colors.sunEdge, hole: colors.sunEdge }), [colors]);
  const up = useSharedValue(sun);
  useEffect(() => {
    up.set(calm ? sun : withSpring(sun, { damping: 16, stiffness: 90 }));
  }, [sun, calm, up]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * SET }, { rotate: `${(1 - up.get()) * -120}deg` }] }));
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: x ? -((x.get() * 0.05) % 220) : 0 }] }));
  return (
    <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, overflow: 'hidden' }}>
      {!bare && (
        <>
          <Animated.View
            style={[{ position: 'absolute', right: width * 0.1, bottom: LAND - SUN * 2 - 6, width: SUN * 2, height: SUN * 2 + 8 }, rise]}
          >
            <Picture art={disc} box={{ x: -SUN, y: -SUN, width: SUN * 2, height: SUN * 2 + 8 }} width={SUN * 2} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', right: width * 0.13, bottom: LAND - 60 }, drift]}>
            <Animated.View style={!calm && DRIFT}>
              <Picture art={cloud} box={{ x: -2, y: -4, width: 126, height: 68 }} width={62} />
            </Animated.View>
          </Animated.View>
        </>
      )}
      <Land layer={land.far} x={x} speed={0.08} />
      <Land layer={land.mid} x={x} speed={0.2} />
      <Land layer={land.near} x={x} speed={0.42} />
    </View>
  );
});

const DRIFT = {
  animationName: { from: { transform: [{ translateX: -22 }] }, to: { transform: [{ translateX: 10 }] } },
  animationDuration: 14000,
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
} as const;

/** Край тканини, вирізаний зубчиками, щоб не сипався. Ним закінчуються кольорові поля. */
export const ZIGZAG = 9;
export const Zigzag = memo(function Zigzag({ color, width, up }: { color: string; width: number; up?: boolean }) {
  const teeth = Math.max(1, Math.round(width / 13));
  const step = width / teeth;
  let d = 'M0 0';
  for (let i = 0; i < teeth; i++) d += `L${((i + 0.5) * step).toFixed(2)} ${ZIGZAG}L${((i + 1) * step).toFixed(2)} 0`;
  return (
    <Animated.View
      aria-hidden
      pointerEvents="none"
      style={{
        height: ZIGZAG,
        marginTop: up ? 0 : -0.5,
        transform: up ? [{ scaleY: -1 }] : undefined,
        transitionProperty: 'opacity',
        transitionDuration: time.base,
      }}
    >
      <Picture art={[{ d: `${d}Z`, fill: color }]} box={{ x: 0, y: 0, width, height: ZIGZAG }} width={width} height={ZIGZAG} />
    </Animated.View>
  );
});
