import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { country } from '@/data/countries';
import { haptic } from '@/lib/haptics';
import { dateRange, days, dayMonth } from '@/lib/uk';
import { type StampShow, useOverlay } from '@/state/overlay';
import { time, useLayout, useTheme } from '@/theme';
import { Above } from './above';
import { Stamp } from './stamp';
import { TABS } from './tabs';
import { T } from './text';

const HOLD = 1700;
const FLY = 340;

/** Момент, коли штамп б'є по паперу, а потім лягає у вкладку «Паспорт». */
export function StampHost() {
  const show = useOverlay((s) => s.stamp);
  return show ? (
    <Above>
      <Slam key={show.id} show={show} />
    </Above>
  ) : null;
}

function Slam({ show }: { show: StampShow }) {
  const theme = useTheme();
  const still = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height, compact } = useLayout();
  const veil = useSharedValue(0);
  const scale = useSharedValue(still ? 1 : 2.1);
  const ink = useSharedValue(0);
  const text = useSharedValue(0);
  const fly = useSharedValue(0);

  const tab = TABS.findIndex((t) => t.name === 'passport');
  const to = { x: width * ((tab + 0.5) / TABS.length - 0.5), y: height / 2 - insets.bottom + 24 };
  const lands = compact && !still;

  useEffect(() => {
    veil.value = withTiming(1, { duration: time.quick });
    ink.value = withDelay(time.tap, withTiming(1, { duration: time.quick }));
    if (!still) scale.value = withDelay(time.tap, withTiming(1, { duration: 200, easing: Easing.in(Easing.cubic) }));
    text.value = withDelay(360, withTiming(1, { duration: time.base }));
    const hit = setTimeout(haptic.stamp, still ? 100 : 290);
    const close = setTimeout(() => {
      text.value = withTiming(0, { duration: time.quick });
      veil.value = withTiming(0, { duration: lands ? FLY : time.base });
      if (lands) fly.value = withTiming(1, { duration: FLY, easing: Easing.inOut(Easing.cubic) });
      else ink.value = withTiming(0, { duration: time.base });
      setTimeout(
        () => {
          if (lands) haptic.tick();
          useOverlay.setState((s) => (s.stamp?.id === show.id ? { stamp: null } : s));
        },
        lands ? FLY : time.base,
      );
    }, HOLD);
    return () => {
      clearTimeout(hit);
      clearTimeout(close);
    };
    // Анімація грає один раз.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  const stampStyle = useAnimatedStyle(() => ({
    opacity: ink.value * (1 - Math.max(0, fly.value - 0.7) / 0.3),
    transform: [
      { translateX: to.x * fly.value },
      { translateY: to.y * fly.value },
      { scale: scale.value * (1 - 0.88 * fly.value) },
      { rotate: '-7deg' },
    ],
  }));
  const textStyle = useAnimatedStyle(() => ({ opacity: text.value }));
  const count = show.end === null ? 1 : show.end - show.start + 1;

  return (
    <Animated.View style={{ position: 'absolute', inset: 0, zIndex: 20 }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: theme.paper }, veilStyle]} />
      <Pressable
        accessibilityLabel="Закрити"
        onPress={() => useOverlay.setState({ stamp: null })}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 36, padding: 24 }}
      >
        <Animated.View style={stampStyle}>
          <Stamp
            seed={`${show.country}${show.start}`}
            code={show.country}
            start={show.start}
            end={show.end}
            count={count}
            transport={show.transport}
            state={show.end === null ? 'now' : 'past'}
            width={280}
            straight
            under={theme.paper}
          />
        </Animated.View>
        <Animated.View style={[{ gap: 4 }, textStyle]} accessibilityLiveRegion="assertive">
          <T v="h1" center>
            {show.end === null ? "В'їзд відмічено" : 'Виїзд відмічено'}
          </T>
          <T color={theme.sub} center>
            {show.end === null
              ? `${country(show.country).name}, ${dayMonth(show.start)}`
              : `${country(show.country).name}, ${dateRange(show.start, show.end)}, ${days(count)}`}
          </T>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
