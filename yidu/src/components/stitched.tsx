import { memo, useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { CELLS, type Stitches, stitchFit, stitchText } from '@/art/stitch';

type Colors = { thread: string; threadBack: string; under: string };

const cache = new Map<string, Stitches>();
const glyph = (ch: string, cell: number): Stitches => {
  const key = `${ch}${cell}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const fresh = stitchText(ch, cell);
  if (cache.size > 120) cache.clear();
  cache.set(key, fresh);
  return fresh;
};

/** Один вишитий знак. Коли він міняється, нитку ніби підтягують: короткий поштовх угору. */
const Sign = memo(function Sign({ ch, cell, colors }: { ch: string; cell: number; colors: Colors }) {
  const calm = useReducedMotion();
  const pull = useSharedValue(0);
  const was = useRef(ch);
  useEffect(() => {
    if (was.current === ch) return;
    was.current = ch;
    if (!calm) pull.set(withSequence(withTiming(1, { duration: 45 }), withSpring(0, { damping: 9, stiffness: 420, mass: 0.5 })));
  }, [ch, calm, pull]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: -pull.get() * cell * 0.55 }, { scaleY: 1 + pull.get() * 0.035 }] }));
  const s = glyph(ch, cell);
  const lift = cell * 0.42;
  return (
    <Animated.View style={[{ width: s.width, height: s.height + lift, transformOrigin: 'bottom' }, moving]}>
      <Svg width={s.width} height={s.height + lift}>
        <Path d={s.under} y={lift} fill={colors.under} />
        <Path d={s.under} fill={colors.threadBack} fillOpacity={0.7} />
        <Path d={s.back} stroke={colors.threadBack} strokeWidth={cell * 0.42} strokeLinecap="round" />
        <Path d={s.front} stroke={colors.thread} strokeWidth={cell * 0.42} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
});

type Props = {
  children: string | number;
  /** Скільки місця є для числа. */
  width: number;
  height: number;
  colors: Colors;
  /** Вишити на очах: стежок за стежком зліва направо. */
  sew?: boolean;
  onSewn?: () => void;
};

const GAP = 2;

/** Головне число екрана, вишите хрестиком. Для VoiceOver воно мовчить: відповідь читає обгортка. */
export function Stitched({ children, width, height, colors, sew, onSewn }: Props) {
  const text = String(children);
  const signs = [...text].filter((ch) => CELLS[ch]);
  const fit = stitchFit(text, width, height);
  const { cell } = fit;
  const calm = useReducedMotion();
  const total = signs.reduce((sum, ch) => sum + CELLS[ch][0].length + GAP, -GAP) * cell;
  const shown = useSharedValue(sew && !calm ? 0 : 1);
  const done = useRef(onSewn);
  done.current = onSewn;
  useEffect(() => {
    if (!sew) return;
    shown.set(withTiming(1, { duration: calm ? 0 : 900, easing: Easing.inOut(Easing.quad) }));
    const timer = setTimeout(() => done.current?.(), calm ? 0 : 900);
    return () => clearTimeout(timer);
  }, [sew, calm, shown]);
  // Стежки лягають цілими стовпчиками, тож край завжди рівно по клітинці.
  const curtain = useAnimatedStyle(() => ({ width: shown.get() >= 1 ? total : Math.ceil((shown.get() * total) / cell) * cell }));
  return (
    <View aria-hidden pointerEvents="none" style={{ height: fit.height + cell * 0.42 }}>
      <Animated.View style={[{ overflow: 'hidden', marginTop: -cell, paddingTop: cell }, curtain]}>
        <View style={{ width: total, flexDirection: 'row', gap: GAP * cell }}>
          {signs.map((ch, i) => (
            <Sign key={signs.length - i} ch={ch} cell={cell} colors={colors} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}
