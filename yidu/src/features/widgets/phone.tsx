import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { type Art, at } from '@/art/shape';
import { AppIcon } from '@/components/app-icon';
import { Picture } from '@/components/art';
import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
import { Scene } from '@/components/scene';
import type { QueueProps } from '@/domain/widget';
import { FONT, radius, time as pace, useTheme } from '@/theme';
import type { DaysProps, Look } from '@/widgets/place';
import { SKINS } from '@/widgets/skins';
import { days, FIT, MEDIUM, PLATE, queue as timer, SCREEN, Sewn, SMALL } from './live';

/** Чорний край екрана і металевий бік навколо нього. */
const BLACK = 7;
const METAL = 3;
const RIM = BLACK + METAL;
/** Наскільки кнопки збоку виступають. */
const KEYS = 3;
const FULL = SCREEN.width + (RIM + KEYS) * 2;
/** Скільки телефона видно над кишенею, у його точках. */
export const TALL = 500;
const WHITE = '#FFFFFF';
const DIM = 'rgba(255,255,255,0.82)';

type Frame = { width: number; label: string; onPress?: () => void };

/** Телефон без низу: низ у кишені. */
function Phone({ width, label, onPress, wall, children }: Frame & { wall: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const k = width / FULL;
  const metal = theme.dark ? '#55637F' : '#8D9BB6';
  const key = (style: ViewStyle) => (
    <View style={[{ position: 'absolute', width: 10, borderRadius: 3, backgroundColor: theme.dark ? '#3F4C66' : '#6F7F9D' }, style]} />
  );
  const crop = { width, height: TALL * k, overflow: 'hidden' } as const;
  const body = (
    <View style={{ width: FULL, height: TALL + 90, transform: [{ scale: k }], transformOrigin: '0% 0%' }}>
      {key({ left: 0, top: 158, height: 34 })}
      {key({ left: 0, top: 222, height: 62 })}
      {key({ left: 0, top: 298, height: 62 })}
      {key({ right: 0, top: 236, height: 98 })}
      <View
        style={{
          position: 'absolute',
          left: KEYS,
          right: KEYS,
          top: 0,
          bottom: 0,
          padding: METAL,
          borderRadius: 66,
          borderCurve: 'continuous',
          backgroundColor: metal,
        }}
      >
        <View style={{ flex: 1, padding: BLACK, borderRadius: 63, borderCurve: 'continuous', backgroundColor: '#05070C' }}>
          <View style={{ flex: 1, borderRadius: 56, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center' }}>
            {wall}
            {children}
          </View>
        </View>
      </View>
    </View>
  );
  if (onPress)
    return (
      <Press accessibilityLabel={label} onPress={onPress} scale={1} style={crop}>
        {body}
      </Press>
    );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={crop}>
      {body}
    </View>
  );
}

/** Рядок на намальованому екрані: від розміру тексту в налаштуваннях не залежить, бо це малюнок. */
function S({
  size,
  strong,
  color,
  style,
  children,
}: {
  size: number;
  strong?: boolean;
  color: string;
  style?: TextStyle;
  children: string;
}) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={{ fontFamily: strong ? FONT.strong : FONT.text, fontSize: size, lineHeight: Math.round(size * 1.268), color, ...style }}
    >
      {children}
    </Text>
  );
}

/** Година ліворуч, батарея праворуч, між ними камера. */
function StatusBar({ time, color, children }: { time: string; color: string; children?: ReactNode }) {
  return (
    <View
      style={{
        width: SCREEN.width,
        height: 62,
        paddingTop: 14,
        paddingHorizontal: children ? 24 : 34,
        flexDirection: 'row',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ width: 52, height: 37, justifyContent: 'center' }}>
        <S size={17} strong color={color}>
          {time}
        </S>
      </View>
      {children ?? <View style={{ width: 124, height: 37, borderRadius: radius.full, backgroundColor: '#000000' }} />}
      <View style={{ width: 52, height: 37, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2 }}>
        <View style={{ width: 26, height: 13, borderRadius: 4, borderWidth: 1.5, borderColor: color, padding: 1.5 }}>
          <View style={{ width: '72%', height: '100%', borderRadius: 1.5, backgroundColor: color }} />
        </View>
        <View style={{ width: 2, height: 5, borderRadius: 1, backgroundColor: color }} />
      </View>
    </View>
  );
}

// ─── Шпалери ──────────────────────────────────────────────────────────

const PATCH = SCREEN.width / 3;
const DAY = { tones: ['#D3DFF0', '#CAD8EC', '#DBE5F3'], seam: 'rgba(255,255,255,0.75)', tile: '#B4C7E4', mark: '#6C89B8', ink: '#161F30' };
const EVENING = {
  tones: ['#25314C', '#212C45', '#2A3753'],
  seam: 'rgba(160,184,230,0.16)',
  tile: '#384869',
  mark: '#8CA0C9',
  ink: '#EEF3FB',
};

/** Клаптикова ковдра, тиха: головне на екрані це віджет. */
function Quilt({ tones, seam }: { tones: string[]; seam: string }) {
  const art = useMemo(() => {
    const at3 = (i: number, j: number) => tones[(i + j * 2) % 3];
    return Array.from({ length: 15 }, (_, n): Art => {
      const [i, j] = [n % 3, Math.floor(n / 3)];
      return at(i * PATCH, j * PATCH, [
        { d: `M0 0H${PATCH + 0.5}V${PATCH + 0.5}H0Z`, fill: at3(i, j) },
        { d: `M6 6H${PATCH - 6}V${PATCH - 6}H6Z`, stroke: seam, width: 1.4, dash: [7, 6], cap: 'butt' },
      ]);
    });
  }, [tones, seam]);
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: SCREEN.width, height: PATCH * 5 }}>
      <Picture art={art} box={{ x: 0, y: 0, width: SCREEN.width, height: PATCH * 5 }} width={SCREEN.width} />
    </View>
  );
}

/** Зорі обминають годинник і віджети під ним. */
const STARS: [x: number, y: number, r: number][] = [
  [62, 62, 2.4],
  [44, 136, 3],
  [30, 216, 2.4],
  [374, 116, 3],
  [356, 170, 2.4],
  [376, 244, 2.8],
  [44, 296, 2.6],
  [360, 318, 2.4],
  [92, 344, 3],
  [196, 336, 2.4],
  [288, 350, 2.8],
];
const NIGHT = SKINS.night.go;
const SKY: Art[] = STARS.map(([x, y, r]) => ({
  d: `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`,
  stroke: NIGHT.star,
  width: 1.3,
  opacity: 0.8,
}));

/** Заблокований екран завжди вечірній: система пише на ньому білим. */
function Evening({ land }: { land?: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: NIGHT.sky }]}>
      <Picture art={SKY} box={{ x: 0, y: 0, width: SCREEN.width, height: 400 }} width={SCREEN.width} />
      {land && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: TALL - RIM - 148, height: 176 }}>
          <Scene colors={NIGHT} width={SCREEN.width} bare />
        </View>
      )}
    </View>
  );
}

// ─── Початковий екран ─────────────────────────────────────────────────

const TILE = 60;
/** Відстань між сусідніми іконками на сітці з чотирьох стовпчиків. */
const PITCH = (MEDIUM - TILE) / 3;
const NEIGHBOURS: IconName[] = ['images-fill', 'phone-fill', 'chat-circle-text-fill'];

/** Щойно пришите трохи підстрибує. */
function Pop({ on, children, style }: { on: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const calm = useReducedMotion();
  const was = useRef(on);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (was.current === on) return;
    was.current = on;
    if (calm) return;
    pop.set(0);
    pop.set(withSpring(1, { damping: 10, stiffness: 210, mass: 0.7 }));
  }, [on, calm, pop]);
  const move = useAnimatedStyle(() => ({ transform: [{ scale: 0.88 + 0.12 * pop.get() }] }));
  return <Animated.View style={[style, move]}>{children}</Animated.View>;
}

type DaysPhoneProps = { width: number; props: DaysProps; who?: string; time: string };

export function HomePhone({ width, props, who, look, time }: DaysPhoneProps & { look: Look }) {
  const { dark } = useTheme();
  const wall = dark ? EVENING : DAY;
  const [small, medium] = useMemo(() => {
    const env = { dark, plain: false, look, who };
    return [days(props, { ...env, family: 'systemSmall' }), days(props, { ...env, family: 'systemMedium' })];
  }, [props, dark, look, who]);
  const name = (
    <S size={12} strong color={wall.ink} style={{ textAlign: 'center' }}>
      Їду
    </S>
  );
  const f = props.people.find((p) => p.name !== '' && p.name === who) ?? props.people[props.active];
  const next = f.next && medium.rows.length === 1 && medium.rows[0].length === 1 ? `. ${f.next.title} ${f.next.line}` : '';
  const icon = (i: number) => (
    <View
      style={{
        width: TILE,
        height: TILE,
        borderRadius: 14,
        borderCurve: 'continuous',
        backgroundColor: wall.tile,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={NEIGHBOURS[i]} size={30} color={wall.mark} />
    </View>
  );
  const change = `${look}${who}`;
  return (
    <Phone width={width} label={`Початковий екран. ${medium.said}${next}`} wall={<Quilt tones={wall.tones} seam={wall.seam} />}>
      <StatusBar time={time} color={wall.ink} />
      <View style={{ width: MEDIUM, paddingTop: 16, gap: 16 }}>
        <View style={{ gap: 5 }}>
          <Pop on={change}>
            <Sewn scene={medium} width={MEDIUM} height={SMALL} radius={25} />
          </Pop>
          {name}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ gap: 5 }}>
            <Pop on={change}>
              <Sewn scene={small} width={SMALL} height={SMALL} radius={25} />
            </Pop>
            {name}
          </View>
          <View style={{ width: TILE + PITCH, height: SMALL, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ gap: 5 }}>
                <AppIcon size={TILE} />
                {name}
              </View>
              {icon(0)}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {icon(1)}
              {icon(2)}
            </View>
          </View>
        </View>
      </View>
    </Phone>
  );
}

// ─── Заблокований екран ───────────────────────────────────────────────

const Clock = ({ line, time, size }: { line: string; time: string; size: number }) => (
  <View style={{ alignItems: 'center' }}>
    <S size={20} strong color={DIM} style={{ maxWidth: 360 }}>
      {line}
    </S>
    <S size={size} strong color={WHITE} style={{ lineHeight: Math.round(size * 1.06), letterSpacing: -size * 0.02 }}>
      {time}
    </S>
  </View>
);

export function LockPhone({ width, props, who, date, time }: DaysPhoneProps & { date: string }) {
  const { dark } = useTheme();
  const [line, circle, plate] = useMemo(() => {
    const env = { dark, plain: true, look: 'road' as const, who };
    return [
      days(props, { ...env, family: 'accessoryInline' }).said,
      days(props, { ...env, family: 'accessoryCircular' }),
      days(props, { ...env, family: 'accessoryRectangular' }),
    ];
  }, [props, dark, who]);
  return (
    <Phone width={width} label={`Заблокований екран. ${line}`} wall={<Evening land />}>
      <StatusBar time="" color={WHITE} />
      <View style={{ paddingTop: 14, gap: 16, alignItems: 'center' }}>
        <Clock line={`${date} · ${line}`} time={time} size={116} />
        <Pop on={String(who)} style={{ flexDirection: 'row', gap: 20 }}>
          <View style={{ width: FIT.lock, height: FIT.lock, borderRadius: FIT.lock / 2, backgroundColor: 'rgba(255,255,255,0.14)' }}>
            <Sewn scene={circle} width={FIT.lock} height={FIT.lock} />
          </View>
          <Sewn scene={plate} width={PLATE} height={FIT.lock} />
        </Pop>
      </View>
    </Phone>
  );
}

// ─── Черга ────────────────────────────────────────────────────────────

type QueuePhoneProps = { width: number; queue: QueueProps; now: number; time: string };
const said = (queue: QueueProps) => [queue.title, queue.since, queue.until].filter(Boolean).join(', ');

export function QueuePhone({ width, queue, now, date, time }: QueuePhoneProps & { date: string }) {
  const { dark } = useTheme();
  const { banner } = useMemo(() => timer(queue, { dark, stale: false }), [queue, dark]);
  return (
    <Phone width={width} label={`Таймер на заблокованому екрані. ${said(queue)}`} wall={<Evening />}>
      <StatusBar time="" color={WHITE} />
      <View style={{ paddingTop: 10, alignItems: 'center' }}>
        <Clock line={date} time={time} size={116} />
      </View>
      <View style={{ position: 'absolute', top: TALL - RIM - 46 - banner.h! }}>
        <Sewn scene={banner} width={374} height={banner.h!} radius={26} now={now} />
      </View>
    </Phone>
  );
}

const CAMERA = 124;
/** Боки острівця навколо камери. */
const SIDES = { lead: 46, trail: 72 };
const OPEN = { width: 374, top: 14, pad: 14 };

/** Той самий таймер, коли відкрито інший застосунок. Торкнешся, і він розгорнеться. */
export function IslandPhone({ width, queue, now, time }: QueuePhoneProps) {
  const theme = useTheme();
  const wall = theme.dark ? EVENING : DAY;
  const [open, setOpen] = useState(false);
  const part = useMemo(() => timer(queue, { dark: theme.dark, stale: false }), [queue, theme.dark]);
  const { lead, trail, leading, trailing, bottom } = part;
  const height = OPEN.pad * 2 + leading.h! + bottom.h!;
  const small = SIDES.lead + CAMERA + SIDES.trail;
  const move = {
    transitionProperty: ['transform', 'opacity'],
    transitionDuration: pace.slow,
    transitionTimingFunction: 'ease-out' as const,
  };
  return (
    <Phone
      width={width}
      onPress={() => setOpen(!open)}
      label={open ? 'Згорнути таймер до камери' : `Таймер біля камери. ${said(queue)}. Розгорнути`}
      wall={<View style={[StyleSheet.absoluteFill, { backgroundColor: theme.dark ? '#182133' : '#F4F7FB' }]} />}
    >
      <StatusBar time={time} color={wall.ink}>
        <View style={{ width: CAMERA }} />
      </StatusBar>
      <OtherApp />
      <Animated.View
        style={[
          move,
          {
            position: 'absolute',
            top: OPEN.top,
            left: (SCREEN.width - CAMERA) / 2 - SIDES.lead,
            width: small,
            height: 37,
            borderRadius: 19,
            backgroundColor: '#000000',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: 11,
            paddingRight: 11,
          },
          { opacity: open ? 0 : 1, transform: [{ scale: open ? 1.25 : 1 }] },
        ]}
      >
        <Sewn scene={lead} width={lead.w!} height={lead.h!} now={now} />
        <Sewn scene={trail} width={trail.w!} height={trail.h!} now={now} />
      </Animated.View>
      <Animated.View
        style={[
          move,
          {
            position: 'absolute',
            top: OPEN.top,
            width: OPEN.width,
            height,
            padding: OPEN.pad,
            borderRadius: 44,
            borderCurve: 'continuous',
            backgroundColor: '#000000',
            transformOrigin: '50% 0%',
          },
          { opacity: open ? 1 : 0, transform: [{ scaleX: open ? 1 : small / OPEN.width }, { scaleY: open ? 1 : 37 / height }] },
        ]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Sewn scene={leading} width={leading.w!} height={leading.h!} now={now} />
          <Sewn scene={trailing} width={trailing.w!} height={trailing.h!} now={now} />
        </View>
        <Sewn scene={bottom} width={OPEN.width - OPEN.pad * 2} height={bottom.h!} now={now} />
      </Animated.View>
    </Phone>
  );
}

/** Чужий застосунок: просто листування, без слів. */
function OtherApp() {
  const theme = useTheme();
  const [mine, theirs] = theme.dark ? ['#2B4681', '#26324A'] : ['#A9C6F5', '#DDE6F2'];
  return (
    <View style={{ width: SCREEN.width, paddingTop: 116, paddingHorizontal: 20, gap: 12 }}>
      {(
        [
          [210, 44, false],
          [168, 44, false],
          [236, 64, true],
          [150, 44, false],
          [190, 44, true],
        ] as const
      ).map(([w, h, own], i) => (
        <View
          key={i}
          style={{
            width: w,
            height: h,
            borderRadius: 20,
            borderCurve: 'continuous',
            alignSelf: own ? 'flex-end' : 'flex-start',
            backgroundColor: own ? mine : theirs,
          }}
        />
      ))}
    </View>
  );
}
