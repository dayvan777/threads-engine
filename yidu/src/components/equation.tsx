import { View } from 'react-native';
import { LIMIT } from '@/domain/schengen';
import type { Tally, Verdict } from '@/domain/travel';
import { type FieldColors, radius, useLayout, useTheme } from '@/theme';
import { T } from './text';

type Props = Pick<Tally, 'used' | 'back'> & {
  left: number;
  /** Колір відповіді. */
  state: Verdict;
  /** Кольори, коли рівняння стоїть на кольоровому полі. */
  on?: FieldColors;
};

/** «90 − 39 + 24 = 75»: відповідь, розписана по частинах. */
export function Equation({ used, back, left, state, on }: Props) {
  const theme = useTheme();
  const { width } = useLayout();
  const ink = on?.ink ?? theme.ink;
  const sub = on?.sub ?? theme.sub;
  const result = theme.field[state];
  const size = width < 390 ? 20 : 24;
  const gap = width < 390 ? 4 : 6;
  const digits = { fontSize: size, lineHeight: size + 6 };
  // На вузькому екрані рядок займає всю ширину картки, рости йому нікуди. VoiceOver читає його цілим реченням.
  const grow = width < 390 ? 1 : 1.1;
  const parts = [
    { sign: '', value: LIMIT, label: 'ліміт' },
    { sign: '−', value: used, label: 'використано' },
    ...(back > 0 ? [{ sign: '+', value: back, label: 'повернеться' }] : []),
  ];
  return (
    <View
      accessible
      accessibilityLabel={[`${LIMIT} ліміт`, `мінус ${used} використано`, back > 0 && `плюс ${back} повернеться`, `разом ${left}`]
        .filter(Boolean)
        .join(', ')}
      style={{ flexDirection: 'row', gap }}
    >
      {parts.map((p) => (
        // Під рештою чисел довгі підписи, вони й тримають відстань до знака. У першого підпис короткий.
        <View key={p.label} style={{ flexDirection: 'row', gap, marginRight: p.sign ? 0 : gap * 2 }}>
          {p.sign !== '' && (
            <T v="num" color={sub} maxFontSizeMultiplier={grow} style={digits}>
              {p.sign}
            </T>
          )}
          {/* Цифри стоять посередині над підписом, інакше знак тулиться до одного числа. */}
          <View style={{ alignItems: p.sign ? 'center' : 'flex-start' }}>
            <T v="num" color={ink} maxFontSizeMultiplier={grow} style={digits}>
              {p.value}
            </T>
            <T v="meta" color={sub} numberOfLines={1} maxFontSizeMultiplier={grow} style={{ letterSpacing: 0 }}>
              {p.label}
            </T>
          </View>
        </View>
      ))}
      <T v="num" color={sub} maxFontSizeMultiplier={grow} style={digits}>
        =
      </T>
      <View
        style={{
          alignSelf: 'flex-start',
          marginLeft: gap,
          paddingHorizontal: 10,
          marginVertical: -3,
          paddingVertical: 3,
          borderRadius: radius.full,
          backgroundColor: on ? on.solid : result.bg,
        }}
      >
        <T v="num" color={on ? on.onSolid : result.ink} maxFontSizeMultiplier={grow} style={digits}>
          {left}
        </T>
      </View>
    </View>
  );
}
