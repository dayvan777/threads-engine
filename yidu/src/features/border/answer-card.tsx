import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Checkpoint } from '@/components/checkpoint';
import { CountryPatch } from '@/components/land';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import type { Crossing } from '@/data/crossings';
import type { Direction, Mode } from '@/domain/changes';
import { EDGE, radius, useTheme } from '@/theme';
import { amountSize } from '@/theme/figure';
import type { Verdict } from '@/theme/tokens';

const PAD = 20;
const PATCH = 64;

type Props = {
  place: Crossing;
  direction: Direction;
  mode: Mode;
  state: Verdict | 'neutral';
  label: string;
  /** «25 хв», «Зачинено», «Немає даних». */
  value: string;
  /** Скільки чекати: стільки машин стане перед шлагбаумом. */
  minutes?: number;
  /** Звідки число або з чим порівняти. */
  line?: string;
  /** Назва пункту заголовком, коли картка відкриває його сторінку. */
  titled?: boolean;
  children?: ReactNode;
  /** Уся картка веде до пункту. */
  onPress?: () => void;
};

/** Відповідь екрана «Кордон»: скільки чекати, і де саме. Небо, шлагбаум і черга кажуть те саме, що й число. */
export function AnswerCard({ place, direction, mode, state, label, value, minutes, line, titled, children, onPress }: Props) {
  const theme = useTheme();
  const c = theme.field[state];
  const [width, setWidth] = useState(0);
  const [from, to] = direction === 'out' ? [place.ua, place.foreign] : [place.foreign, place.ua];
  const body = (
    <>
      <View style={{ padding: PAD, paddingBottom: 6, gap: 10, zIndex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            {titled && (
              <T v="title" color={c.ink}>
                {place.ua}
              </T>
            )}
            {titled && <T v="strong" color={c.sub}>{`${place.foreign}, ${country(place.country).name}`}</T>}
            <T v={titled ? 'body' : 'lead'} color={c.ink} style={titled && { marginTop: 8 }}>
              {label}
            </T>
          </View>
          <View style={{ marginTop: -4, marginRight: -4, transform: [{ rotate: '6deg' }] }}>
            <CountryPatch code={place.country} size={PATCH} />
          </View>
        </View>
        <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
          <Amount size={amountSize(value, (width || 330) - PAD * 2, 84)} color={c.ink}>
            {value}
          </Amount>
          {!titled && <T v="strong" color={c.ink}>{`${from} – ${to}`}</T>}
          {line && (
            <T v="small" color={c.sub}>
              {line}
            </T>
          )}
        </View>
      </View>
      <Checkpoint state={state} width={width} minutes={minutes} mode={mode} back={direction === 'in'} />
      {children && <View style={{ padding: 16, backgroundColor: theme.scene[state === 'neutral' ? 'go' : state].road }}>{children}</View>}
    </>
  );
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {onPress ? (
        <Press
          onPress={onPress}
          accessibilityLabel={[label, `${from} – ${to}`, value, line].filter(Boolean).join('. ')}
          accessibilityHint="Відкрити пункт пропуску"
          patch={{ face: c.bg, edge: c.chipEdge, seam: c.ink, radius: radius.xl, inset: 7 }}
          face={{ overflow: 'hidden' }}
        >
          {body}
        </Press>
      ) : (
        <View style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.chipEdge, paddingBottom: EDGE }}>
          <View style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.bg, overflow: 'hidden' }}>{body}</View>
        </View>
      )}
    </View>
  );
}
