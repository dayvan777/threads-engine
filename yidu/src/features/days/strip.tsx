import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type NativeScrollEvent, Pressable, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { Mood } from '@/art/stork';
import { LAND } from '@/art/scene';
import { IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Scene } from '@/components/scene';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { LIMIT, type Stay, WINDOW } from '@/domain/schengen';
import { type Trip, tripEndBy, tripStart } from '@/domain/travel';
import { slider } from '@/lib/a11y';
import type { Day } from '@/lib/dates';
import { useDragScroll } from '@/lib/drag-scroll';
import { haptic } from '@/lib/haptics';
import { dayMonthShort, weekdayShort } from '@/lib/uk';
import { type FieldColors, radius, type SceneColors, useTheme } from '@/theme';
import { MARK, stripLayout } from './strip-layout';

const WEB = process.env.EXPO_OS === 'web';
/** Скільки точок пальцем на один день. Риски дрібніші за палець, тому рух ширший за малюнок. */
const STEP = 6;
const BACK = 180;
const AHEAD = 365;
/** Дорога: риски, під ними підписи. */
const HEIGHT = 30;
const TOP = 14;
const LABELS = 24;
export const ROAD = TOP + HEIGHT + LABELS + 10;
const LABEL = 52;
/** Лелека по коліна в землі виглядав би сумно: він стоїть на самому узбіччі. */
const TALL = 112;
const STAND = 5;

type Props = {
  day: Day;
  today: Day;
  /** Поїздки цієї людини: їхні країни шкала називає, коли до них доходиш. */
  trips: readonly Trip[];
  stays: readonly Stay[];
  until: Day | null;
  opensOn: Day | null;
  used: number;
  colors: FieldColors;
  scene: SceneColors;
  mood: Mood;
  /** Висота сонця над обрієм, від 0 до 1. */
  sun: number;
  /** Скільки пейзаж виступає за поля екрана з кожного боку. */
  bleed: number;
  onChange: (day: Day) => void;
  /** Що сказати VoiceOver про вибраний день. */
  valueText: string;
};

/**
 * Дорога часу: ліворуч від лелеки 180 днів, які рахує правило, праворуч дні, які ще можна бути.
 * Тягнеш її, лелека йде, а старі дні виходять за лівий край: це і є правило 90/180.
 */
export function TimeStrip({ day, today, trips, stays, until, opensOn, used, colors, scene, mood, sun, bleed, onChange, valueText }: Props) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [cheer, setCheer] = useState(0);
  /** Пройдений шлях: з ним рухаються і пагорби, і ноги. */
  const way = useSharedValue(0);
  const scroll = useRef<ScrollViewInstance>(null);
  /** День, який шкала показує зараз. */
  const shown = useRef(day);
  /** Шкала їде сама до цього дня: проміжні дні не повідомляємо. */
  const target = useRef<Day | null>(null);
  /** Вкладку сховали. Браузер тоді скидає прокрутку, і це не палець людини. */
  const hidden = useRef(true);

  const first = today - BACK;
  const last = today + AHEAD;
  const offset = (d: Day) => (d - first) * STEP;
  const s = useMemo(
    () => stripLayout({ stays, day, now: today, until, opensOn, width, height: HEIGHT }),
    [stays, day, today, until, opensOn, width],
  );

  useEffect(() => {
    if (width === 0) return;
    scroll.current?.scrollTo({ x: offset(shown.current), animated: false });
    // Лише коли змінилась ширина: далі позицією керує людина.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  useEffect(() => {
    if (day === shown.current || width === 0) return;
    target.current = day;
    shown.current = day;
    // Рисунок уже стоїть на потрібному дні, тож невидиму прокрутку переставляємо одразу. Лелека доходить сам.
    scroll.current?.scrollTo({ x: offset(day), animated: false });
    way.set(
      calm
        ? offset(day) - offset(today)
        : withTiming(offset(day) - offset(today), { duration: Math.min(900, 180 + Math.abs(offset(day) - offset(today) - way.get()) * 2) }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const onLayout = (next: number) => {
    if (next === 0) {
      hidden.current = true;
      return;
    }
    if (hidden.current && next === width) scroll.current?.scrollTo({ x: offset(shown.current), animated: false });
    hidden.current = false;
    setWidth(next);
  };

  const release = useCallback(() => {
    target.current = null;
  }, []);
  useDragScroll(scroll, release);

  const onScroll = ({ contentOffset: { x }, layoutMeasurement: { width: seen } }: NativeScrollEvent) => {
    // Останню подію прокрутки браузер шле із запізненням: вкладку вже сховали, а звістка про це ще в дорозі.
    if (hidden.current || seen === 0) return;
    const next = Math.min(last, Math.max(first, first + Math.round(x / STEP)));
    if (target.current !== null) {
      if (next === target.current) target.current = null;
      return;
    }
    way.set(x - offset(today));
    if (next === shown.current) return;
    shown.current = next;
    // На «сьогодні» і на початку поїздки шкала відчутно «клацає».
    const landmark = next === today || trips.some((t) => tripStart(t) === next);
    haptic[landmark ? 'tap' : 'tick']();
    onChange(next);
  };

  const a11y = slider({
    label: 'Шкала часу. Гортай, щоб побачити інший день',
    text: valueText,
    now: day,
    min: first,
    max: last,
    onChange,
    page: 30,
    home: today,
  });

  const moved = day !== today;
  const there = moved ? trips.find((t) => day >= tripStart(t) && day <= tripEndBy(t, trips, today, day)) : undefined;
  const text = moved ? `${there ? country(there.country).name : weekdayShort(day)}, ${dayMonthShort(day)}` : 'Сьогодні';
  const stork = storkSize(TALL);
  const words = (
    <T v="strong" color={theme.dark ? theme.paper : theme.ink} maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ flexShrink: 1 }}>
      {text}
    </T>
  );
  const bubble = { height: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
  const cloth = { face: '#FFFFFF', edge: scene.cloudEdge, seam: scene.cloudEdge, radius: radius.m, thick: 4, plain: true };

  return (
    <View>
      <View {...(WEB ? null : a11y)} onLayout={(e) => onLayout(e.nativeEvent.layout.width)} style={{ height: LAND + ROAD }}>
        {width > 0 && (
          <View aria-hidden pointerEvents="none">
            <View style={{ height: LAND, marginHorizontal: -bleed }}>
              <Scene colors={scene} width={width + bleed * 2} x={way} sun={sun} />
            </View>
            <View style={{ height: ROAD, marginHorizontal: -bleed, paddingHorizontal: bleed, backgroundColor: scene.road }}>
              <Svg width={width} height={HEIGHT} style={{ marginTop: TOP }}>
                <Path d={s.empty} fill={scene.onRoad} opacity={0.26} />
                <Path d={s.planned} fill={scene.used} opacity={0.6} />
                <Path d={s.past} fill={scene.used} />
                <Path d={s.free} fill={scene.onRoad} />
                {s.mark && <Path d={`M${s.mark.x - 1.5} ${HEIGHT - MARK}h3V${HEIGHT}h-3z`} fill={scene.onRoad} />}
              </Svg>
              <View
                style={{
                  position: 'absolute',
                  left: bleed + s.pointer - 2,
                  top: 0,
                  width: 4,
                  height: TOP + HEIGHT,
                  backgroundColor: scene.onRoad,
                  borderBottomLeftRadius: 2,
                  borderBottomRightRadius: 2,
                }}
              />
              <View style={{ height: LABELS, justifyContent: 'flex-end' }}>
                <T v="meta" color={scene.onRoad} style={{ position: 'absolute', left: 0, bottom: 0 }}>
                  {dayMonthShort(day - WINDOW + 1)}
                </T>
                <T
                  v="metaStrong"
                  color={scene.used}
                  center
                  style={{ width: s.pointer, paddingLeft: LABEL * 0.6, fontVariant: ['tabular-nums'] }}
                >
                  {`використано ${used} з ${LIMIT}`}
                </T>
                {s.mark && (
                  <T
                    v="metaStrong"
                    color={scene.onRoad}
                    center
                    numberOfLines={1}
                    style={{ position: 'absolute', bottom: 0, width: LABEL, left: Math.min(s.mark.x - LABEL / 2, width - LABEL + 8) }}
                  >
                    {dayMonthShort(s.mark.day)}
                  </T>
                )}
              </View>
            </View>
            <Stork
              size={TALL}
              mood={mood}
              stride={way}
              cheer={cheer}
              style={{ position: 'absolute', left: s.pointer - stork.feet, top: LAND + STAND - stork.ground }}
            />
          </View>
        )}
        <ScrollView
          ref={scroll}
          testID="strip"
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          snapToInterval={STEP}
          decelerationRate="fast"
          onScrollBeginDrag={release}
          onScroll={(e) => onScroll(e.nativeEvent)}
          style={
            {
              position: 'absolute',
              top: LAND - TALL,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: radius.s,
              cursor: 'grab',
              userSelect: 'none',
            } as object
          }
          {...(WEB ? a11y : null)}
        >
          <View style={{ width: width + (last - first) * STEP }} />
        </ScrollView>
      </View>
      {width > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: LAND - TALL - 12, height: TALL, pointerEvents: 'box-none' }}>
          <View style={{ position: 'absolute', right: width - s.pointer + 8, top: 0, maxWidth: s.pointer - 8 }}>
            {moved ? (
              <Press accessibilityLabel="Повернутись до сьогодні" onPress={() => onChange(today)} patch={cloth} face={bubble}>
                {words}
                <Icon name="arrow-counter-clockwise" size={18} color={theme.dark ? theme.paper : theme.ink} />
              </Press>
            ) : (
              <View
                aria-hidden
                style={{
                  marginBottom: 4,
                  borderRadius: radius.m,
                  backgroundColor: cloth.face,
                  boxShadow: `0px 4px 0px ${cloth.edge}`,
                  ...bubble,
                }}
              >
                {words}
              </View>
            )}
            {/* Хвостик репліки: дату каже лелека. */}
            <View
              aria-hidden
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: -5,
                top: 15,
                width: 12,
                height: 12,
                borderRadius: 3,
                backgroundColor: cloth.face,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
          <Pressable
            aria-hidden
            focusable={false}
            tabIndex={-1}
            accessible={false}
            onPress={() => {
              haptic.clack();
              setCheer((n) => n + 1);
            }}
            style={{ position: 'absolute', left: s.pointer - 8, top: 4, width: 52, height: 52 }}
          />
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -8,
              flexDirection: 'row',
              justifyContent: 'space-between',
              pointerEvents: 'box-none',
            }}
          >
            <IconButton
              icon="caret-left"
              label="На день раніше"
              feel="tick"
              on={colors}
              disabled={day <= first}
              onPress={() => onChange(day - 1)}
            />
            <IconButton
              icon="caret-right"
              label="На день пізніше"
              feel="tick"
              on={colors}
              disabled={day >= last}
              onPress={() => onChange(day + 1)}
            />
          </View>
        </View>
      )}
    </View>
  );
}
