import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { rise } from '@/theme/motion';
import { radius } from '@/theme';
import { T } from './text';

/** Слова Клека. Хмаринка завжди біла: вона стоїть на кольоровому небі. */
export function Bubble({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View key={String(children)} entering={rise} style={style}>
      <View
        style={{
          alignSelf: 'flex-start',
          backgroundColor: '#FFFFFF',
          borderRadius: radius.m,
          borderCurve: 'continuous',
          paddingHorizontal: 12,
          paddingVertical: 8,
          boxShadow: '0px 3px 0px rgba(15,24,45,0.24)',
        }}
      >
        <T v="smallStrong" color="#161F30">
          {children}
        </T>
      </View>
      <View
        aria-hidden
        style={{
          position: 'absolute',
          left: 58,
          bottom: -4,
          width: 12,
          height: 12,
          borderRadius: 3,
          backgroundColor: '#FFFFFF',
          transform: [{ rotate: '45deg' }],
        }}
      />
    </Animated.View>
  );
}
