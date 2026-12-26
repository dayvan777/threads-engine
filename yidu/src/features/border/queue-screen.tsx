import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/button';
import { Figure } from '@/components/figure';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { RouteLine } from '@/components/route-line';
import { leave } from '@/components/sheet';
import { T } from '@/components/text';
import { crossing } from '@/data/crossings';
import type { QueueSession } from '@/domain/changes';
import { queueState } from '@/domain/queues';
import { currentTrip } from '@/domain/travel';
import { clockTime, duration, plural } from '@/lib/uk';
import { useActive, useNow, useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { useLockScreen } from '@/state/widgets';
import { HIT, radius, time, useLayout, useTheme } from '@/theme';

const MINUTE = 60_000;
const STEP = 5 * MINUTE;
const WEB = process.env.EXPO_OS === 'web';

/** Патерн: один показник на весь екран. Таймер, у якому колір росте разом із чергою. */
export function QueueScreen() {
  const queue = useStore((s) => s.queue);
  return queue ? <Running queue={queue} /> : <Idle />;
}

function Running({ queue }: { queue: QueueSession }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter, height, content } = useLayout();
  const now = useNow(1000);
  const today = useToday();
  const locked = useLockScreen((s) => s.timer);
  const me = useActive();
  const trips = useStore((s) => s.trips);
  const place = crossing(queue.crossingId);
  const { minutes, level, until, late } = queueState(queue, now);
  const c = theme.field[level];
  const hours = Math.floor(minutes / 60);
  const rest = Math.floor(minutes) % 60;
  const abroad = currentTrip(trips, me, today) !== undefined;
  const out = queue.direction === 'out';

  const shift = (by: number) => {
    const startedAt = Math.min(Date.now(), queue.startedAt + by);
    useStore.getState().startQueue({ ...queue, startedAt });
  };

  const finish = () => {
    const at = Date.now();
    const waited = Math.round((at - queue.startedAt) / MINUTE);
    useStore.getState().stopQueue({ crossingId: queue.crossingId, mode: queue.mode, direction: queue.direction, minutes: waited, at });
    if (out !== abroad) router.replace(`/stamp?kind=${out ? 'in' : 'out'}&crossing=${queue.crossingId}`);
    else leave();
    showToast(`Записано: ${place ? `${place.ua}, ` : ''}${duration(waited)}`);
  };

  const cancel = () => {
    useStore.getState().stopQueue(null);
    leave();
    showToast('Таймер зупинено', () => useStore.getState().startQueue(queue));
  };

  return (
    <Animated.View role="main" style={{ flex: 1, backgroundColor: c.bg, transitionProperty: 'backgroundColor', transitionDuration: time.slow }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) + 8, paddingHorizontal: gutter }}
      >
        <View style={{ flex: 1, width: '100%', maxWidth: 520, marginHorizontal: 'auto', gap: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <IconButton icon="caret-down" label="Згорнути, таймер рахує далі" color={c.ink} bg={c.chip} onPress={leave} />
          </View>
          <View style={{ flex: 1, justifyContent: 'center', gap: 28, minHeight: Math.min(400, height * 0.5) }}>
            <View accessible accessibilityRole="timer" accessibilityLabel={`У черзі вже ${duration(minutes)}`} style={{ gap: 14 }}>
              <T v="h2" color={c.ink} accessibilityRole="text">
                У черзі вже
              </T>
              <Figure color={c.ink} width={Math.min(content, 520)} height={height * 0.22}>
                {hours > 0 ? `${hours}:${String(rest).padStart(2, '0')}` : rest}
              </Figure>
              <T v="h2" color={c.ink} accessibilityRole="text">
                {hours > 0 ? 'годин і хвилин' : plural(rest, 'хвилина', 'хвилини', 'хвилин')}
              </T>
              <Seconds passed={Math.floor((now - queue.startedAt) / 1000) % 60} ink={c.ink} faint={c.line} />
            </View>
            {place && (
              <RouteLine
                from={{ name: out ? place.ua : place.foreign }}
                to={{ name: out ? place.foreign : place.ua, note: until ? `орієнтовно о ${clockTime(until)}` : late ? 'довше, ніж показувала черга' : undefined }}
                progress={until ? (now - queue.startedAt) / (until - queue.startedAt) : late ? 1 : undefined}
                ink={c.ink}
                sub={c.sub}
                bg={c.bg}
                faint={c.line}
              />
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T color={c.ink} style={{ flex: 1 }}>{`Почато о ${clockTime(queue.startedAt)}`}</T>
              <IconButton icon="minus" label="Почато на 5 хвилин раніше" feel="tick" color={c.ink} bg={c.chip} onPress={() => shift(-STEP)} />
              <IconButton
                icon="plus"
                label="Почато на 5 хвилин пізніше"
                feel="tick"
                color={c.ink}
                bg={c.chip}
                disabled={now - queue.startedAt < 1000}
                onPress={() => shift(STEP)}
              />
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Press
              onPress={() => router.push('/article/questions')}
              accessibilityLabel="Поки чекаєш: що можуть спитати на кордоні"
              style={{ minHeight: HIT + 12, padding: 16, marginBottom: 8, borderRadius: radius.l, borderCurve: 'continuous', backgroundColor: c.chip, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <Icon name="identification-card" size={22} color={c.ink} />
              <View style={{ flex: 1 }}>
                <T v="small" color={c.sub}>
                  Поки чекаєш
                </T>
                <T v="strong" color={c.ink}>
                  Що можуть спитати на кордоні
                </T>
              </View>
              <Icon name="caret-right" size={16} color={c.ink} />
            </Press>
            <Button on={c} icon="check" label="Кордон позаду" feel="success" onPress={finish} />
            <Button on={c} kind="plain" label="Зупинити без запису" onPress={cancel} />
            <T v="small" color={c.sub} center>
              {`${WEB ? 'Сторінку' : 'Застосунок'} можна закрити: таймер ${locked ? 'видно на заблокованому екрані' : 'рахує далі'}.`}
            </T>
          </View>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

/** Хвилина з шістдесяти рисок: видно, що таймер живий, а цифри при цьому не миготять. */
function Seconds({ passed, ink, faint }: { passed: number; ink: string; faint: string }) {
  return (
    <View aria-hidden style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 24 }}>
      {Array.from({ length: 60 }, (_, i) => (
        <View key={i} style={{ width: 3, height: i % 5 === 0 ? 24 : 14, borderRadius: 1.5, backgroundColor: i <= passed ? ink : faint }} />
      ))}
    </View>
  );
}

function Idle() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper, padding: 24, paddingTop: insets.top + 8, gap: 24 }}>
      <IconButton icon="x" label="Закрити" onPress={leave} />
      <View style={{ width: '100%', maxWidth: 520, marginHorizontal: 'auto', gap: 12 }}>
        <T v="title">Таймер не запущено</T>
        <T color={theme.sub}>{"Відкрий свій пункт пропуску і натисни «Засікти час у черзі». Він збережеться, і наступного разу буде з чим порівняти."}</T>
        <Button label="Вибрати пункт" onPress={() => router.replace('/border')} />
      </View>
    </View>
  );
}
