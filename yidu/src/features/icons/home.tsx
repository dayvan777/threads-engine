import { memo, useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import type { IconKind } from '@/art/app-icon';
import { LAND, TILE } from '@/art/scene';
import { AppIcon, SQUIRCLE } from '@/components/app-icon';
import { Icon, type IconName } from '@/components/icon';
import { Scene } from '@/components/scene';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import type { StyleId } from '@/data/embroidery';
import { clockTime } from '@/lib/uk';
import { useNow } from '@/state/hooks';
import { radius, useTheme } from '@/theme';

/**
 * Розміри примірки. Іконка майже вдвічі більша, ніж на телефоні, щоб роздивитись стібки.
 * На низькому екрані рядка стану немає: іконка і весь вибір мають бути видні разом.
 * `sunk`: наскільки земля схована за нижнім краєм, щоб під іконкою лишалось небо для підпису.
 */
const ROOMY = { tall: 264, size: 112, top: 52, pitch: 168, sunk: 30, klek: 92 };
const TIGHT = { tall: 184, size: 96, top: 14, pitch: 148, sunk: 62, klek: 66 };
/** Де в краєвиді середина екрана: підпис стоїть між тополями на будь-якій ширині. */
const MIDDLE = TILE + 177;

type Props = {
  width: number;
  roomy: boolean;
  kind: IconKind;
  embroidery: StyleId;
  label: string;
  /** Котра це примірка: краєвид від'їжджає, Клек радіє. */
  turn: number;
};

/** Початковий екран зблизька: як ця іконка житиме серед інших. */
export const HomeScreen = memo(function HomeScreen({ width, roomy, kind, embroidery, label, turn }: Props) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const { tall, size, top, pitch, sunk, klek } = roomy ? ROOMY : TIGHT;
  const pop = useSharedValue(1);
  const road = useSharedValue(0);
  useEffect(() => {
    if (!turn || calm) return;
    pop.set(0);
    pop.set(withSpring(1, { damping: 9, stiffness: 190, mass: 0.7 }));
    road.set(withSpring(turn * 90, { damping: 20, stiffness: 60 }));
  }, [turn, calm, pop, road]);
  const land = useAnimatedStyle(() => ({ transform: [{ scale: 0.7 + 0.3 * pop.get() }, { rotate: `${(1 - pop.get()) * -12}deg` }] }));

  const middle = (width - size) / 2;
  /** Сусідній застосунок: вигаданий і тихий, щоб око лишалось на нашій іконці. */
  const neighbour = (icon: IconName, left: number) => (
    <View
      style={{
        position: 'absolute',
        top,
        left,
        width: size,
        height: size,
        borderRadius: size * SQUIRCLE,
        borderCurve: 'continuous',
        backgroundColor: theme.dark ? '#2B4681' : '#A6C5F8',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={size * 0.46} color={theme.dark ? '#93AEE8' : '#5A82C9'} />
    </View>
  );
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Початковий екран телефона, на ньому іконка «${label}»`}
      style={{
        width,
        height: tall,
        borderRadius: 32,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: theme.dark ? '#203768' : '#BCD5FF',
      }}
    >
      <View style={{ position: 'absolute', left: width / 2 - MIDDLE, right: 0, bottom: -sunk, height: LAND }}>
        <Scene colors={theme.scene.go} width={width / 2 + MIDDLE} x={road} bare />
      </View>
      {roomy && <StatusBar />}
      {neighbour('images', middle - pitch)}
      {neighbour('map-trifold', middle + pitch)}
      <View style={{ position: 'absolute', top, left: middle, width: size, alignItems: 'center', gap: 6 }}>
        <Animated.View style={land}>
          <AppIcon size={size} kind={kind} embroidery={embroidery} />
        </Animated.View>
        <T v="smallStrong" maxFontSizeMultiplier={1}>
          Їду
        </T>
      </View>
      <Stork size={klek} cheer={turn} flip style={{ position: 'absolute', right: 10, top: tall - 10 - storkSize(klek).ground }} />
    </View>
  );
});

/** Година, камера, батарея: видно, що це телефон. */
function StatusBar() {
  const theme = useTheme();
  const time = clockTime(useNow(60_000));
  return (
    <View style={{ height: 48, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <T v="strong" maxFontSizeMultiplier={1} style={{ width: 52 }}>
        {time}
      </T>
      <View style={{ width: 96, height: 28, borderRadius: radius.full, backgroundColor: '#000000' }} />
      <View style={{ width: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2 }}>
        <View style={{ width: 26, height: 13, borderRadius: 4, borderWidth: 1.5, borderColor: theme.ink, padding: 1.5 }}>
          <View style={{ width: '72%', height: '100%', borderRadius: 1.5, backgroundColor: theme.ink }} />
        </View>
        <View style={{ width: 2, height: 5, borderRadius: 1, backgroundColor: theme.ink }} />
      </View>
    </View>
  );
}
