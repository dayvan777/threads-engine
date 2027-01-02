import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import type { Mood } from '@/art/stork';
import { radius, useTheme } from '@/theme';
import { useCloth } from './card';
import { Stork } from './stork';
import { T } from './text';

/** Клек визирає збоку: голова, шия і дзьоб. */
export function Peek({ size = 68, mood, cheer }: { size?: number; mood?: Mood; cheer?: number }) {
  const k = size / 72;
  return (
    <View aria-hidden pointerEvents="none" style={{ width: size, height: 75 * k, overflow: 'hidden' }}>
      <Stork size={132 * k} mood={mood} cheer={cheer} style={{ position: 'absolute', left: -60 * k, top: 0 }} />
    </View>
  );
}

type Props = {
  children: ReactNode;
  mood?: Mood;
  /** Щоразу, як число міняється, Клек підстрибує. */
  cheer?: number;
  trail?: ReactNode;
  /** Читати вголос, коли слова міняються. */
  live?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Клек щось каже: питання, порада, застереження. */
export function Says({ children, mood = 'talk', cheer, trail, live, style }: Props) {
  const theme = useTheme();
  const cloth = useCloth();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'flex-end' }, style]}>
      <Peek mood={mood} cheer={cheer} />
      {/* Репліка заходить на кінчик дзьоба: Клек визирає з-за неї. */}
      <View
        style={[
          cloth,
          {
            flex: 1,
            marginLeft: -3,
            borderRadius: radius.l,
            borderBottomLeftRadius: 5,
            minHeight: 60,
            paddingLeft: 16,
            paddingRight: trail ? 8 : 16,
            paddingVertical: trail ? 6 : 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          },
        ]}
      >
        <View style={{ flex: 1 }} accessibilityLiveRegion={live ? 'polite' : undefined}>
          {typeof children === 'string' ? (
            <T v="strong" color={theme.ink}>
              {children}
            </T>
          ) : (
            children
          )}
        </View>
        {trail}
      </View>
    </View>
  );
}
