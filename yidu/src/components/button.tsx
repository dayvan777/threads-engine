import { type ComponentProps, createContext, type ReactNode, use, useCallback, useEffect, useRef } from 'react';
import { type GestureResponderEvent, ScrollView, type ScrollViewInstance, type StyleProp, View, type ViewStyle } from 'react-native';
import { useDragScroll } from '@/lib/drag-scroll';
import { type FieldColors, HIT, type PatchColors, radius, RING, type Theme, useLayout, useTheme } from '@/theme';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { T } from './text';

const WEB = process.env.EXPO_OS === 'web';

type Kind = 'primary' | 'secondary' | 'plain' | 'danger' | 'go';
type Sewn = Exclude<Kind, 'plain'>;

type ButtonProps = {
  label: string;
  onPress: (event?: GestureResponderEvent) => void;
  icon?: IconName;
  /** primary: одна головна дія на екрані. go: рушаємо, жовта. danger: стирає. plain: лише текст. */
  kind?: Kind;
  size?: 'm' | 's';
  /** Кольори для кнопки на кольоровому полі. */
  on?: FieldColors;
  style?: StyleProp<ViewStyle>;
  feel?: ComponentProps<typeof Press>['feel'];
  accessibilityHint?: string;
  disabled?: boolean;
};

/** Клапоть для кнопки: на папері свої нитки, на полі відповіді нитки цього поля. */
export function patchOf(theme: Theme, kind: Sewn, on?: FieldColors): PatchColors {
  if (on && (kind === 'primary' || kind === 'go')) return { face: on.solid, edge: on.solidEdge, seam: on.onSolid, ink: on.onSolid };
  if (on) return { face: on.chip, edge: on.chipEdge, seam: on.ink, ink: on.ink };
  if (kind === 'danger') return { ...theme.patch.linen, ink: theme.text.stop, seam: theme.dot.stop };
  return theme.patch[kind === 'go' ? 'yellow' : kind === 'primary' ? 'blue' : 'linen'];
}

export function Button({ label, onPress, icon, kind = 'primary', size = 'm', on, style, ...rest }: ButtonProps) {
  const theme = useTheme();
  const big = size === 'm';
  const inside = (color: string) => (
    <>
      {icon && <Icon name={icon} size={20} color={color} />}
      <T v={big ? 'strong' : 'smallStrong'} color={color} center style={{ flexShrink: 1 }}>
        {label}
      </T>
    </>
  );
  const row: ViewStyle = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 };
  if (kind === 'plain')
    return (
      <Press
        {...rest}
        onPress={onPress}
        accessibilityLabel={label}
        style={[row, { minHeight: big ? 52 : HIT, paddingHorizontal: big ? 22 : 16, paddingVertical: big ? 14 : 10 }, style]}
      >
        {inside(on?.ink ?? theme.ink)}
      </Press>
    );
  const { ink, ...colors } = patchOf(theme, kind, on);
  return (
    <Press
      {...rest}
      onPress={onPress}
      accessibilityLabel={label}
      style={style}
      patch={{ ...colors, radius: big ? radius.l : radius.m, thick: big ? 5 : 4, inset: big ? 5 : 4 }}
      face={[row, { minHeight: big ? 54 : HIT - 4, paddingVertical: big ? 14 : 10, paddingHorizontal: big ? 22 : 16 }]}
    >
      {inside(ink)}
    </Press>
  );
}

/** Кругла кнопка-іконка, як ґудзик: назва обов'язкова, на вебі вона ж підказка. */
export function IconButton({
  icon,
  label,
  onPress,
  on,
  kind = 'secondary',
  size = HIT,
  iconSize = 22,
  style,
  ...rest
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Кольори поля, на якому лежить кнопка. */
  on?: FieldColors;
  /** ghost: лише значок, коли поруч уже є головна дія рядка. */
  kind?: Sewn | 'ghost';
  size?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  feel?: ComponentProps<typeof Press>['feel'];
  /** Клавіша, яка робить те саме: стоїть у підказці. */
  keys?: string;
}) {
  const theme = useTheme();
  const base = { tip: label, onPress, accessibilityLabel: label, hitSlop: size < HIT ? (HIT - size) / 2 : undefined };
  if (kind === 'ghost')
    return (
      <Press
        {...rest}
        {...base}
        style={[{ width: size, height: size, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' }, style]}
      >
        <Icon name={icon} size={iconSize} color={on?.ink ?? theme.sub} />
      </Press>
    );
  const { ink, ...colors } = patchOf(theme, kind, on);
  const thick = size < HIT ? 3 : 4;
  return (
    <Press
      {...rest}
      {...base}
      patch={{ ...colors, radius: radius.full, thick, plain: true }}
      // Біла кнопка на білій картці губить верхній край, тому має тонкий обідок.
      face={{
        width: size,
        height: size - thick,
        alignItems: 'center',
        justifyContent: 'center',
        ...(!on && kind === 'secondary' && { borderWidth: 1.5, borderColor: theme.line }),
      }}
      style={[{ width: size }, style]}
    >
      <Icon name={icon} size={iconSize} color={ink} />
    </Press>
  );
}

type Spot = { x: number; width: number };
/** Рядок, що гортається, сам показує вибрану фішку: її не треба шукати за краєм. */
const Reveal = createContext<((spot: Spot) => void) | null>(null);

/** Вибір з кількох варіантів: країна, людина, транспорт. Вибраний втиснутий і синій. */
export function Chip({
  label,
  selected,
  onPress,
  icon,
  lead,
  multi,
  opens,
  lined,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Малюнок замість значка: силует країни. */
  lead?: ReactNode;
  /** Можна вибрати кілька. */
  multi?: boolean;
  /** Не варіант, а кнопка, яка розгортає ще вибір. */
  opens?: boolean;
  /** Лежить на білій картці: там біла фішка губить верхній край, тому має тонкий обідок. */
  lined?: boolean;
}) {
  const theme = useTheme();
  const { ink, ...colors } = theme.patch[selected ? 'blue' : 'linen'];
  const reveal = use(Reveal);
  const spot = useRef<Spot | null>(null);
  useEffect(() => {
    if (selected && spot.current) reveal?.(spot.current);
  }, [selected, reveal]);
  return (
    <Press
      onPress={onPress}
      onLayout={
        reveal
          ? (e) => {
              spot.current = e.nativeEvent.layout;
              if (selected) reveal(spot.current);
            }
          : undefined
      }
      feel="tick"
      accessibilityRole={opens ? 'button' : multi ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      {...(opens ? { 'aria-expanded': selected } : { 'aria-checked': selected })}
      patch={{ ...colors, radius: radius.m, thick: 4, inset: 4, plain: !selected }}
      face={{
        minHeight: HIT - 4,
        paddingHorizontal: 16,
        paddingVertical: 9,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        ...(lined && { borderWidth: 1.5, borderColor: selected ? 'transparent' : theme.line }),
      }}
    >
      {lead}
      {icon && <Icon name={icon} size={18} color={ink} />}
      <T v="smallStrong" color={ink}>
        {label}
      </T>
      {multi && selected && <Icon name="check" size={16} color={ink} />}
    </Press>
  );
}

/** Рядок фішок, який переноситься. */
export function Chips({ children, label, multi }: { children: ReactNode; label: string; multi?: boolean }) {
  return (
    <View role={multi ? 'group' : 'radiogroup'} accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {children}
    </View>
  );
}

/** Фішки в один рядок до країв екрана, гортаються вбік. `lead`: інший перемикач у тому ж рядку. */
export function ChipRow({ children, label, lead }: { children: ReactNode; label: string; lead?: ReactNode }) {
  const { gutter } = useLayout();
  const ref = useRef<ScrollViewInstance>(null);
  useDragScroll(ref);
  const view = useRef({ width: 0, offset: 0, origin: 0, spot: null as Spot | null });
  const bring = useCallback(() => {
    const { width, offset, origin, spot } = view.current;
    if (!spot || !width) return;
    const left = origin + spot.x - gutter;
    const right = left + spot.width + gutter * 2;
    if (left < offset) ref.current?.scrollTo({ x: Math.max(0, left) });
    else if (right > offset + width) ref.current?.scrollTo({ x: right - width });
  }, [gutter]);
  const reveal = useCallback(
    (spot: Spot) => {
      view.current.spot = spot;
      bring();
    },
    [bring],
  );
  return (
    <Reveal value={reveal}>
      <ScrollView
        ref={ref}
        horizontal
        onLayout={(e) => {
          view.current.width = e.nativeEvent.layout.width;
          bring();
        }}
        onScroll={(e) => {
          view.current.offset = e.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={32}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={[
          { marginHorizontal: -gutter, marginVertical: -RING, flexGrow: 0 },
          WEB && ({ scrollPaddingLeft: gutter, scrollPaddingRight: gutter } as object),
        ]}
        contentContainerStyle={{ gap: 16, paddingHorizontal: gutter, paddingVertical: RING, alignItems: 'center' }}
      >
        {lead}
        <View
          role="radiogroup"
          accessibilityLabel={label}
          onLayout={(e) => {
            view.current.origin = e.nativeEvent.layout.x;
            bring();
          }}
          style={{ flexDirection: 'row', gap: 8 }}
        >
          {children}
        </View>
      </ScrollView>
    </Reveal>
  );
}
