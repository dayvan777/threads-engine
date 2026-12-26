import { View } from 'react-native';
import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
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

const INSET = 2;

/** Чим їдеш: три іконки в один рядок, назва лише у вибраної. `quiet`: назва вже є поруч, у картці. */
export function ModeSwitch({ value, options = MODES, onChange, quiet }: { value: Mode; options?: typeof MODES; onChange: (mode: Mode) => void; quiet?: boolean }) {
  const theme = useTheme();
  return (
    <View role="radiogroup" accessibilityLabel="Чим їдеш" style={{ flexDirection: 'row', padding: INSET, borderRadius: radius.full, backgroundColor: theme.fillStrong }}>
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
              paddingHorizontal: on && !quiet ? 14 : 10,
              borderRadius: radius.full,
              borderWidth: 1,
              borderColor: on ? theme.line : 'transparent',
              backgroundColor: on ? theme.raised : 'transparent',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              transitionProperty: ['transform', 'opacity', 'backgroundColor'],
              transitionDuration: time.tap,
            }}
          >
            <Icon name={o.icon} size={20} color={on ? theme.ink : theme.sub} />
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
  return (
    <Press
      tip="Розвернути напрямок"
      feel="tick"
      onPress={() => onChange(other.value)}
      accessibilityLabel={`${now.label}. Розвернути напрямок`}
      style={{ height: HIT + INSET * 2, paddingLeft: 16, paddingRight: 12, borderRadius: radius.full, backgroundColor: theme.fillStrong, flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <T v="smallStrong" numberOfLines={1}>
        {now.label}
      </T>
      <Icon name="arrows-left-right" size={18} />
    </Press>
  );
}
