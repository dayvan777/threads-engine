import { Redirect, router } from 'expo-router';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Layer } from '@/art/cards';
import { type YearPage, yearPages } from '@/art/cards/year';
import { Picture } from '@/components/art';
import { Brow } from '@/components/brow';
import { Button, IconButton } from '@/components/button';
import { leave } from '@/components/sheet';
import { Stork } from '@/components/stork';
import { Weave } from '@/components/weave';
import { styleOf } from '@/data/embroidery';
import { STORK } from '@/art/stork';
import { haptic } from '@/lib/haptics';
import { useStore } from '@/state/store';
import { type FieldColors, time, useTheme } from '@/theme';
import { useYear } from './use-year';

/** Кнопки на кольоровій сторінці: темні на світлому, білі на темному. */
const ON_DARK: FieldColors = {
  bg: 'transparent',
  ink: '#FFFFFF',
  sub: '#FFFFFF',
  line: 'rgba(255,255,255,0.3)',
  chip: 'rgba(255,255,255,0.16)',
  chipEdge: 'rgba(0,0,0,0.22)',
  solid: '#FFCB3D',
  solidEdge: '#B98309',
  onSolid: '#161F30',
};
const ON_LIGHT: FieldColors = {
  bg: 'transparent',
  ink: '#161F30',
  sub: '#161F30',
  line: 'rgba(22,31,48,0.2)',
  chip: '#FFFFFF',
  chipEdge: '#C9C2B4',
  solid: '#2567DE',
  solidEdge: '#1948A3',
  onSolid: '#FFFFFF',
};

const ASPECT = 9 / 16;

/** «Рік у дорозі»: сторінки змінюються дотиком, сама жодна не тікає. */
export function YearScreen() {
  const recap = useYear();
  const settings = useStore((s) => s.settings);
  const style = styleOf(settings.embroidery);
  const pages = useMemo(() => (recap ? yearPages(recap.view, style, recap.rows) : []), [recap, style]);
  const [index, setIndex] = useState(0);
  // За посиланням сюди можна зайти й без поїздок. Тоді розповідати нічого.
  if (!pages.length) return <Redirect href="/" />;
  const last = pages.length - 1;
  const to = (next: number) => {
    if (next < 0 || next > last) return;
    if (pages[next].id === 'title') haptic.success();
    else haptic.tick();
    setIndex(next);
  };
  return <Story key="story" pages={pages} index={index} onIndex={to} />;
}

function Story({ pages, index, onIndex }: { pages: YearPage[]; index: number; onIndex: (i: number) => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: full, height: tall } = useWindowDimensions();
  const page = pages[index];
  const last = index === pages.length - 1;
  // На великому екрані сторінка лежить листівкою на тканині.
  const framed = full > tall * 0.7;
  const height = framed ? Math.min(tall - 48, 920) : tall;
  const width = Math.min(full, Math.round(height * 0.56));
  const k = width / page.card.width;
  const cardHeight = width / ASPECT;
  const bar = (framed ? 0 : insets.top) + 12;
  // Угорі картки порожнє місце під кнопки Instagram: тут його займають наші смужки.
  const top = Math.min(Math.max(bar + 64 - 250 * k, height - cardHeight - 40), bar + 72 - 200 * k);
  const on = page.dark ? ON_DARK : ON_LIGHT;

  useEffect(() => {
    if (process.env.EXPO_OS !== 'web') return;
    const press = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') onIndex(index + 1);
      if (e.key === 'ArrowLeft') onIndex(index - 1);
      if (e.key === 'Escape') leave();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [index, onIndex]);

  const tap = (e: GestureResponderEvent) => onIndex(index + (e.nativeEvent.pageX - (full - width) / 2 < width * 0.3 ? -1 : 1));
  const tint = { backgroundColor: page.sky, transitionProperty: 'backgroundColor', transitionDuration: time.slow } as const;

  return (
    <Animated.View
      role="main"
      style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, framed ? { backgroundColor: theme.paper } : tint]}
    >
      {framed && <Weave />}
      <Animated.View
        style={[
          { width, height, overflow: 'hidden' },
          framed && { borderRadius: 32, borderCurve: 'continuous', boxShadow: `0px 6px 0px ${theme.edge}, ${theme.shadow}` },
          tint,
        ]}
      >
        <Animated.View
          key={page.id}
          entering={FadeIn.duration(time.base).reduceMotion(ReduceMotion.System)}
          exiting={FadeOut.duration(time.quick).reduceMotion(ReduceMotion.System)}
          style={StyleSheet.absoluteFill}
        >
          {/* Низ сторінки тягнеться до краю екрана: дорога, стіл або сама тканина. */}
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: Math.max(top + cardHeight - 2, 0),
              bottom: 0,
              backgroundColor: page.ground,
            }}
          />
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={page.card.spoken}
            style={{ position: 'absolute', left: 0, top, width, height: cardHeight }}
          >
            <Layers page={page} k={k} />
          </View>
          {/* Дотик лежить поверх малюнка, а не навколо: інакше разом із ним від VoiceOver ховається й опис сторінки. */}
          <Pressable aria-hidden accessible={false} focusable={false} tabIndex={-1} onPress={tap} style={StyleSheet.absoluteFill} />
        </Animated.View>

        <View style={{ position: 'absolute', left: 0, right: 0, top: bar, paddingHorizontal: 16, gap: 10, pointerEvents: 'box-none' }}>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Сторінка ${index + 1} з ${pages.length}`}
            style={{ flexDirection: 'row', gap: 5 }}
          >
            {pages.map((p, i) => (
              <View key={p.id} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: on.ink, opacity: i <= index ? 1 : 0.28 }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <IconButton icon="x" label="Закрити" keys="Esc" on={on} onPress={leave} />
          </View>
        </View>

        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: Math.max(framed ? 0 : insets.bottom, 16) + 4,
            paddingHorizontal: 20,
            flexDirection: 'row',
            gap: 10,
          }}
        >
          {last ? (
            <>
              <Button
                style={{ flex: 1 }}
                on={on}
                kind="go"
                icon="share-fat-fill"
                label="Поділитись роком"
                onPress={() => router.push('/share?what=year&page=total')}
              />
              <IconButton size={54} icon="arrow-counter-clockwise" label="Спочатку" on={on} onPress={() => onIndex(0)} />
            </>
          ) : (
            <>
              <IconButton
                size={54}
                icon="share-fat"
                label="Поділитись цією сторінкою"
                on={on}
                onPress={() => router.push(`/share?what=year&page=${page.id}`)}
              />
              <Button
                style={{ flex: 1 }}
                on={on}
                kind="go"
                icon="arrow-right"
                label={index === 0 ? 'Поглянути' : 'Далі'}
                onPress={() => onIndex(index + 1)}
              />
            </>
          )}
        </View>
      </Animated.View>
      <Brow sky={!framed && { bg: page.sky, ink: on.ink }} />
    </Animated.View>
  );
}

/** Скільки шарів з'являється раніше: рухомі виходять по черзі, нерухоме тло вже на місці. */
function Layers({ page, k }: { page: YearPage; k: number }) {
  let order = 0;
  return page.card.layers.map((layer, i) => {
    const turn = layer.move === 'still' ? 0 : ++order;
    return <Piece key={i} layer={layer} k={k} delay={90 + turn * 85} first={i === 0} />;
  });
}

const BOUNCE = { damping: 11, stiffness: 150, mass: 0.8 };
const SOFT = { damping: 18, stiffness: 160, mass: 0.8 };

function Piece({ layer, k, delay, first }: { layer: Layer; k: number; delay: number; first: boolean }) {
  const calm = useReducedMotion();
  const { art, box, move, bird } = layer;
  const moves = move !== 'still' && !calm;
  const p = useSharedValue(moves ? 0 : 1);
  useEffect(() => {
    if (!moves) return;
    p.set(
      withDelay(
        delay,
        move === 'sew'
          ? withTiming(1, { duration: 780, easing: Easing.bezier(0.3, 0, 0.2, 1) })
          : withSpring(1, move === 'rise' ? SOFT : BOUNCE),
      ),
    );
  }, [p, delay, move, moves]);
  const [w, h] = [box.width * k, box.height * k];
  const far = move === 'drop' ? -box.y * k - h - 40 : 0;
  const body = useAnimatedStyle(() => {
    const v = p.get();
    if (move === 'sew') return { opacity: 1, transform: [{ translateX: (v - 1) * w }] };
    return {
      opacity: Math.min(1, v * 3),
      transform:
        move === 'drop'
          ? [{ translateY: (1 - v) * far }, { rotate: `${(1 - v) * 24}deg` }]
          : move === 'pop'
            ? [{ scale: 0.5 + v * 0.5 }]
            : move === 'rise'
              ? [{ translateY: (1 - v) * 34 }]
              : [],
    };
  });
  // Число вишивається зліва направо: рамка їде слідом за голкою, а малюнок стоїть на місці.
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: move === 'sew' ? (1 - p.get()) * w : 0 }] }));
  const place = { position: 'absolute', left: box.x * k, top: box.y * k, width: w, height: h } as const;
  // Перший шар це тло. Його колір уже на екрані, лишаються хіба зорі.
  if (first && art.length < 2) return null;
  if (bird) return <Bird layer={layer} k={k} body={body} />;
  return (
    <Animated.View style={[place, move === 'sew' && { overflow: 'hidden' }, body]}>
      {move === 'sew' ? (
        <Animated.View style={back}>
          <Picture art={art} box={box} width={w} />
        </Animated.View>
      ) : (
        <Picture art={first ? art.slice(1) : art} box={box} width={w} />
      )}
    </Animated.View>
  );
}

/** Лелека на сторінці живий: дихає, кліпає, а якщо йде, то погойдується. */
function Bird({ layer, k, body }: { layer: Layer; k: number; body: object }): ReactNode {
  const { box, bird } = layer;
  const calm = useReducedMotion();
  const walking = (bird!.pose.legs?.[0] ?? 0) !== 0;
  const stride = useSharedValue(0);
  useEffect(() => {
    if (!walking || calm) return;
    stride.set(withRepeat(withSequence(withTiming(120, { duration: 2400, easing: Easing.linear }), withTiming(0, { duration: 0 })), -1));
  }, [walking, calm, stride]);
  const size = (STORK.ground - 36) * bird!.k * k;
  return (
    <Animated.View style={[{ position: 'absolute', left: box.x * k, top: box.y * k, width: box.width * k, height: box.height * k }, body]}>
      <Stork size={size} mood={bird!.pose.mood} held={bird!.pose.held} flip={bird!.flip} stride={walking ? stride : undefined} cheer={1} />
    </Animated.View>
  );
}
