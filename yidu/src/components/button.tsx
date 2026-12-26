import { type ComponentProps, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, type StyleProp, View, type ViewStyle } from 'react-native';
import { useDragScroll } from '@/lib/drag-scroll';
import { HIT, radius, RING, useLayout, useTheme } from '@/theme';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { T } from './text';

const WEB = process.env.EXPO_OS === 'web';

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  /** primary: одна головна дія на екрані. */
  kind?: 'primary' | 'secondary' | 'plain' | 'danger';
  size?: 'm' | 's';
  /** Кольори для кнопки на кольоровому полі. */
  on?: { solid: string; onSolid: string; chip: string; ink: string };
  style?: StyleProp<ViewStyle>;
  feel?: ComponentProps<typeof Press>['feel'];
  accessibilityHint?: string;
  disabled?: boolean;
};

export function Button({ label, onPress, icon, kind = 'primary', size = 'm', on, style, ...rest }: ButtonProps) {
  const theme = useTheme();
  const solid = kind === 'primary';
  const bg = solid ? (on?.solid ?? theme.ink) : kind === 'plain' ? 'transparent' : (on?.chip ?? theme.fill);
  const fg = solid ? (on?.onSolid ?? theme.card) : kind === 'danger' ? theme.text.stop : (on?.ink ?? theme.ink);
  return (
    <Press
      {...rest}
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        {
          minHeight: size === 'm' ? 52 : HIT,
          paddingVertical: size === 'm' ? 14 : 10,
          paddingHorizontal: size === 'm' ? 22 : 16,
          borderRadius: radius.full,
          backgroundColor: bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={20} color={fg} />}
      <T v={size === 'm' ? 'strong' : 'smallStrong'} color={fg} center style={{ flexShrink: 1 }}>
        {label}
      </T>
    </Press>
  );
}

/** Квадратна кнопка-іконка: назва обов'язкова, на вебі вона ж підказка. */
export function IconButton({
  icon,
  label,
  onPress,
  color,
  bg,
  size = HIT,
  iconSize = 22,
  style,
  ...rest
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  bg?: string;
  size?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  feel?: ComponentProps<typeof Press>['feel'];
  /** Клавіша, яка робить те саме: стоїть у підказці. */
  keys?: string;
}) {
  const theme = useTheme();
  return (
    <Press
      {...rest}
      tip={label}
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={size < HIT ? (HIT - size) / 2 : undefined}
      scale={0.92}
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg ?? theme.fill,
        },
        style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={color} />
    </Press>
  );
}

/** Вибір з кількох варіантів: країна, людина, транспорт. */
export function Chip({
  label,
  selected,
  onPress,
  icon,
  multi,
  opens,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Можна вибрати кілька. */
  multi?: boolean;
  /** Не варіант, а кнопка, яка розгортає ще вибір. */
  opens?: boolean;
}) {
  const theme = useTheme();
  const fg = selected ? theme.card : theme.ink;
  return (
    <Press
      onPress={onPress}
      feel="tick"
      accessibilityRole={opens ? 'button' : multi ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      {...(opens ? { 'aria-expanded': selected } : { 'aria-checked': selected })}
      style={{
        minHeight: HIT,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: selected ? theme.ink : theme.line,
        backgroundColor: selected ? theme.ink : theme.card,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {icon && <Icon name={icon} size={18} color={fg} />}
      <T v="smallStrong" color={fg}>
        {label}
      </T>
      {multi && selected && <Icon name="check" size={16} color={fg} />}
    </Press>
  );
}

/** Рядок фішок, який переноситься. */
export function Chips({ children, label, multi }: { children: React.ReactNode; label: string; multi?: boolean }) {
  return (
    <View role={multi ? 'group' : 'radiogroup'} accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {children}
    </View>
  );
}

/** Фішки в один рядок до країв екрана, гортаються вбік. `lead`: інший перемикач у тому ж рядку. */
export function ChipRow({ children, label, lead }: { children: React.ReactNode; label: string; lead?: React.ReactNode }) {
  const { gutter } = useLayout();
  const ref = useRef<ScrollViewInstance>(null);
  useDragScroll(ref);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[{ marginHorizontal: -gutter, marginVertical: -RING, flexGrow: 0 }, WEB && ({ scrollPaddingLeft: gutter, scrollPaddingRight: gutter } as object)]}
      contentContainerStyle={{ gap: 16, paddingHorizontal: gutter, paddingVertical: RING, alignItems: 'center' }}
    >
      {lead}
      <View role="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 8 }}>
        {children}
      </View>
    </ScrollView>
  );
}
