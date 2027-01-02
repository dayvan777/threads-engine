import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Button } from '@/components/button';
import { Checkpoint } from '@/components/checkpoint';
import { T } from '@/components/text';
import { isOpen, type Line } from '@/domain/queues';
import { plural } from '@/lib/uk';
import { SERVER } from '@/live/server';
import { LIVE_AVAILABLE, useLive } from '@/state/live';
import { useStore } from '@/state/store';
import { EDGE, radius, useTheme } from '@/theme';
import { amountSize } from '@/theme/figure';

/** Живих черг немає, але години роботи відомі завжди: з них і складається відповідь. */
export function NoData({ lines, now }: { lines: Line[]; now: number }) {
  const theme = useTheme();
  const { direction, mode } = useStore((s) => s.settings);
  const { key, problem, polishDown, loading } = useLive();
  const [width, setWidth] = useState(0);
  const c = theme.field.neutral;
  const official = direction === 'in' && mode !== 'foot';
  const text =
    problem === 'key'
      ? 'Ключ Nakordoni не підійшов. Перевір його в налаштуваннях.'
      : problem === 'limit'
        ? 'Ключ Nakordoni вичерпав запити на сьогодні. Дані повернуться завтра.'
        : problem === 'country'
          ? 'Тариф Nakordoni не містить цих країн. Додай їх в особистому кабінеті.'
          : problem === 'down' || (official && polishDown)
            ? `${problem ? 'Nakordoni' : 'granica.gov.pl'} не відповідає. Спробуємо ще раз за кілька хвилин.`
            : SERVER
              ? 'За останні години ніхто не поділився часом. Засічи свій час, і його побачать інші.'
              : !LIVE_AVAILABLE
                ? 'Черг у браузері не видно: сайти з ними пускають лише застосунок. Години роботи й обмеження справжні.'
                : key || official
                  ? 'Свіжих вимірів поки немає. Години роботи й обмеження справжні.'
                  : 'Щоб бачити черги з України, підключи безкоштовний ключ Nakordoni. Години роботи й обмеження справжні.';
  const open = lines.filter((l) => isOpen(l.crossing, now)).length;
  const shut = lines.length - open;
  const value = `${open} ${plural(open, 'пункт', 'пункти', 'пунктів')}`;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.chipEdge, paddingBottom: EDGE }}
    >
      <View style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.bg, overflow: 'hidden' }}>
        <View style={{ padding: 20, paddingBottom: 6, gap: 8, zIndex: 1 }}>
          <T v="lead" color={c.ink}>
            Відчинено зараз
          </T>
          <View accessible accessibilityLabel={value}>
            <Amount size={amountSize(value, (width || 330) - 40, 72)} color={c.ink}>
              {value}
            </Amount>
          </View>
          <T v="small" color={c.sub}>
            {shut > 0 ? `${shut} ${plural(shut, 'зачинений', 'зачинені', 'зачинено')} до ранку` : 'Усі, де пропускають вибраним способом'}
          </T>
        </View>
        <Checkpoint state="neutral" width={width} mode={mode} back={direction === 'in'} />
        <View style={{ gap: 14, padding: 20, paddingTop: 16, backgroundColor: theme.card }}>
          <T color={theme.sub} accessibilityLiveRegion="polite">
            {loading ? 'Питаємо про черги, це кілька секунд.' : text}
          </T>
          {LIVE_AVAILABLE && !loading && (
            <Button kind="secondary" size="s" label="Налаштувати джерело черг" onPress={() => router.push('/settings')} />
          )}
        </View>
      </View>
    </View>
  );
}
