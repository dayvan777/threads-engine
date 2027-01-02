import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Art } from '@/art/shape';
import { country } from '@/data/countries';
import { haptic } from '@/lib/haptics';
import { dateRange, days, dayMonth } from '@/lib/uk';
import { type StampShow, useOverlay } from '@/state/overlay';
import { time, useLayout, useTheme } from '@/theme';
import { Above } from './above';
import { Picture } from './art';
import { CountryPatch } from './land';
import { Stork } from './stork';
import { TABS } from './tabs';
import { T } from './text';

const PATCH = 216;
/** Колір заливає екран, потім удар, потім промені: виміряно на записах застосунків, у яких це відчувається. */
const FLOOD = 270;
const HIT = 430;
const HOLD = 2600;
const FLY = 340;

/** Дванадцять плоских променів навколо нашивки. */
const RAYS: Art[] = Array.from({ length: 12 }, (_, i) => {
  const at = (deg: number, r: number) =>
    `${(100 + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)} ${(100 + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
  const mid = i * 30 - 90;
  return { d: `M${at(mid - 1.5, 56)}L${at(mid - 5, 98)}L${at(mid + 5, 98)}L${at(mid + 1.5, 56)}Z`, fill: i % 2 ? '#FFFFFF' : '#FFCB3D' };
});

/** Момент, заради якого відмічають кордон: нашивка країни пришивається, а потім лягає у «Паспорт». */
export function StampHost() {
  const show = useOverlay((s) => s.stamp);
  return show ? (
    <Above>
      <Moment key={show.id} show={show} />
    </Above>
  ) : null;
}

function Moment({ show }: { show: StampShow }) {
  const theme = useTheme();
  const c = theme.field.go;
  const still = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height, compact } = useLayout();
  const flood = useSharedValue(still ? 1 : 0);
  const veil = useSharedValue(still ? 0 : 1);
  const scale = useSharedValue(still ? 1 : 2.3);
  const ink = useSharedValue(0);
  const rays = useSharedValue(0);
  const text = useSharedValue(0);
  const fly = useSharedValue(0);
  const closing = useRef(false);

  const tab = TABS.findIndex((t) => t.name === 'passport');
  const to = { x: width * ((tab + 0.5) / TABS.length - 0.5), y: height / 2 - insets.bottom + 40 };
  const lands = compact && !still;
  const inside = show.end === null;

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    text.set(withTiming(0, { duration: time.quick }));
    veil.set(withTiming(0, { duration: lands ? FLY : time.base }));
    if (lands) fly.set(withTiming(1, { duration: FLY, easing: Easing.inOut(Easing.cubic) }));
    else ink.set(withTiming(0, { duration: time.base }));
    setTimeout(
      () => {
        if (lands) haptic.tick();
        useOverlay.setState((s) => (s.stamp?.id === show.id ? { stamp: null } : s));
        show.after?.();
      },
      lands ? FLY : time.base,
    );
  };

  useEffect(() => {
    flood.set(withTiming(1, { duration: FLOOD, easing: Easing.in(Easing.quad) }));
    veil.set(withTiming(1, { duration: time.quick }));
    ink.set(withDelay(still ? 0 : FLOOD, withTiming(1, { duration: still ? time.quick : 60 })));
    if (!still) {
      scale.set(
        withDelay(
          FLOOD,
          withSequence(
            withTiming(0.92, { duration: HIT - FLOOD, easing: Easing.in(Easing.cubic) }),
            withSpring(1, { damping: 9, stiffness: 260, mass: 0.7 }),
          ),
        ),
      );
      rays.set(withDelay(HIT, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })));
    }
    text.set(withDelay(still ? 0 : HIT + 160, withTiming(1, { duration: time.base })));
    const hit = setTimeout(haptic.stamp, still ? 100 : HIT);
    const end = setTimeout(close, HOLD);
    return () => {
      clearTimeout(hit);
      clearTimeout(end);
    };
    // Грає один раз.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const size = Math.hypot(width, height) * 1.05;
  const floodStyle = useAnimatedStyle(() => ({ opacity: veil.get(), transform: [{ scale: Math.max(0.02, flood.get()) }] }));
  const rayStyle = useAnimatedStyle(() => ({
    opacity: rays.get() === 0 ? 0 : 1 - Math.max(0, rays.get() - 0.45) / 0.55,
    transform: [{ scale: 0.5 + rays.get() * 1.25 }],
  }));
  const patchStyle = useAnimatedStyle(() => ({
    opacity: ink.get() * (1 - Math.max(0, fly.get() - 0.7) / 0.3),
    transform: [
      { translateX: to.x * fly.get() },
      { translateY: to.y * fly.get() },
      { scale: scale.get() * (1 - 0.88 * fly.get()) },
      { rotate: '-5deg' },
    ],
  }));
  const textStyle = useAnimatedStyle(() => ({ opacity: text.get(), transform: [{ translateY: (1 - text.get()) * 10 }] }));

  return (
    <View style={{ position: 'absolute', inset: 0, zIndex: 20, overflow: 'hidden' }}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            left: (width - size) / 2,
            top: (height - size) / 2,
            borderRadius: size,
            backgroundColor: c.bg,
          },
          floodStyle,
        ]}
      />
      <Pressable
        accessibilityLabel="Закрити"
        onPress={close}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24 }}
      >
        <View style={{ width: PATCH, height: PATCH * 1.05, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute' }, rayStyle]}>
            <Picture art={RAYS} box={{ x: 0, y: 0, width: 200, height: 200 }} width={PATCH * 1.35} />
          </Animated.View>
          <Animated.View style={patchStyle}>
            <CountryPatch code={show.country} size={PATCH} />
          </Animated.View>
        </View>
        <Animated.View style={[{ gap: 6, alignItems: 'center' }, textStyle]} accessibilityLiveRegion="assertive">
          <T v="h1" color={c.ink} center>
            {inside ? `Вітаємо ${country(show.country).in}!` : 'Виїзд відмічено'}
          </T>
          <T v="strong" color={c.sub} center>
            {inside
              ? `В'їзд ${dayMonth(show.start)}, перший день уже рахується`
              : `${country(show.country).name}, ${dateRange(show.start, show.end!)}, ${days(show.end! - show.start + 1)}`}
          </T>
          {!inside && (
            <T v="small" color={c.sub} center>
              Ще одна смужка на твоєму рушнику
            </T>
          )}
          <Stork size={104} mood="happy" cheer={show.id} style={{ marginTop: 16 }} />
        </Animated.View>
      </Pressable>
    </View>
  );
}
