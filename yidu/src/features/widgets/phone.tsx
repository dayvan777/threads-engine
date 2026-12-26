import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { AppIcon } from '@/components/app-icon';
import { Press } from '@/components/press';
import type { QueueProps, WidgetProps } from '@/domain/widget';
import { radius, time as pace, useTheme } from '@/theme';
import { dark } from '@/theme/tokens';
import { DIM, IslandCompact, IslandExpanded, LockWidgets, MediumWidget, QueueBanner, S, SMALL, SmallWidget, spoken, WHITE } from './previews';

/** Ширина екрана iPhone 17 Pro. Усе всередині в його пунктах, а потім разом зменшується. */
const SCREEN = 402;
const RIM = 7;
const FULL = SCREEN + RIM * 2;

type Frame = { width: number; /** Скільки телефона видно, у пунктах iPhone. */ tall: number };

/** Верх телефона з екраном усередині. Низ зрізаний рівно: його накриває картка з кроками. */
function Phone({ width, tall, wallpaper, label, onPress, children }: Frame & { wallpaper: string; label: string; onPress?: () => void; children: ReactNode }) {
  const theme = useTheme();
  const k = width / FULL;
  const crop = { width, height: tall * k, overflow: 'hidden' } as const;
  const body = (
    <View
      style={{
        width: FULL,
        height: tall + 80,
        transform: [{ scale: k }],
        transformOrigin: '0% 0%',
        borderWidth: RIM,
        borderColor: theme.dark ? theme.raised : theme.ink,
        borderRadius: 62,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: wallpaper,
        alignItems: 'center',
      }}
    >
      {children}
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

/** Рядок стану: година ліворуч, батарея праворуч, між ними камера. */
function StatusBar({ time, color, children }: { time: string; color: string; children?: ReactNode }) {
  return (
    <View style={{ width: SCREEN, height: 62, paddingTop: 14, paddingHorizontal: children ? 24 : 34, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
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

const TILE = 64;
/** Відстань між сусідніми іконками на сітці з чотирьох стовпчиків. */
const PITCH = 100;

/** Чуже місце на екрані: іконки інших застосунків, лише щоб віджет мав сусідів. */
function Tile() {
  const theme = useTheme();
  return <View style={{ width: TILE, height: TILE, borderRadius: 15, borderCurve: 'continuous', backgroundColor: theme.fillStrong }} />;
}

const LABEL = { textAlign: 'center' } as const;

export function HomePhone({ width, tall = 520, props, time }: Partial<Frame> & { width: number; props: WidgetProps; time: string }) {
  const theme = useTheme();
  const name = (
    <S size={13} color={theme.ink} style={LABEL}>
      Їду
    </S>
  );
  const pair = (first: ReactNode, second: ReactNode) => (
    <View style={{ width: TILE + PITCH, flexDirection: 'row', justifyContent: 'space-between' }}>
      {first}
      {second}
    </View>
  );
  return (
    <Phone width={width} tall={tall} wallpaper={theme.dark ? '#141916' : '#E6E9E3'} label={`Початковий екран. ${spoken(props)}${props.next ? `. ${props.next.title} ${props.next.line}` : ''}`}>
      <StatusBar time={time} color={theme.ink} />
      <View style={{ paddingTop: 14, gap: 6 }}>
        <MediumWidget props={props} />
        {name}
      </View>
      <View style={{ width: 364, paddingTop: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ gap: 6 }}>
          <SmallWidget props={props} />
          {name}
        </View>
        <View style={{ width: SMALL, alignItems: 'center', gap: PITCH - TILE }}>
          {pair(
            <View style={{ gap: 5 }}>
              <AppIcon size={TILE} />
              <View style={{ position: 'absolute', top: TILE + 5, left: 0, right: 0 }}>{name}</View>
            </View>,
            <Tile />,
          )}
          {pair(<Tile />, <Tile />)}
        </View>
      </View>
    </Phone>
  );
}

const Clock = ({ date, time, size }: { date: string; time: string; size: number }) => (
  <View style={{ alignItems: 'center' }}>
    <S size={20} strong color={DIM} room={350}>
      {date}
    </S>
    <S size={size} strong color={WHITE} style={{ lineHeight: Math.round(size * 1.06), letterSpacing: -size * 0.02 }}>
      {time}
    </S>
  </View>
);

/** Шпалери заблокованого екрана: завжди темні, бо система пише на них білим. */
const NIGHT = dark.field.neutral.bg;

export function LockPhone({ width, tall = 384, props, date, time }: Partial<Frame> & { width: number; props: WidgetProps; date: string; time: string }) {
  return (
    <Phone width={width} tall={tall} wallpaper={NIGHT} label={`Заблокований екран. ${props.name ? `${props.name}: ` : ''}${props.short}`}>
      <StatusBar time="" color={WHITE} />
      <View style={{ paddingTop: 14, gap: 14, alignItems: 'center' }}>
        <Clock date={`${date} · ${props.short}`} time={time} size={116} />
        <LockWidgets props={props} />
      </View>
    </Phone>
  );
}

export function QueuePhone({ width, tall = 412, queue, now, date, time }: Partial<Frame> & { width: number; queue: QueueProps; now: number; date: string; time: string }) {
  return (
    <Phone width={width} tall={tall} wallpaper={NIGHT} label={`Таймер на заблокованому екрані. ${[queue.since, `${queue.from} – ${queue.to}`, queue.until].filter(Boolean).join(', ')}`}>
      <StatusBar time="" color={WHITE} />
      <View style={{ paddingTop: 6, gap: 18, alignItems: 'center' }}>
        <Clock date={date} time={time} size={92} />
        <QueueBanner queue={queue} now={now} />
      </View>
    </Phone>
  );
}

/** Той самий таймер біля камери. Торкнешся, і він розгорнеться, як на справжньому телефоні. */
export function IslandPhone({ width, queue, now, time }: { width: number; queue: QueueProps; now: number; time: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const move = { transitionProperty: ['transform', 'opacity'], transitionDuration: pace.slow, transitionTimingFunction: 'ease-out' as const };
  return (
    <Phone
      width={width}
      tall={208}
      wallpaper={theme.dark ? '#141916' : '#E6E9E3'}
      label={open ? 'Згорнути таймер до камери' : 'Таймер біля камери. Розгорнути'}
      onPress={() => setOpen(!open)}
    >
      <StatusBar time={time} color={theme.ink}>
        <Animated.View style={[move, { opacity: open ? 0 : 1, transform: [{ scale: open ? 1.2 : 1 }] }]}>
          <IslandCompact queue={queue} now={now} />
        </Animated.View>
      </StatusBar>
      <View style={{ width: 364, paddingTop: 20, paddingHorizontal: 3, flexDirection: 'row', justifyContent: 'space-between' }}>
        {[0, 1, 2, 3].map((i) => (
          <Tile key={i} />
        ))}
      </View>
      <Animated.View style={[move, { position: 'absolute', top: 14, transformOrigin: '50% 0%', opacity: open ? 1 : 0, transform: [{ scaleX: open ? 1 : 0.63 }, { scaleY: open ? 1 : 0.26 }] }]}>
        <IslandExpanded queue={queue} now={now} />
      </Animated.View>
    </Phone>
  );
}
