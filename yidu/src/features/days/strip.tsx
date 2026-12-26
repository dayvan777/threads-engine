import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { LIMIT, type Stay, WINDOW } from '@/domain/schengen';
import { type Trip, tripEndBy, tripStart } from '@/domain/travel';
import { slider } from '@/lib/a11y';
import type { Day } from '@/lib/dates';
import { useDragScroll } from '@/lib/drag-scroll';
import { haptic } from '@/lib/haptics';
import { dayMonthShort, weekdayShort } from '@/lib/uk';
import { type FieldColors, HIT, radius } from '@/theme';
import { MARK, pillLeft, stripLayout } from './strip-layout';

const WEB = process.env.EXPO_OS === 'web';
/** Скільки точок пальцем на один день. Риски дрібніші за палець, тому рух ширший за малюнок. */
const STEP = 6;
const BACK = 180;
const AHEAD = 365;
const HEIGHT = 56;
/** Рядок підписів під рисками. */
const LABELS = 24;
/** Просвіт між табличкою і рисками. */
const NECK = 10;
const LABEL = 52;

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
  onChange: (day: Day) => void;
  /** Що сказати VoiceOver про вибраний день. */
  valueText: string;
};

/**
 * Шкала часу: ліворуч від вказівника 180 днів, які рахує правило, праворуч дні, які ще можна бути.
 * Тягнеш її, і старі дні виходять за лівий край: це і є правило 90/180.
 */
export function TimeStrip({ day, today, trips, stays, until, opensOn, used, colors, onChange, valueText }: Props) {
  const [width, setWidth] = useState(0);
  const [pill, setPill] = useState(104);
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
  const s = useMemo(() => stripLayout({ stays, day, now: today, until, opensOn, width, height: HEIGHT }), [stays, day, today, until, opensOn, width]);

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
    // Рисунок уже стоїть на потрібному дні, тож невидиму прокрутку переставляємо одразу.
    scroll.current?.scrollTo({ x: offset(day), animated: false });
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

  const onScroll = (x: number) => {
    if (hidden.current) return;
    const next = Math.min(last, Math.max(first, first + Math.round(x / STEP)));
    if (target.current !== null) {
      if (next === target.current) target.current = null;
      return;
    }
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
  const plate = {
    position: 'absolute' as const,
    left: pillLeft({ pointer: s.pointer, pill, width, edge: HIT + 8 }),
    top: 0,
    height: HIT,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.solid,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  };
  const words = (
    <T v="strong" color={colors.onSolid} maxFontSizeMultiplier={1.2} numberOfLines={1}>
      {text}
    </T>
  );
  const ink = colors.ink;

  return (
    <View>
      <View style={{ height: HIT, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconButton icon="caret-left" label="На день раніше" feel="tick" color={ink} bg={colors.chip} disabled={day <= first} onPress={() => onChange(day - 1)} />
        <IconButton icon="caret-right" label="На день пізніше" feel="tick" color={ink} bg={colors.chip} disabled={day >= last} onPress={() => onChange(day + 1)} />
        {width > 0 &&
          (moved ? (
            <Press accessibilityLabel="Повернутись до сьогодні" onPress={() => onChange(today)} onLayout={(e) => setPill(e.nativeEvent.layout.width)} style={plate}>
              {words}
              <Icon name="arrow-counter-clockwise" size={18} color={colors.onSolid} />
            </Press>
          ) : (
            <View aria-hidden onLayout={(e) => setPill(e.nativeEvent.layout.width)} style={plate}>
              {words}
            </View>
          ))}
      </View>
      <View {...(WEB ? null : a11y)} onLayout={(e) => onLayout(e.nativeEvent.layout.width)} style={{ height: NECK + HEIGHT + LABELS }}>
        {width > 0 && (
          <View aria-hidden pointerEvents="none">
            <Svg width={width} height={HEIGHT} style={{ marginTop: NECK }}>
              <Path d={s.empty} fill={ink} opacity={0.32} />
              <Path d={s.planned} fill={ink} opacity={0.55} />
              <Path d={s.past + s.free} fill={ink} />
              {s.mark && <Path d={`M${s.mark.x - 1.5} ${HEIGHT - MARK}h3V${HEIGHT}h-3z`} fill={ink} />}
            </Svg>
            <View style={{ position: 'absolute', left: s.pointer - 2, top: -4, width: 4, height: NECK + HEIGHT + 4, backgroundColor: ink, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} />
            <View style={{ height: LABELS, justifyContent: 'flex-end' }}>
              <T v="meta" color={colors.sub} style={{ position: 'absolute', left: 0, bottom: 0 }}>
                {dayMonthShort(day - WINDOW + 1)}
              </T>
              <T v="metaStrong" color={ink} center style={{ width: s.pointer, paddingLeft: LABEL * 0.6, fontVariant: ['tabular-nums'] }}>
                {`використано ${used} з ${LIMIT}`}
              </T>
              {s.mark && (
                <T v="metaStrong" color={ink} center numberOfLines={1} style={{ position: 'absolute', bottom: 0, width: LABEL, left: Math.min(s.mark.x - LABEL / 2, width - LABEL + 8) }}>
                  {dayMonthShort(s.mark.day)}
                </T>
              )}
            </View>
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
          onScroll={(e) => onScroll(e.nativeEvent.contentOffset.x)}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.s, cursor: 'grab', userSelect: 'none' } as object}
          {...(WEB ? a11y : null)}
        >
          <View style={{ width: width + (last - first) * STEP }} />
        </ScrollView>
      </View>
    </View>
  );
}
