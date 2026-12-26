import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Amount } from '@/components/amount';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { RouteLine } from '@/components/route-line';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import type { Crossing } from '@/data/crossings';
import type { Direction } from '@/domain/changes';
import { radius, time, useTheme } from '@/theme';
import { amountSize } from '@/theme/figure';
import type { Verdict } from '@/theme/tokens';

const PAD = 20;

type Props = {
  place: Crossing;
  direction: Direction;
  state: Verdict | 'neutral';
  label: string;
  /** «25 хв», «Зачинено», «Немає даних». */
  value: string;
  /** Звідки число або з чим порівняти. */
  line?: string;
  /** Назва пункту заголовком, коли картка відкриває його сторінку. */
  titled?: boolean;
  children?: ReactNode;
  /** Уся картка веде до пункту. */
  onPress?: () => void;
};

/** Відповідь екрана «Кордон»: скільки чекати, і де саме. Колір картки каже те саме, що й число. */
export function AnswerCard({ place, direction, state, label, value, line, titled, children, onPress }: Props) {
  const theme = useTheme();
  const c = theme.field[state];
  const [width, setWidth] = useState(330);
  const [from, to] = direction === 'out' ? [place.ua, place.foreign] : [place.foreign, place.ua];
  const body = (
    <>
      {titled && (
        <View style={{ gap: 2 }}>
          <T v="title" color={c.ink}>
            {place.ua}
          </T>
          <T color={c.sub}>{`${place.foreign}, ${country(place.country).name}`}</T>
        </View>
      )}
      <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="strong" color={c.ink} style={{ flex: 1 }}>
            {label}
          </T>
          {onPress && <Icon name="caret-right" size={18} color={c.ink} />}
        </View>
        <Amount size={amountSize(value, width - PAD * 2)} color={c.ink}>
          {value}
        </Amount>
        {line && <T color={c.sub}>{line}</T>}
      </View>
      {!titled && <RouteLine from={{ name: from }} to={{ name: to }} ink={c.ink} sub={c.sub} bg={c.bg} faint={c.line} />}
      {children}
    </>
  );
  const shape = { borderRadius: radius.xl, borderCurve: 'continuous', padding: PAD, gap: 20, backgroundColor: c.bg } as const;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {onPress ? (
        <Press
          onPress={onPress}
          accessibilityLabel={[label, `${from} – ${to}`, value, line].filter(Boolean).join('. ')}
          accessibilityHint="Відкрити пункт пропуску"
          scale={0.985}
          style={shape}
        >
          {body}
        </Press>
      ) : (
        <Animated.View style={[shape, { transitionProperty: 'backgroundColor', transitionDuration: time.base }]}>{body}</Animated.View>
      )}
    </View>
  );
}
