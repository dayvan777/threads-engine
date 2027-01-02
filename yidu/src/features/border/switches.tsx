import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
import { Seam } from '@/components/seam';
import { T } from '@/components/text';
import type { Direction, Mode } from '@/domain/changes';
import { HIT, radius, time, useTheme } from '@/theme';

export const MODES: { value: Mode; label: string; icon: IconName }[] = [
  { value: 'bus', label: 'Автобус', icon: 'bus' },
  { value: 'car', label: 'Авто', icon: 'car' },
  { value: 'foot', label: 'Пішки', icon: 'person-simple-walk' },
];
export const WAYS: { value: Direction; label: string }[] = [
  { value: 'out', label: 'З України' },
  { value: 'in', label: 'В Україну' },
];

const INSET = 4;

/** Чим їдеш: три іконки в один рядок, назва лише у вибраної. `quiet`: назва вже є поруч, у картці. */
export function ModeSwitch({
  value,
  options = MODES,
  onChange,
  quiet,
}: {
  value: Mode;
  options?: typeof MODES;
  onChange: (mode: Mode) => void;
  quiet?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      role="radiogroup"
      accessibilityLabel="Чим їдеш"
      style={{ flexDirection: 'row', padding: INSET, borderRadius: radius.l, borderCurve: 'continuous', backgroundColor: theme.fillStrong }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Press
            key={o.value}
            tip={on && !quiet ? undefined : o.label}
            feel="tick"
            onPress={() => !on && onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            aria-checked={on}
            style={{
              minWidth: HIT,
              height: HIT,
              paddingBottom: 3,
              paddingHorizontal: on && !quiet ? 14 : 10,
              borderRadius: radius.m,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            {on && (
              <View
                aria-hidden
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 3,
                  borderRadius: radius.m,
                  borderCurve: 'continuous',
                  backgroundColor: theme.patch.linen.face,
                  boxShadow: `0px 3px 0px ${theme.patch.linen.edge}`,
                }}
              >
                <Seam color={theme.patch.linen.seam} radius={radius.m} inset={3} />
              </View>
            )}
            {/* Без обгортки браузер малює значок під клаптем. */}
            <View>
              <Icon name={o.icon} size={20} color={on ? theme.ink : theme.sub} />
            </View>
            {on && !quiet && (
              <T v="smallStrong" numberOfLines={1}>
                {o.label}
              </T>
            )}
          </Press>
        );
      })}
    </View>
  );
}

/** Напрямок: один дотик розвертає дорогу. */
export function WaySwitch({ value, onChange }: { value: Direction; onChange: (direction: Direction) => void }) {
  const theme = useTheme();
  const now = WAYS.find((w) => w.value === value) ?? WAYS[0];
  const other = WAYS.find((w) => w.value !== value) ?? WAYS[1];
  const { ink, ...linen } = theme.patch.linen;
  return (
    <Press
      tip="Розвернути напрямок"
      feel="tick"
      onPress={() => onChange(other.value)}
      accessibilityLabel={`${now.label}. Розвернути напрямок`}
      patch={{ ...linen, radius: radius.l, thick: 4, inset: 4 }}
      face={{ height: HIT + 4, paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <T v="smallStrong" color={ink} numberOfLines={1}>
        {now.label}
      </T>
      <Animated.View
        style={{
          transitionProperty: 'transform',
          transitionDuration: time.base,
          transform: [{ rotate: value === 'in' ? '180deg' : '0deg' }],
        }}
      >
        <Icon name="arrow-right" size={18} color={ink} />
      </Animated.View>
    </Press>
  );
}
