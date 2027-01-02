import { useMemo } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { useTheme } from '@/theme';
import type { DaysProps, Look } from '@/widgets/place';
import { days, Sewn } from './live';
import { usePocket } from './pocket';

export const LOOKS: { look: Look; title: string; free?: boolean }[] = [
  { look: 'road', title: 'Дорога', free: true },
  { look: 'cloth', title: 'Вишивка' },
  { look: 'night', title: 'Ніч' },
];

const GAP = 12;
const RING = 6;

type Props = { width: number; props: DaysProps; who?: string; look: Look; plus: boolean; onPick: (look: Look) => void };

/** Вигляд вибирають із живих зразків: на кожному вже своє число. */
export function Looks({ width, look, plus, onPick, ...rest }: Props) {
  const cell = (width - GAP * (LOOKS.length - 1)) / LOOKS.length;
  return (
    <View role="radiogroup" accessibilityLabel="Вигляд" style={{ flexDirection: 'row', gap: GAP }}>
      {LOOKS.map((one) => (
        <Sample key={one.look} {...rest} {...one} cell={cell} on={one.look === look} locked={!one.free && !plus} onPick={onPick} />
      ))}
    </View>
  );
}

type SampleProps = Pick<Props, 'props' | 'who' | 'onPick'> & { look: Look; title: string; cell: number; on: boolean; locked: boolean };

function Sample({ look, title, cell, on, locked, props, who, onPick }: SampleProps) {
  const theme = useTheme();
  const c = usePocket();
  const size = Math.min(88, Math.floor(cell - RING * 2));
  const round = Math.round(size * 0.16);
  const scene = useMemo(
    () => days({ ...props, plus: true, k: size / 170 }, { family: 'systemSmall', dark: theme.dark, plain: false, look, who }),
    [props, size, theme.dark, look, who],
  );
  return (
    <View style={{ width: cell, alignItems: 'center', gap: 4 }}>
      <View
        style={{
          padding: RING - 3,
          borderRadius: round + RING,
          borderCurve: 'continuous',
          borderWidth: 3,
          borderColor: on ? c.ink : 'transparent',
        }}
      >
        <Press
          feel="tick"
          onPress={() => onPick(look)}
          accessibilityRole="radio"
          aria-checked={on}
          accessibilityLabel={locked ? `${title}, у складі «Їду Плюс»` : title}
          patch={{ face: 'transparent', edge: c.edge, seam: 'transparent', radius: round, thick: 4, plain: true }}
        >
          <Sewn scene={scene} width={size} height={size} radius={round} />
        </Press>
        {locked && (
          <View
            style={{
              position: 'absolute',
              right: -4,
              bottom: -4,
              width: 26,
              height: 26,
              borderRadius: 13,
              borderWidth: 2,
              borderColor: c.face,
              backgroundColor: theme.patch.yellow.face,
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <Icon name="lock-simple-fill" size={14} color={theme.patch.yellow.ink} />
          </View>
        )}
      </View>
      <T v={on ? 'smallStrong' : 'small'} color={on ? c.ink : c.sub} numberOfLines={1} aria-hidden>
        {title}
      </T>
    </View>
  );
}
