import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CASE_BOX, caseArt, inBeak, TEA_BOX, teaArt } from '@/art/props';
import { LAND } from '@/art/scene';
import type { Art } from '@/art/shape';
import type { Mood } from '@/art/stork';
import { Picture } from '@/components/art';
import { Brow, useSky } from '@/components/brow';
import { Button, IconButton } from '@/components/button';
import { Card, List, Row } from '@/components/card';
import { Checkpoint, ROAD } from '@/components/checkpoint';
import { Toggle } from '@/components/controls';
import { Scene, ZIGZAG, Zigzag } from '@/components/scene';
import { leave } from '@/components/sheet';
import { SlideButton } from '@/components/slide';
import { Stitched } from '@/components/stitched';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { crossing } from '@/data/crossings';
import type { QueueSession } from '@/domain/changes';
import { queueState } from '@/domain/queues';
import { sayTea } from '@/domain/say';
import { currentTrip } from '@/domain/travel';
import { haptic } from '@/lib/haptics';
import { clockTime, duration, plural } from '@/lib/uk';
import { SERVER } from '@/live/server';
import { useActive, useNow, useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { giveWait } from '@/state/waits';
import { useLockScreen } from '@/state/widgets';
import { time, useLayout, useTheme } from '@/theme';

const MINUTE = 60_000;
const STEP = 5 * MINUTE;
const WEB = process.env.EXPO_OS === 'web';
/** Склянки на валізі стають пірамідою: три знизу, дві над ними, одна згори. */
const PYRAMID = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0.5, 1],
  [1.5, 1],
  [1, 2],
] as const;

/** Патерн: один показник на весь екран. Таймер, у якому небо темнішає разом із чергою. */
export function QueueScreen() {
  const queue = useStore((s) => s.queue);
  return queue ? <Running queue={queue} /> : <Idle />;
}

/** Спершу Клек п'є чай, потім нудиться, а далі спить на одній нозі, як усі лелеки. */
const moodOf = (minutes: number, hour: number): Mood =>
  minutes >= 90 || hour >= 23 || hour < 5 ? 'sleep' : minutes >= 40 ? 'worry' : 'ok';

function Running({ queue }: { queue: QueueSession }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter, width, height, low } = useLayout();
  const now = useNow(1000);
  const today = useToday();
  const locked = useLockScreen((s) => s.timer);
  const me = useActive();
  const trips = useStore((s) => s.trips);
  const place = crossing(queue.crossingId);
  const { minutes, level, until, late } = queueState(queue, now);
  const c = theme.field[level];
  const scene = theme.scene[level];
  const hours = Math.floor(minutes / 60);
  const rest = Math.floor(minutes) % 60;
  const tea = sayTea(minutes);
  const abroad = currentTrip(trips, me, today) !== undefined;
  const out = queue.direction === 'out';
  const text = Math.min(width - gutter * 2 - 8, 520);
  // Поки відомо, скільки стояти, попереду тане черга. Інакше її видно лише з того, скільки вже стоїмо.
  const left = until ? Math.max(0, (until - now) / MINUTE) : late ? 0 : (queue.expected ?? 60);
  const mood = moodOf(minutes, new Date(now).getHours());

  // Новий чай чути рукою.
  const cups = useRef(tea.cups);
  useEffect(() => {
    if (tea.cups > cups.current) haptic.tea();
    cups.current = tea.cups;
  }, [tea.cups]);

  const shift = (by: number) => {
    const startedAt = Math.min(Date.now(), queue.startedAt + by);
    useStore.getState().startQueue({ ...queue, startedAt });
  };

  const finish = () => {
    const at = Date.now();
    const waited = Math.round((at - queue.startedAt) / MINUTE);
    const report = { crossingId: queue.crossingId, mode: queue.mode, direction: queue.direction, minutes: waited, at };
    useStore.getState().stopQueue(report);
    void giveWait(report);
    if (out !== abroad) router.replace(`/stamp?kind=${out ? 'in' : 'out'}&crossing=${queue.crossingId}`);
    else leave();
    showToast(`Записано: ${place ? `${place.ua}, ` : ''}${duration(waited)}`);
  };

  const cancel = () => {
    useStore.getState().stopQueue(null);
    leave();
    showToast('Таймер зупинено', () => useStore.getState().startQueue(queue));
  };

  const sky = useSky();
  const from = place && (out ? place.ua : place.foreign);
  const to = place && (out ? place.foreign : place.ua);
  const land = low ? 96 : 150;
  const klek = low ? 84 : 116;

  return (
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <ScrollView
        scrollEventThrottle={32}
        onScroll={sky.onScroll}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 16) + 8 }}
      >
        <Animated.View
          onLayout={sky.onLayout}
          style={{
            backgroundColor: c.bg,
            paddingTop: insets.top + 8,
            marginBottom: ZIGZAG,
            transitionProperty: 'backgroundColor',
            transitionDuration: time.slow,
          }}
        >
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: '100%', height: 800, backgroundColor: c.bg }} />
          <View style={{ paddingHorizontal: gutter + 4, width: '100%', maxWidth: 560, marginHorizontal: 'auto', gap: 14, zIndex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconButton icon="caret-down" label="Згорнути, таймер рахує далі" on={c} onPress={leave} />
              <T v="strong" color={c.ink} style={{ flex: 1 }} numberOfLines={1}>
                {from ? `${from} – ${to}` : ''}
              </T>
              <IconButton icon="share-fat" label="Поділитись чергою" on={c} onPress={() => router.push('/share?what=queue')} />
            </View>
            <View
              accessible
              accessibilityRole="timer"
              accessibilityLabel={`У черзі вже ${duration(minutes)}. ${tea.line}`}
              style={{ gap: 12, paddingTop: low ? 0 : 8 }}
            >
              <T v="lead" color={c.ink}>
                У черзі вже
              </T>
              <Stitched colors={scene} width={text} height={height * (low ? 0.26 : 0.17)}>
                {hours > 0 ? `${hours}:${String(rest).padStart(2, '0')}` : rest}
              </Stitched>
              <Minute passed={Math.floor((now - queue.startedAt) / 1000) % 60} ink={c.ink} faint={c.line} width={text} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <T v="lead" color={c.ink}>
                  {hours > 0 ? 'годин і хвилин' : plural(rest, 'хвилина', 'хвилини', 'хвилин')}
                </T>
                <T v="lead" color={c.ink} style={{ textAlign: 'right', flexShrink: 1 }}>
                  {tea.line}
                </T>
              </View>
            </View>
          </View>
          <View style={{ height: land + ROAD + 6 }}>
            {/* Клек чекає на узбіччі, а повз нього стоїть черга. */}
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
              <Checkpoint
                state={left < 5 ? 'go' : level}
                width={width}
                minutes={left}
                mode={queue.mode}
                back={!out}
                land={land}
                guard={false}
              />
            </View>
            <Waiting size={klek} mood={mood} cups={tea.cups} back={!out} />
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
            <Zigzag color={scene.road} width={width} />
          </View>
        </Animated.View>

        <View style={{ width: '100%', maxWidth: 560, marginHorizontal: 'auto', paddingHorizontal: gutter, paddingTop: 20, gap: 16 }}>
          <SlideButton label="Кордон позаду" hint="Записати час і зупинити таймер" back={!out} onDone={finish} />
          <Card
            pad={0}
            style={{ paddingLeft: 20, paddingRight: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <View style={{ flex: 1 }}>
              <T v="strong">{`Почато о ${clockTime(queue.startedAt)}`}</T>
              <T v="small" color={theme.sub}>
                {until ? `Орієнтовно до ${clockTime(until)}` : late ? 'Довше, ніж показувала черга' : 'Поправ, якщо чекаєш довше'}
              </T>
            </View>
            <IconButton icon="minus" label="Почато на 5 хвилин раніше" feel="tick" onPress={() => shift(-STEP)} />
            <IconButton
              icon="plus"
              label="Почато на 5 хвилин пізніше"
              feel="tick"
              disabled={now - queue.startedAt < 1000}
              onPress={() => shift(STEP)}
            />
          </Card>
          <TellOthers />
          <List>
            <Row
              icon="chat-circle-text"
              title="Показати чергу своїм"
              subtitle="Картка або текст для чату автобуса"
              onPress={() => router.push('/share?what=queue')}
            />
            <Row
              icon="identification-card"
              title="Що можуть спитати на кордоні"
              subtitle="Поки чекаєш"
              onPress={() => router.push('/article/questions')}
            />
          </List>
          <Button kind="plain" label="Зупинити без запису" onPress={cancel} />
          <T v="small" color={theme.sub} center>
            {`${WEB ? 'Сторінку' : 'Застосунок'} можна закрити: таймер ${locked ? 'видно на заблокованому екрані' : 'рахує далі'}.`}
          </T>
        </View>
      </ScrollView>
      <Brow sky={sky.over && c} />
    </View>
  );
}

/** Питаємо, поки стоїш: зараз це й самому найцікавіше, і є час прочитати. Одна відповідь, далі лише тумблер. */
function TellOthers() {
  const theme = useTheme();
  const { shareWaits, sample } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  if (!SERVER || sample) return null;
  if (shareWaits !== null)
    return (
      <List>
        <Toggle
          icon="broadcast-fill"
          tone="green"
          title="Час побачать інші"
          subtitle="Без імені, коли кордон буде позаду"
          value={shareWaits}
          onChange={(on) => set({ shareWaits: on })}
        />
      </List>
    );
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ gap: 6 }}>
        <T v="h2">Сказати іншим, скільки тут чекати?</T>
        <T color={theme.sub}>Коли кордон буде позаду, підуть лише пункт, напрямок, транспорт і хвилини. Без імені.</T>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button size="s" label="Сказати без імені" onPress={() => set({ shareWaits: true })} />
        <Button size="s" kind="secondary" label="Не треба" onPress={() => set({ shareWaits: false })} />
      </View>
    </Card>
  );
}

const HELD = [inBeak.tea];

/** Клек біля валізи, а на ній склянки: кожні двадцять хвилин стає ще одна. */
function Waiting({ size, mood, cups, back }: { size: number; mood: Mood; cups: number; back: boolean }) {
  const s = storkSize(size);
  const wide = size * 1.02;
  const glass = wide * 0.29;
  const tall = (glass * TEA_BOX.height) / TEA_BOX.width;
  const shelf = (wide * (CASE_BOX.height + CASE_BOX.y)) / CASE_BOX.width;
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={[{ position: 'absolute', left: 0, right: 0, bottom: ROAD - 6, height: s.ground }, back && { transform: [{ scaleX: -1 }] }]}
    >
      <View style={{ position: 'absolute', left: 14, bottom: 0, width: wide }}>
        {PYRAMID.slice(0, cups).map(([x, y], i) => (
          <Animated.View
            key={i}
            style={[{ position: 'absolute', left: glass * (0.32 + x * 0.96), bottom: shelf - 3 + y * tall * 0.82 }, DROP]}
          >
            <Picture art={teaArt} box={TEA_BOX} width={glass} />
          </Animated.View>
        ))}
        <Picture art={caseArt.slice(1)} box={{ ...CASE_BOX, y: 0, height: CASE_BOX.height + CASE_BOX.y }} width={wide} />
      </View>
      <View style={{ position: 'absolute', left: wide + 2, bottom: s.ground - s.height + 2 }}>
        <Stork size={size} mood={mood} cheer={cups} held={mood === 'sleep' ? undefined : HELD} />
      </View>
    </View>
  );
}

const DROP = {
  animationName: {
    from: { transform: [{ translateY: -46 }, { rotate: '-14deg' }], opacity: 0 },
    to: { transform: [{ translateY: 0 }, { rotate: '0deg' }], opacity: 1 },
  },
  animationDuration: 420,
  animationTimingFunction: cubicBezier(0.3, 1.5, 0.5, 1),
} as const;

const NEEDLE: Art[] = [
  { d: 'M2 9L30 9', stroke: '#8FA0BC', width: 3.4 },
  { d: 'M2 8.4L30 8.4', stroke: '#FFFFFF', width: 1.8 },
  { d: 'M24.5 8.6H28', stroke: '#53617A', width: 1.4 },
];

/** Хвилина це шістдесят стібків: голка кладе по одному щосекунди, а цифри при цьому не миготять. */
function Minute({ passed, ink, faint, width }: { passed: number; ink: string; faint: string; width: number }) {
  const step = width / 60;
  const at = { transitionProperty: 'transform', transitionDuration: passed === 0 ? 0 : time.quick } as const;
  return (
    <View aria-hidden style={{ height: 18, width, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: 60 }, (_, i) => (
          <View
            key={i}
            style={{
              width: step - 2,
              marginRight: 2,
              height: 4,
              borderRadius: 2,
              backgroundColor: i < passed ? ink : faint,
              transform: [{ rotate: '-14deg' }],
            }}
          />
        ))}
      </View>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: -2,
            top: 0,
            transform: [{ translateX: Math.min(passed * step, width - 24) }, { rotate: passed % 2 ? '-10deg' : '6deg' }],
          },
          at,
        ]}
      >
        <Picture art={NEEDLE} box={{ x: 0, y: 0, width: 32, height: 18 }} width={32} />
      </Animated.View>
    </View>
  );
}

function Idle() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useLayout();
  return (
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <View style={{ backgroundColor: theme.field.go.bg, paddingTop: insets.top + 8 }}>
        <View style={{ paddingHorizontal: 20 }}>
          <IconButton icon="x" label="Закрити" on={theme.field.go} onPress={leave} />
        </View>
        <View style={{ height: LAND + 20 }}>
          <Scene colors={theme.scene.go} width={width} />
          <View style={{ position: 'absolute', left: 24, bottom: storkSize(120).ground - storkSize(120).height + 4 }}>
            <Stork size={120} mood="talk" />
          </View>
        </View>
      </View>
      <Zigzag color={theme.scene.go.near} width={width} />
      <View style={{ width: '100%', maxWidth: 520, marginHorizontal: 'auto', gap: 12, padding: 24 }}>
        <T v="title">Таймер не запущено</T>
        <T color={theme.sub}>
          {'Відкрий свій пункт пропуску і натисни «Засікти час у черзі». Він збережеться, і наступного разу буде з чим порівняти.'}
        </T>
        <Button label="Вибрати пункт" onPress={() => router.replace('/border')} style={{ marginTop: 8 }} />
      </View>
      <Brow sky={theme.field.go} />
    </View>
  );
}
