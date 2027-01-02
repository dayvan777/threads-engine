import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SACK_BOX, sackBack, sackFront, sackLid } from '@/art/props';
import { Picture } from '@/components/art';
import { T } from '@/components/text';
import { Token } from '@/components/token';
import { THREAD } from '@/art/thread';
import { haptic } from '@/lib/haptics';
import { thing } from './things';

/** Скільки місця над торбою лишаємо для купи речей. */
const HEAP = 46;
const SIZE = 46;
/** Куди лягає кожна наступна річ: спершу дно від середини до країв, потім вище. */
const SLOTS: readonly (readonly [x: number, y: number, tilt: number])[] = [
  [104, 64, -9],
  [152, 66, 7],
  [58, 66, 12],
  [200, 64, -6],
  [18, 68, -14],
  [238, 68, 13],
  [128, 36, 10],
  [80, 38, -12],
  [176, 36, -8],
  [36, 42, 9],
  [220, 42, 15],
  [104, 8, -6],
  [152, 10, 12],
  [60, 16, -10],
  [198, 16, 8],
  [128, -18, -12],
  [82, -12, 10],
  [174, -12, -7],
];

export const sackHeight = (width: number) => ((SACK_BOX.height + HEAP) * width) / SACK_BOX.width;

/** Картата торба, яка справді наповнюється: річ падає згори, а коли все зібрано, застібається блискавка. */
export const Sack = memo(function Sack({ packed, total, width }: { packed: readonly string[]; total: number; width: number }) {
  const calm = useReducedMotion();
  const k = width / SACK_BOX.width;
  const height = SACK_BOX.height * k;
  const full = total > 0 && packed.length >= total;
  // Те, що вже лежало, коли екран відкрили, вдруге не падає.
  const [before] = useState(() => new Set(packed));
  const bump = useSharedValue(0);
  const zip = useSharedValue(full ? 1 : 0);
  const was = useRef(packed.length);

  useEffect(() => {
    if (packed.length > was.current && !calm)
      bump.set(withDelay(330, withSequence(withTiming(1, { duration: 70 }), withSpring(0, { damping: 6, stiffness: 240, mass: 0.6 }))));
    was.current = packed.length;
  }, [packed.length, calm, bump]);
  useEffect(() => {
    zip.set(
      calm
        ? Number(full)
        : full
          ? withDelay(620, withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }))
          : withTiming(0, { duration: 260 }),
    );
  }, [full, calm, zip]);

  const squash = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - bump.get() * 0.045 }, { scaleX: 1 + bump.get() * 0.02 }] }));
  const lid = useAnimatedStyle(() => ({ width: zip.get() * width }));
  const puller = useAnimatedStyle(() => ({ opacity: zip.get() > 0 ? 1 : 0, transform: [{ translateX: (16 + zip.get() * 268) * k - 7 }] }));
  const layer = (art: typeof sackBack) => (
    <Picture art={art} box={SACK_BOX} width={width} height={height} style={StyleSheet.absoluteFill} />
  );
  return (
    <Animated.View
      aria-hidden
      pointerEvents="none"
      style={[{ width, height: height + HEAP * k, paddingTop: HEAP * k, transformOrigin: 'bottom' }, squash]}
    >
      <View style={{ width, height }}>
        {layer(sackBack)}
        {packed.slice(0, SLOTS.length).map((id, i) => (
          <Falling key={id} id={id} slot={SLOTS[i]} k={k} fresh={!before.has(id)} sunk={full} />
        ))}
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, height, overflow: 'hidden' }, lid]}>
          <Picture art={sackLid} box={SACK_BOX} width={width} height={height} />
        </Animated.View>
        {layer(sackFront)}
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 76 * k,
              width: 14,
              height: 24,
              borderRadius: 5,
              backgroundColor: THREAD.yellow,
              borderBottomWidth: 3,
              borderColor: THREAD.yellowEdge,
            },
            puller,
          ]}
        />
        {/* Бирка на торбі: скільки вже всередині. */}
        {total > 0 && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 116 * k, alignItems: 'center' }}>
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderWidth: 2,
                borderColor: THREAD.blueEdge,
                borderStyle: 'dashed',
                alignItems: 'center',
              }}
            >
              <T v="strong" color={THREAD.navy} maxFontSizeMultiplier={1} style={{ fontVariant: ['tabular-nums'] }}>
                {full ? 'Усе зібрано' : `${packed.length} з ${total}`}
              </T>
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );
});

function Falling({
  id,
  slot: [x, y, tilt],
  k,
  fresh,
  sunk,
}: {
  id: string;
  slot: (typeof SLOTS)[number];
  k: number;
  fresh: boolean;
  sunk: boolean;
}) {
  const calm = useReducedMotion();
  const { icon, color } = thing(id);
  const fall = useSharedValue(fresh && !calm ? 1 : 0);
  const sink = useSharedValue(sunk ? 1 : 0);
  useEffect(() => {
    if (!fresh || calm) return;
    fall.set(
      withSequence(
        withTiming(0, { duration: 330, easing: Easing.in(Easing.quad) }),
        withTiming(0.06, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 90, easing: Easing.in(Easing.quad) }),
      ),
    );
    const land = setTimeout(haptic.tick, 330);
    return () => clearTimeout(land);
  }, [fresh, calm, fall]);
  useEffect(() => {
    sink.set(
      calm
        ? Number(sunk)
        : sunk
          ? withDelay(460, withTiming(1, { duration: 240, easing: Easing.in(Easing.quad) }))
          : withTiming(0, { duration: 240 }),
    );
  }, [sunk, calm, sink]);
  const move = useAnimatedStyle(() => ({
    transform: [{ translateY: -fall.get() * 230 * k + sink.get() * Math.max(0, 104 - y) * k }, { rotate: `${tilt + fall.get() * 80}deg` }],
  }));
  return (
    <Animated.View exiting={calm ? undefined : FadeOut.duration(140)} style={[{ position: 'absolute', left: x * k, top: y * k }, move]}>
      <Token icon={icon} color={color} size={SIZE * k} />
    </Animated.View>
  );
}
