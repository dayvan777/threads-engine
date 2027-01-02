import { type ReactNode, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { reveal } from '@/lib/focus';
import { haptic } from '@/lib/haptics';
import { EDGE, type PatchColors, radius, time, useTheme } from '@/theme';
import { Seam } from './seam';
import { useTip } from './tip';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
/** Де малювати контур фокуса, знає CSS у public/index.html. */
const RING_INSIDE = process.env.EXPO_OS === 'web' ? { dataSet: { ring: 'in' } } : null;
/** Відпущена кнопка підстрибує трохи вище за своє місце і сідає назад. */
const SPRING = cubicBezier(0.3, 1.9, 0.5, 1);
const PUSH = cubicBezier(0.2, 0, 0.4, 1);

export type PatchLook = Omit<PatchColors, 'ink'> & {
  radius: number;
  /** Товщина знизу. Дрібним клаптям вистачає трьох точок. */
  thick?: number;
  /** Без шва: великі картки, де нитка сперечалася б із вмістом. */
  plain?: boolean;
  /** Відстань шва від краю. */
  inset?: number;
};

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  /** Де кнопка стоїть і скільки місця займає. Без `patch` це і весь її вигляд. */
  style?: StyleProp<ViewStyle>;
  /** Зшита кнопка: клапоть із товщиною, який втискається. */
  patch?: PatchLook;
  /** Вигляд лицьового боку клаптя: відступи, напрям, висота. */
  face?: StyleProp<ViewStyle>;
  /** Рядок на всю ширину картки: ледь втискається, темнішає під мишею, контур фокуса тримає всередині. */
  row?: boolean;
  /** Чим рядок темнішає під мишею, коли лежить не на картці, а скажімо на полотні рушника. */
  shade?: string;
  /** Тактильна відповідь; false вимикає. */
  feel?: keyof typeof haptic | false;
  /** Наскільки кнопка «втискається», якщо вона не клапоть. */
  scale?: number;
  /** Підказка для миші й клавіатури, коли на кнопці лише іконка. */
  tip?: string;
  /** Клавіша, яка робить те саме. */
  keys?: string;
};

/** Усе, що натискається: однакова відповідь на дотик, мишу і клавіатуру. */
export function Press({
  children,
  style,
  patch,
  face,
  row,
  shade,
  feel = 'tap',
  scale = row ? 0.99 : 0.97,
  onPress,
  disabled,
  tip,
  keys,
  ...rest
}: Props) {
  const theme = useTheme();
  const { on, hide, bubble } = useTip(tip, keys);
  const [down, setDown] = useState(false);
  const [over, setOver] = useState(false);
  const thick = patch ? (patch.thick ?? EDGE) : 0;
  // Втиснутий клапоть лишає одну точку товщини, щоб не зливався з тлом. Під мишею трохи підіймається назустріч.
  const drop = down ? thick - 1 : over && !disabled ? -1 : 0;
  const settle = { transitionDuration: down ? time.tap * 0.6 : time.base, transitionTimingFunction: down ? PUSH : SPRING } as const;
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
        style={
          patch
            ? [{ borderRadius: patch.radius }, style, { opacity: disabled ? 0.45 : 1 }]
            : [
                {
                  borderRadius: row ? 0 : radius.s,
                  transitionProperty: ['transform', 'opacity'],
                  transitionDuration: time.tap,
                  transitionTimingFunction: 'ease-out',
                },
                style,
                row && over && { backgroundColor: shade ?? theme.fill },
                { transform: [{ scale: down ? scale : 1 }], opacity: disabled ? 0.4 : down ? 0.85 : 1 },
              ]
        }
      >
        {patch ? (
          <>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: thick,
                bottom: 0,
                borderRadius: patch.radius,
                borderCurve: 'continuous',
                backgroundColor: patch.edge,
              }}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                { flexGrow: 1, marginBottom: thick, borderRadius: patch.radius, borderCurve: 'continuous', backgroundColor: patch.face },
                face,
                { transitionProperty: ['transform', 'backgroundColor'], ...settle, transform: [{ translateY: drop }] },
              ]}
            >
              {children}
              {!patch.plain && <Seam color={patch.seam} radius={patch.radius} inset={patch.inset} />}
            </Animated.View>
          </>
        ) : (
          children
        )}
      </AnimatedPressable>
      {bubble}
    </>
  );
}
