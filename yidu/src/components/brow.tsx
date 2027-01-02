import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { time, useTheme } from '@/theme';
import { Weave } from './weave';

/** Світлий текст на небі означає темне небо, тож і годинник там білий. */
const isLight = (ink: string): boolean => parseInt(ink.slice(1, 3), 16) > 128;

/**
 * Смужка під годинником. Вміст, який гортають угору, ховається за нею, а не проїжджає крізь час і заряд.
 * Поки вгорі кольорове небо, смужка того самого кольору. Колір годинника лишається й під шторкою:
 * за нею видно той самий екран.
 */
export function Brow({ sky }: { sky?: { bg: string; ink: string } | false }) {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const light = sky ? isLight(sky.ink) : theme.dark;
  useEffect(() => {
    if (focused) StatusBar.setStyle(light ? 'light' : 'dark', true);
  }, [focused, light]);
  return (
    <Animated.View
      testID="brow"
      aria-hidden
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: top,
        overflow: 'hidden',
        pointerEvents: 'none',
        backgroundColor: sky ? sky.bg : theme.paper,
        transitionProperty: 'backgroundColor',
        transitionDuration: time.base,
      }}
    >
      {!sky && <Weave />}
    </Animated.View>
  );
}

/** Чи під годинником ще небо: onLayout самому небу, onScroll списку, в якому воно лежить. */
export function useSky() {
  const { top } = useSafeAreaInsets();
  const height = useRef(Infinity);
  const offset = useRef(0);
  const [over, setOver] = useState(true);
  const look = () => setOver(offset.current < height.current - top);
  return {
    over,
    onLayout: (e: LayoutChangeEvent) => {
      height.current = e.nativeEvent.layout.height;
      look();
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = e.nativeEvent.contentOffset.y;
      look();
    },
  };
}
