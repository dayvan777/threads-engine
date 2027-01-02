import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { sewButton } from '@/art/scene';
import { Amount } from '@/components/amount';
import { Picture } from '@/components/art';
import { T } from '@/components/text';
import type { Crossing } from '@/data/crossings';
import type { Direction, Mode } from '@/domain/changes';
import { bestHour, levelOf, sampleWait } from '@/domain/queues';
import { sayForecast } from '@/domain/say';
import { slider } from '@/lib/a11y';
import { haptic } from '@/lib/haptics';
import { clockTime, duration } from '@/lib/uk';
import { useWidth } from '@/lib/width';
import { radius, useTheme } from '@/theme';

const HOUR = 3_600_000;
const HEIGHT = 132;
/** Місце праворуч для підписів осі. */
const AXIS = 44;
const PIN = 11;
const CLOTH = { go: 'blue', warn: 'yellow', stop: 'red' } as const;
const isNight = (at: number) => {
  const hour = new Date(at).getHours();
  return hour >= 22 || hour < 6;
};

/** Наступна доба по годинах: спершу відповідь, коли їхати, далі графік, де її видно. */
export function Forecast({ crossing, mode, direction, now }: { crossing: Crossing; mode: Mode; direction: Direction; now: number }) {
  const theme = useTheme();
  const [width, onLayout] = useWidth();
  const first = Math.floor(now / HOUR) * HOUR;
  const points = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        at: first + i * HOUR,
        minutes: sampleWait(crossing, mode, direction, i === 0 ? Math.max(first, now) : first + i * HOUR),
      })),
    // Поточна година оновлюється разом із `first`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [crossing, mode, direction, first],
  );
  const best = bestHour(points);
  const answer = sayForecast(points);
  // Поки людина не торкнулась графіка, він показує найкращу годину.
  const home = best ? points.findIndex((p) => p.at === best.at) : 0;
  const [touched, setPicked] = useState<number | null>(null);
  const picked = touched ?? home;
  // Ніч затінено: поруч із годиною одразу видно, чи це темрява. За добу ночей буває дві.
  const nights = points.reduce<[number, number][]>((all, p, i) => {
    if (!isNight(p.at)) return all;
    const last = all[all.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else all.push([i, i]);
    return all;
  }, []);
  const top = Math.max(180, ...points.map((p) => p.minutes ?? 0));
  const step = Math.max(0, width - AXIS) / points.length;
  const heightOf = (minutes: number) => (minutes / top) * (HEIGHT - PIN * 2 - 4);
  const pin = useMemo(
    () => sewButton(PIN, { face: theme.patch.navy.face, edge: theme.patch.navy.edge, thread: theme.patch.navy.ink, thick: 3 }),
    [theme],
  );

  const select = (index: number) => {
    const next = Math.max(0, Math.min(points.length - 1, index));
    if (next === picked) return;
    haptic.tick();
    setPicked(next);
  };
  const follow = (x: number) => step > 0 && select(Math.floor(x / step));
  // Рух убік читає графік, рух угору гортає сторінку.
  const pan = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onUpdate((e) => follow(e.x));
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => follow(e.x));
  const hover = Gesture.Hover()
    .runOnJS(true)
    .onUpdate((e) => follow(e.x))
    .onEnd(() => setPicked(null));

  const point = points[picked];
  // Слово «приклад» стоїть у самому графіку, щоб не загубитись на знімку екрана.
  const label = picked === 0 ? 'Приклад, зараз' : `Приклад, о ${clockTime(point.at)}`;
  const value = point.minutes === null ? 'зачинено' : duration(point.minutes);

  return (
    <View style={{ gap: 16 }}>
      {answer && (
        <View style={{ gap: 2 }}>
          <T v="h2">{answer.title}</T>
          <T color={theme.sub}>{answer.line}</T>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <T color={theme.sub}>{label}</T>
        <Amount v="row" steady>
          {value}
        </Amount>
      </View>
      <GestureDetector gesture={Gesture.Race(pan, tap, hover)}>
        <View
          {...slider({
            label: 'Черга по годинах на наступну добу',
            text: `${label}: ${value}`,
            now: picked,
            min: 0,
            max: points.length - 1,
            onChange: select,
            page: 6,
            home: 0,
          })}
          onLayout={onLayout}
          style={{ height: HEIGHT }}
        >
          {width > 0 &&
            nights.map(([from, to]) => (
              <View
                key={from}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: from * step,
                  width: (to - from + 1) * step,
                  top: 0,
                  bottom: 0,
                  borderRadius: radius.s,
                  backgroundColor: theme.fill,
                }}
              />
            ))}
          {[60, 180].map((m) => (
            <View
              key={m}
              pointerEvents="none"
              style={{ position: 'absolute', left: 0, right: 0, bottom: heightOf(m), height: 1, backgroundColor: theme.line }}
            >
              <T
                v="meta"
                color={theme.sub}
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: -8,
                  backgroundColor: theme.card,
                  paddingLeft: 8,
                  width: AXIS,
                  textAlign: 'right',
                }}
              >
                {duration(m)}
              </T>
            </View>
          ))}
          {width > 0 &&
            points.map((p, i) => (
              <View
                key={p.at}
                style={{
                  position: 'absolute',
                  left: i * step + 1,
                  bottom: 0,
                  width: Math.max(2, step - 2),
                  height: p.minutes === null ? 4 : Math.max(8, heightOf(p.minutes)),
                  borderRadius: 4,
                  borderBottomWidth: p.minutes === null ? 0 : 3,
                  borderBottomColor: p.minutes === null ? undefined : theme.patch[CLOTH[levelOf(p.minutes)]].edge,
                  backgroundColor: p.minutes === null ? theme.fillStrong : theme.patch[CLOTH[levelOf(p.minutes)]].face,
                  opacity: i === picked ? 1 : 0.42,
                }}
              />
            ))}
          {width > 0 && (
            // Ґудзик сидить на стовпчику вибраної години.
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: picked * step + step / 2 - PIN,
                bottom: Math.min(HEIGHT - PIN * 2, Math.max(4, heightOf(point.minutes ?? 0) + 2)),
              }}
            >
              <Picture art={pin} box={{ x: -PIN, y: -PIN, width: PIN * 2, height: PIN * 2 + 3 }} width={PIN * 2} />
            </View>
          )}
        </View>
      </GestureDetector>
      <View style={{ height: 16 }} aria-hidden>
        {[0, 6, 12, 18].map((i) => (
          <T key={i} v="meta" color={theme.sub} style={{ position: 'absolute', left: i * step, fontVariant: ['tabular-nums'] }}>
            {i === 0 ? 'зараз' : clockTime(points[i].at)}
          </T>
        ))}
      </View>
    </View>
  );
}
