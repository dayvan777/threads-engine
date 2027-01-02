import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, View } from 'react-native';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type Svg from 'react-native-svg';
import { type Card as CardArt, type CardLook, cardOf, type CardShape, flatCard } from '@/art/cards';
import { yearPages } from '@/art/cards/year';
import { Picture } from '@/components/art';
import { Brow } from '@/components/brow';
import { Button, Chip, ChipRow, Chips, IconButton } from '@/components/button';
import { Card } from '@/components/card';
import { Segmented } from '@/components/controls';
import { leave } from '@/components/sheet';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { styleOf } from '@/data/embroidery';
import { cardsOf, type CardId } from '@/domain/share';
import { useDragScroll } from '@/lib/drag-scroll';
import { haptic } from '@/lib/haptics';
import { CAN_SAVE, savePicture, sharePicture, type Shot } from '@/lib/picture';
import { SEND_LABEL, sendText } from '@/lib/send';
import { useActive, useNow, useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { usePlus } from '@/state/plus';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';
import { Looks, PLUS_LOOKS } from './looks';
import { SavedPicture } from './saved';
import { useYear } from '../year/use-year';

const SHAPES: Record<Exclude<CardShape, 'wall'>, string> = { story: 'Сторіс', square: 'Квадрат', sticker: 'Наліпка' };
/** Ширина екрана iPhone у точках картинки. */
const WALL = 1290 / 1080;

type Slide = {
  id: string;
  label: string;
  card: CardArt;
  /** Сторінки року вже мають свої кольори. */ fixed?: boolean;
  shapes: readonly CardShape[];
  words?: string;
};

/** Які картки гортаються: зі стану застосунку або сторінки «Року в дорозі». */
function useSlides(look: CardLook, shape: CardShape): { slides: Slide[]; start: number } {
  const params = useLocalSearchParams<{ what?: string; id?: string; page?: string }>();
  const today = useToday();
  const now = useNow(30_000);
  const me = useActive();
  const { trips, queue, reports, settings } = useStore();
  const style = styleOf(settings.embroidery);
  const recap = useYear();
  const year = params.what === 'year' ? recap : null;
  const list = useMemo(
    () => cardsOf({ trips, me, today, now, queue, reports, tripId: params.id }),
    [trips, me, today, now, queue, reports, params.id],
  );
  const slides = useMemo<Slide[]>(() => {
    if (year)
      return yearPages(year.view, style, year.rows).map(({ id, card }) => ({
        id,
        label: YEAR_LABELS[id],
        card,
        fixed: true,
        shapes: ['story'],
      }));
    return list.map(({ id, label, data, shapes }) => {
      const card = cardOf(data, { look, style, shape: shapes.includes(shape) ? shape : shapes[0] });
      return { id, label, card, shapes, words: id === 'wall' || id === 'map' || id === 'cloth' ? undefined : card.spoken };
    });
  }, [year, list, look, shape, style]);
  const wanted = year ? (params.page ?? 'total') : params.what;
  return {
    slides,
    start: Math.max(
      0,
      slides.findIndex((s) => s.id === (wanted as CardId)),
    ),
  };
}

const YEAR_LABELS = {
  cover: 'Обкладинка',
  days: 'Дні',
  places: 'Країни',
  cloth: 'Рушник',
  months: 'Місяці',
  border: 'Кордон',
  title: 'Титул',
  total: 'Підсумок',
} as const;

/** Патерн: перегляд. Картка, яку видно цілою, під нею вигляд і формат, унизу одна дія. */
export function ShareScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height, gutter, wide } = useLayout();
  const plus = usePlus();
  const [look, setLook] = useState<CardLook>('sky');
  const [shape, setShape] = useState<CardShape>('story');
  const { slides, start } = useSlides(look, shape);
  const [index, setIndex] = useState(start);
  const [shown, setShown] = useState<Shot | null>(null);
  const pictures = useRef(new Map<string, Svg>());

  const at = Math.min(index, slides.length - 1);
  const slide = slides[at];
  const locked = !slide.fixed && !plus && PLUS_LOOKS.includes(look);
  // На лежачому екрані картки гортаються на всю його ширину, а керування лежить поверх них окремим клаптем.
  // На стоячому iPad клапоть закрив би сусідню картку, а внизу місця досить.
  const beside = wide && width > height;
  const edge = Math.max(0, (width - 1120) / 2) + gutter;
  const stage = beside ? { x: edge, width: width - edge * 2 - PANEL } : { x: 0, width };
  // Скільки лишається картці, скаже сам макет. До того беремо приблизно, щоб перший кадр не блимав.
  const [tall, setTall] = useState(height - insets.top - insets.bottom - (beside ? 140 : slide.fixed ? 250 : 340));
  const shot = (): Shot => ({
    svg: pictures.current.get(slide.id) ?? null,
    art: flatCard(slide.card),
    width: slide.card.width,
    height: slide.card.height,
    scale: slide.id === 'wall' ? WALL : 1,
    name: `card-${slide.id}`,
  });
  const go = (i: number) => {
    haptic.tick();
    setIndex(i);
  };

  const share = async () => {
    if (locked) return router.push('/plus?from=look');
    if (!CAN_SAVE) return setShown(shot());
    try {
      await sharePicture(shot());
    } catch {
      showToast('Картинка не вийшла. Спробуй ще раз');
    }
  };
  const save = async () => {
    if (locked) return router.push('/plus?from=look');
    try {
      const done = await savePicture(shot());
      if (done === 'saved') haptic.success();
      showToast(done === 'saved' ? 'Картинка вже у Фото' : 'Щоб зберегти картинку, дозволь додавати фото в Параметрах iPhone');
    } catch {
      showToast('Картинка не збереглась. Спробуй ще раз');
    }
  };

  const shapes = slide.shapes.filter((s) => s !== 'wall') as Exclude<CardShape, 'wall'>[];
  // На iPad місця досить, щоб показати всі назви одразу. На телефоні вони гортаються.
  const Names = wide ? Chips : ChipRow;
  const names = (
    <Names label="Чим поділитись">
      {slides.map((s, i) => (
        <Chip key={s.id} label={s.label} selected={i === at} onPress={() => go(i)} />
      ))}
    </Names>
  );
  const controls = (
    <View style={{ gap: 16 }}>
      {!slide.fixed && (
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
          <Looks value={look} plus={plus} style={styleOf(useStore.getState().settings.embroidery)} onChange={setLook} />
        </View>
      )}
      {!slide.fixed &&
        (shapes.length > 1 ? (
          <Segmented
            label="Формат"
            value={shapes.includes(shape as never) ? (shape as (typeof shapes)[number]) : shapes[0]}
            options={shapes.map((value) => ({ value, label: SHAPES[value] }))}
            onChange={setShape}
          />
        ) : (
          <T v="small" color={theme.sub} center style={{ minHeight: 52, textAlignVertical: 'center', paddingVertical: 16 }}>
            Розмір екрана iPhone, угорі місце для годинника
          </T>
        ))}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          style={{ flex: 1 }}
          kind="go"
          icon={locked ? 'lock-simple-fill' : CAN_SAVE ? 'share-fat-fill' : 'image-square'}
          label={locked ? 'Відкрити в «Їду Плюс»' : CAN_SAVE ? 'Поділитись' : 'Зберегти картинку'}
          onPress={share}
        />
        {CAN_SAVE && !locked && <IconButton size={58} icon="download-simple" label="Зберегти у Фото" onPress={save} />}
        {slide.words && !locked && (
          <IconButton size={58} icon="chat-circle-text" label={SEND_LABEL} onPress={() => sendText(slide.words!)} />
        )}
      </View>
    </View>
  );

  const pager = (
    <View
      style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center' }}
      onLayout={(e) => setTall(Math.round(e.nativeEvent.layout.height) - 44)}
    >
      <Pager slides={slides} index={at} width={width} stage={stage} height={tall} onIndex={setIndex} pictures={pictures.current} />
    </View>
  );

  return (
    <View
      role="main"
      style={{ flex: 1, backgroundColor: theme.paper, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) }}
    >
      <Weave />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: gutter,
          width: '100%',
          maxWidth: 1120,
          marginHorizontal: 'auto',
        }}
      >
        <IconButton icon="x" label="Закрити" keys="Esc" onPress={leave} />
        <T v="h1" style={{ flex: 1 }}>
          Поділитись
        </T>
      </View>
      {beside ? (
        <View style={{ flex: 1 }}>
          {pager}
          <View
            testID="beside"
            pointerEvents="box-none"
            style={{ position: 'absolute', right: edge, top: 0, bottom: 0, justifyContent: 'center' }}
          >
            <Card style={{ width: PANEL, gap: 24 }}>
              {names}
              {controls}
            </Card>
          </View>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {pager}
          <View style={{ paddingHorizontal: gutter, gap: 16, width: '100%', maxWidth: 520, marginHorizontal: 'auto' }}>
            {names}
            {controls}
          </View>
        </View>
      )}
      <Brow />
      {shown && <SavedPicture shot={shown} label={slide.card.spoken} onClose={() => setShown(null)} />}
    </View>
  );
}

const GAP = 18;
const PANEL = 396;
/** Ширшої картки не треба: на телефоні її однаково побачать меншою. */
const WIDEST = 420;

type PagerProps = {
  slides: Slide[];
  index: number;
  width: number;
  /** Де на цій ширині стоїть вибрана картка. */
  stage: { x: number; width: number };
  height: number;
  onIndex: (i: number) => void;
  pictures: Map<string, Svg>;
};

/** Картки віялом: середня рівна, сусідні визирають і нахилені, поки не дійде їхня черга. */
function Pager({ slides, index, width, stage, height, onIndex, pictures }: PagerProps) {
  const calm = useReducedMotion();
  const list = useRef<Animated.ScrollView>(null);
  const x = useSharedValue(0);
  // Усі картки займають однакову колонку, щоб крок гортання був сталий.
  const column = Math.min(stage.width * 0.74, (height * 9) / 16 + 24, WIDEST);
  const step = column + GAP;
  const before = stage.x + (stage.width - column) / 2;
  const settled = useRef(index);
  useDragScroll(list);
  const onScroll = useAnimatedScrollHandler((e) => x.set(e.contentOffset.x));
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.max(0, Math.min(slides.length - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
    if (next === settled.current) return;
    settled.current = next;
    haptic.tick();
    onIndex(next);
  };
  const show = (i: number, animated: boolean) => {
    settled.current = i;
    list.current?.scrollTo({ x: i * step, animated });
  };
  if (settled.current !== index) requestAnimationFrame(() => show(index, !calm));

  return (
    <Animated.ScrollView
      ref={list}
      testID="pager"
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={step}
      disableIntervalMomentum
      scrollEventThrottle={16}
      onScroll={onScroll}
      onMomentumScrollEnd={settle}
      onScrollEndDrag={settle}
      onLayout={() => show(index, false)}
      style={{ width, height: height + 40, flexGrow: 0 }}
      contentContainerStyle={{ paddingLeft: before, paddingRight: width - before - column, gap: GAP, alignItems: 'center' }}
    >
      {slides.map((s, i) => (
        <Turn key={s.id} x={x} at={i * step} step={step} still={calm}>
          <View style={{ width: column, height, alignItems: 'center', justifyContent: 'center' }}>
            {Math.abs(i - index) <= 1 ? (
              <Printed slide={s} width={column} height={height} pictures={pictures} active={i === index} />
            ) : null}
          </View>
        </Turn>
      ))}
    </Animated.ScrollView>
  );
}

function Turn({
  x,
  at,
  step,
  still,
  children,
}: {
  x: SharedValue<number>;
  at: number;
  step: number;
  still: boolean;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const d = (x.get() - at) / step;
    if (still) return { transform: [] };
    return {
      transform: [
        { scale: interpolate(Math.abs(d), [0, 1], [1, 0.9], 'clamp') },
        { translateY: interpolate(Math.abs(d), [0, 1], [0, 14], 'clamp') },
        { rotate: `${interpolate(d, [-1, 0, 1], [4, 0, -4], 'clamp')}deg` },
      ],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Картка як листівка: біла облямівка й тінь. Наліпка лежить просто на тканині. */
function Printed({
  slide,
  width,
  height,
  pictures,
  active,
}: {
  slide: Slide;
  width: number;
  height: number;
  pictures: Map<string, Svg>;
  active: boolean;
}) {
  const theme = useTheme();
  const { card } = slide;
  const art = useMemo(() => flatCard(card), [card]);
  const sticker = card.width / card.height > 1.05;
  const rim = sticker ? 0 : 5;
  const k = Math.min((width - rim * 2) / card.width, (height - rim * 2 - 10) / card.height);
  const [w, h] = [card.width * k, card.height * k];
  return (
    <View
      accessible={active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'yes' : 'no-hide-descendants'}
      accessibilityRole="image"
      accessibilityLabel={`${slide.label}. ${card.spoken}`}
      style={
        sticker
          ? undefined
          : {
              padding: rim,
              borderRadius: 26,
              borderCurve: 'continuous',
              backgroundColor: '#FFFFFF',
              boxShadow: `0px 5px 0px ${theme.edge}, ${theme.shadow}`,
            }
      }
    >
      <View style={{ width: w, height: h, borderRadius: sticker ? 0 : 22, borderCurve: 'continuous', overflow: 'hidden' }}>
        <Picture
          ref={(node) => {
            if (node) pictures.set(slide.id, node);
            else pictures.delete(slide.id);
          }}
          art={art}
          box={{ x: 0, y: 0, width: card.width, height: card.height }}
          width={w}
          height={h}
        />
      </View>
    </View>
  );
}
