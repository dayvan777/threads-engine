import { memo, type ReactNode, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { type Band, hem, rushnyk, type RushnykTrip } from '@/art/rushnyk';
import { sewButton } from '@/art/scene';
import type { Art } from '@/art/shape';
import { THREAD } from '@/art/thread';
import type { Style } from '@/data/embroidery';
import { light } from '@/theme';
import { Picture } from './art';
import { Press } from './press';
import { T } from './text';

/** Чорнило по полотну: рушник завжди світлий, навіть у темній темі. */
export const CLOTH_INK = '#2A2320';
export const CLOTH_SUB = '#5A4D40';
/** Крейда кравця: нею накреслено те, чого ще не було. */
export const CHALK = '#6F86AD';
/** Тінь на полотні: складка під жердкою, смуга під мишею. */
const FOLD = 'rgba(80,58,30,0.16)';

const ROD = 14;
const SEW = 1100;

export type RushnykRow = RushnykTrip & { /** «6–9 грудня» */ dates: string; spoken: string };

type Props = {
  rows: readonly RushnykRow[];
  style: Style;
  width: number;
  onOpen?: (id: string) => void;
  /** Те, що накреслено над вишитим: заплановані поїздки. */
  top?: ReactNode;
  /** Верхню смугу вишити на очах. */
  sew?: boolean;
  /** Замість смуг, коли їх ще немає. */
  children?: ReactNode;
};

/** Рушник дороги на жердці: кожна поїздка смуга, кожен день хрестик. */
export function Rushnyk({ rows, style, width, onOpen, top, sew, children }: Props) {
  const calm = useReducedMotion();
  const cell = Math.round((width / 78) * 10) / 10;
  const cloth = width - 16;
  const { bands, height } = useMemo(() => rushnyk(rows, style, { width: cloth, cell }), [rows, style, cloth, cell]);
  const edge = useMemo(() => hem(style, cloth, cell), [style, cloth, cell]);
  // Полотно легко гойдається, коли екран відкрили.
  const sway = useSharedValue(0);
  useEffect(() => {
    if (!calm)
      sway.set(
        withSequence(
          withTiming(0.7, { duration: 420, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 5, stiffness: 28, mass: 1 }),
        ),
      );
  }, [calm, sway]);
  const hang = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.get()}deg` }] }));
  return (
    <View>
      <Rod width={width} />
      <Animated.View style={[{ marginTop: -ROD / 2, marginHorizontal: 8, transformOrigin: 'top' }, hang]}>
        <View style={{ backgroundColor: style.cloth, paddingTop: ROD / 2 + 4 }}>
          {/* Складка під жердкою. */}
          <View aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ROD, backgroundColor: FOLD }} />
          {top}
          {children}
          {rows.length > 0 && (
            <View style={{ height }}>
              {bands.map((band, i) => (
                <Strip
                  key={band.id}
                  band={band}
                  row={rows[i]}
                  width={cloth}
                  cell={cell}
                  onOpen={onOpen}
                  sew={sew === true && i === 0 && !calm}
                />
              ))}
            </View>
          )}
        </View>
        <Picture art={edge.art} box={{ x: 0, y: 0, width: cloth, height: edge.height }} width={cloth} />
      </Animated.View>
    </View>
  );
}

const knob = sewButton(11, { face: THREAD.yellow, edge: THREAD.yellowEdge, thick: 3 });

function Rod({ width }: { width: number }) {
  const art: Art[] = [
    { d: `M12 ${ROD}H${width - 12}`, stroke: '#6E4A28', width: 10 },
    { d: `M12 ${ROD - 2.5}H${width - 12}`, stroke: '#A9764A', width: 9 },
    { d: `M16 ${ROD - 4.5}H${width - 16}`, stroke: '#C9986B', width: 2 },
    { x: 13, y: ROD - 2, kids: knob },
    { x: width - 13, y: ROD - 2, kids: knob },
  ];
  return (
    <View aria-hidden style={{ zIndex: 1 }}>
      <Picture art={art} box={{ x: 0, y: 0, width, height: ROD + 14 }} width={width} style={{ marginBottom: -14 }} />
    </View>
  );
}

const Strip = memo(function Strip({
  band,
  row,
  width,
  cell,
  onOpen,
  sew,
}: {
  band: Band;
  row: RushnykRow;
  width: number;
  cell: number;
  onOpen?: (id: string) => void;
  sew: boolean;
}) {
  const shown = useSharedValue(sew ? 0 : 1);
  const [sewing, setSewing] = useState(sew);
  useEffect(() => {
    if (!sew) return;
    shown.set(withDelay(350, withTiming(1, { duration: SEW, easing: Easing.inOut(Easing.quad) })));
    const timer = setTimeout(() => setSewing(false), SEW + 500);
    return () => clearTimeout(timer);
  }, [sew, shown]);
  const curtain = useAnimatedStyle(() => ({ width: Math.ceil((shown.get() * width) / cell) * cell }));
  const needle = useAnimatedStyle(() => ({
    opacity: shown.get() >= 1 ? 0 : 1,
    transform: [{ translateX: shown.get() * width - 6 }, { translateY: Math.sin(shown.get() * 60) * 7 }, { rotate: '-38deg' }],
  }));
  const art = useMemo<Art[]>(
    () => [...band.art, { d: band.daysPath, stroke: band.daysColor, width: Math.max(1, cell * 0.42) }],
    [band, cell],
  );
  const box = { x: 0, y: band.y, width, height: band.height };
  const inside = (
    <>
      <Animated.View style={[{ height: band.height, overflow: 'hidden' }, curtain]}>
        <Picture art={art} box={box} width={width} height={band.height} />
      </Animated.View>
      <View
        style={{
          position: 'absolute',
          left: 14,
          right: 14,
          top: band.textY - band.y - 15,
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <T v="smallStrong" color={CLOTH_INK} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ lineHeight: 20, flexShrink: 1 }}>
          {row.label}
        </T>
        <T v="meta" color={CLOTH_SUB} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ lineHeight: 20 }}>
          {row.dates}
        </T>
      </View>
      {sewing && (
        <Animated.View aria-hidden style={[{ position: 'absolute', top: band.height * 0.3, left: 0 }, needle]}>
          <Picture art={NEEDLE} box={{ x: 0, y: 0, width: 46, height: 14 }} width={46} />
        </Animated.View>
      )}
    </>
  );
  const place = { position: 'absolute' as const, left: 0, right: 0, top: band.y, height: band.height };
  if (!onOpen) return <View style={place}>{inside}</View>;
  return (
    <Press row shade={FOLD} onPress={() => onOpen(row.id)} accessibilityLabel={row.spoken} style={place}>
      {inside}
    </Press>
  );
});

/** Голка з ниткою. */
const NEEDLE: Art[] = [
  { d: 'M2 8L44 8', stroke: '#7E8CA6', width: 4 },
  { d: 'M2 7.2L44 7.2', stroke: '#FFFFFF', width: 2 },
  { d: 'M36 7.4H41', stroke: '#53617A', width: 1.6 },
];

/** Заплановане на полотні: ще не вишите, лише накреслене крейдою. Колір відповіді беремо зі світлої теми, бо полотно світле. */
export const clothState = light.text;
