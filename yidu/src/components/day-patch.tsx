import { View } from 'react-native';
import type { Overview } from '@/domain/travel';
import { useTheme } from '@/theme';
import { T } from './text';

const SIZE = 44;

/** Клаптик з числом днів людини. Колір той самий, що й у неба на екрані «Дні». */
export function DayPatch({ o }: { o: Overview }) {
  const { field, scene } = useTheme();
  const { bg, ink } = field[o.state];
  return (
    <View
      aria-hidden
      style={{
        width: SIZE,
        height: SIZE + 3,
        borderRadius: 14,
        borderCurve: 'continuous',
        backgroundColor: bg,
        borderBottomWidth: 3,
        borderBottomColor: scene[o.state].under,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T v="row" color={ink} maxFontSizeMultiplier={1}>
        {o.over > 0 ? `−${o.over}` : o.days === Infinity ? '∞' : o.days}
      </T>
    </View>
  );
}
