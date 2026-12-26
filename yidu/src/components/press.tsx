import { type ReactNode, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { reveal } from '@/lib/focus';
import { haptic } from '@/lib/haptics';
import { radius, time, useTheme } from '@/theme';
import { useTip } from './tip';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
/** Де малювати контур фокуса, знає CSS у public/index.html. */
const RING_INSIDE = process.env.EXPO_OS === 'web' ? { dataSet: { ring: 'in' } } : null;

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Рядок на всю ширину картки: ледь втискається, темнішає під мишею, контур фокуса тримає всередині. */
  row?: boolean;
  /** Тактильна відповідь; false вимикає. */
  feel?: keyof typeof haptic | false;
  /** Наскільки кнопка «втискається». Великі картки менше, ніж дрібні кнопки. */
  scale?: number;
  /** Підказка для миші й клавіатури, коли на кнопці лише іконка. */
  tip?: string;
  /** Клавіша, яка робить те саме. */
  keys?: string;
};

/** Усе, що натискається: однакова відповідь на дотик, мишу і клавіатуру. */
export function Press({ children, style, row, feel = 'tap', scale = row ? 0.99 : 0.97, onPress, disabled, tip, keys, ...rest }: Props) {
  const theme = useTheme();
  const { on, hide, bubble } = useTip(tip, keys);
  const [down, setDown] = useState(false);
  const [over, setOver] = useState(false);
  return (
    <>
      <AnimatedPressable
        accessibilityRole="button"
        disabled={disabled}
        {...rest}
        {...on}
        {...(row && RING_INSIDE)}
        onFocus={(e) => {
          reveal(e.currentTarget);
          on.onFocus?.(e);
          rest.onFocus?.(e);
        }}
        onPressIn={(e) => {
          hide();
          setDown(true);
          rest.onPressIn?.(e);
        }}
        onPressOut={(e) => {
          setDown(false);
          rest.onPressOut?.(e);
        }}
        onHoverIn={() => setOver(true)}
        onHoverOut={() => setOver(false)}
        onPress={(e) => {
          if (feel) haptic[feel]();
          onPress?.(e);
        }}
        style={[
          { borderRadius: row ? 0 : radius.s, transitionProperty: ['transform', 'opacity'], transitionDuration: time.tap, transitionTimingFunction: 'ease-out' },
          style,
          row && over && { backgroundColor: theme.fill },
          { transform: [{ scale: down ? scale : 1 }], opacity: disabled ? 0.4 : down ? 0.85 : 1 },
        ]}
      >
        {children}
      </AnimatedPressable>
      {bubble}
    </>
  );
}
