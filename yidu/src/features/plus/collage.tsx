import { memo, type ReactNode, useMemo, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, View, type ViewStyle } from 'react-native';
import Animated, { FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { cardOf, clothGround, flatCard } from '@/art/cards';
import { AppIcon } from '@/components/app-icon';
import { Picture } from '@/components/art';
import { Press } from '@/components/press';
import { Stitched } from '@/components/stitched';
import { T } from '@/components/text';
import { type Style, STYLES } from '@/data/embroidery';
import { cardsOf } from '@/domain/share';
import { overview } from '@/domain/travel';
import { useDragScroll } from '@/lib/drag-scroll';
import { daysWord } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { radius, RING, useTheme } from '@/theme';
import { Scrap, strap } from './scrap';

const WIDGET = 142;
const CARD = 108;

/** Клапті виходять один за одним, і за секунду все на місці. */
const drop = (order: number) =>
  FadeInUp.duration(320)
    .delay(80 + order * 150)
    .reduceMotion(ReduceMotion.System);

/** Живий приклад: віджет, картка й іконка у вибраній вишивці, з числом самої людини. */
export function Collage({ style }: { style: Style }) {
  const today = useToday();
  const me = useActive();
  const { trips, queue, reports } = useStore();
  const o = overview(trips, me, today, today);
  // Понад ліміт хвалитись нічим: тоді показуємо, як виглядає повний запас.
  const number = o.over > 0 || o.days === 0 ? 90 : o.days;
  const card = useMemo(() => {
    const list = cardsOf({ trips, me, today, now: Date.now(), queue, reports });
    const data = (list.find((c) => c.id === 'cloth') ?? list.find((c) => c.id === 'wall') ?? list[0]).data;
    return cardOf(data, { look: 'cloth', shape: 'story', style });
  }, [trips, me, today, queue, reports, style]);
  const art = useMemo(() => flatCard(card), [card]);
  const tall = (CARD * card.height) / card.width;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${style.title} вишивка на віджеті, картці для сторіс та іконці`}
      style={{ height: 212, width: '100%', maxWidth: 340, alignSelf: 'center' }}
    >
      <Leaf order={1} at={{ right: 12, top: 2 }} turn="5deg">
        <Paper round={16}>
          <Picture art={art} box={{ x: 0, y: 0, width: card.width, height: card.height }} width={CARD} height={tall} />
        </Paper>
      </Leaf>
      <Leaf order={0} at={{ left: 8, top: 14 }} turn="-4deg">
        <Widget style={style} number={number} />
      </Leaf>
      <Leaf order={2} at={{ left: 124, top: 138 }} turn="7deg">
        <Paper round={17}>
          <AppIcon size={60} />
        </Paper>
      </Leaf>
    </View>
  );
}

/** Рух і нахил на різних шарах: поява міняє своє зміщення, а нахил лишається. */
function Leaf({ order, at, turn, children }: { order: number; at: ViewStyle; turn: string; children: ReactNode }) {
  return (
    <Animated.View entering={drop(order)} style={{ position: 'absolute', ...at }}>
      <View style={{ transform: [{ rotate: turn }] }}>{children}</View>
    </Animated.View>
  );
}

function Paper({ children, round }: { children: ReactNode; round: number }) {
  const theme = useTheme();
  return (
    <View
      style={{
        padding: 4,
        borderRadius: round + 4,
        borderCurve: 'continuous',
        backgroundColor: '#FFFFFF',
        boxShadow: `0px 4px 0px ${theme.dark ? '#0A1020' : '#C6D0E0'}, ${theme.shadow}`,
      }}
    >
      <View style={{ borderRadius: round, borderCurve: 'continuous', overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

/** Малий віджет, вишитий вибраною вишивкою. */
const Widget = memo(function Widget({ style, number }: { style: Style; number: number }) {
  const theme = useTheme();
  const c = clothGround(style);
  const strip = useMemo(() => strap(style, 1.9, WIDGET), [style]);
  return (
    <View
      style={{
        width: WIDGET,
        height: WIDGET,
        borderRadius: 31,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: c.bg,
        boxShadow: `0px 4px 0px ${theme.dark ? '#0A1020' : '#C6D0E0'}, ${theme.shadow}`,
      }}
    >
      <View style={{ paddingLeft: 16, paddingTop: 12 }}>
        <T v="metaStrong" color={c.sub} maxFontSizeMultiplier={1}>
          Можна бути ще
        </T>
        <View style={{ height: 46, marginTop: 4 }}>
          {/* Нова вишивка: число вишивається наново. */}
          <Stitched key={style.id} colors={c} width={WIDGET - 32} height={42} sew>
            {number}
          </Stitched>
        </View>
        <T v="metaStrong" color={c.ink} maxFontSizeMultiplier={1}>
          {`${daysWord(number)} поспіль`}
        </T>
      </View>
      <View style={{ position: 'absolute', left: 0, bottom: 0 }}>
        <Picture art={strip.art} box={strip.box} width={WIDGET} />
      </View>
    </View>
  );
});

const SWATCH = 46;

/** Десять тканин у ряд. Дотик перешиває все, що вище. */
export function Fabrics({ value, onChange }: { value: Style; onChange: (style: Style) => void }) {
  const theme = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  useDragScroll(ref);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -24, marginVertical: -RING, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 24 - RING, paddingVertical: RING }}
    >
      <View role="radiogroup" accessibilityLabel="Приміряти вишивку" style={{ flexDirection: 'row', gap: 4 }}>
        {STYLES.map((s) => {
          const on = s.id === value.id;
          return (
            <View
              key={s.id}
              style={{
                padding: 3,
                borderRadius: radius.m + 5,
                borderCurve: 'continuous',
                borderWidth: 3,
                borderColor: on ? theme.ink : 'transparent',
              }}
            >
              <Press
                feel="tick"
                onPress={() => onChange(s)}
                accessibilityRole="radio"
                aria-checked={on}
                accessibilityLabel={s.title}
                tip={s.title}
                patch={{
                  face: s.cloth,
                  edge: theme.dark ? '#0A1020' : '#C6D0E0',
                  seam: s.main[0],
                  radius: radius.m,
                  thick: 3,
                  plain: true,
                }}
                face={{ width: SWATCH, height: SWATCH, overflow: 'hidden' }}
              >
                <Scrap style={s} size={SWATCH} />
              </Press>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
