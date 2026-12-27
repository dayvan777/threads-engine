import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme, type Verdict } from '@/theme';
import { Stitched } from './stitched';
import { T } from './text';

type Props = {
  state: Verdict;
  headline: string;
  /** Без числа лишаються самі слова: там, де дні не рахуються, рахувати нема чого. */
  number?: number;
  line: string;
  /** Річ праворуч: штамп, документ, нашивка. */
  aside?: ReactNode;
};

/** Відповідь у шапці шторки: слова, число хрестиком і предмет поруч. Міняється, поки людина вибирає. */
export function DaysAnswer({ state, headline, number, line, aside }: Props) {
  const theme = useTheme();
  const { ink } = theme.field[state];
  return (
    <View
      accessible
      accessibilityLabel={number === undefined ? `${headline}. ${line}` : `${headline} ${number} ${line}`}
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 148 }}
    >
      <View style={{ flex: 1, gap: 12 }}>
        <T v="lead" color={ink}>
          {headline}
        </T>
        {number !== undefined && (
          <Stitched colors={theme.scene[state]} width={196} height={78}>
            {number}
          </Stitched>
        )}
        <T v="strong" color={ink}>
          {line}
        </T>
      </View>
      {aside}
    </View>
  );
}
