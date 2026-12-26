import { Text, type TextStyle, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon, type IconName } from '@/components/icon';
import type { QueueProps, WidgetProps } from '@/domain/widget';
import { clock } from '@/lib/uk';
import { FONT, radius, useTheme } from '@/theme';
import { islandTone, type Tone, tonesOf } from '@/widgets/colors';

// Той самий малюнок, що й у src/widgets: ті самі шрифти, розміри і відступи, лише без SwiftUI.
// Міняєш щось там, поміняй і тут.

/** Скільки місця займає рядок DINish у частках розміру. */
const LINE = 1.268;
/** Середня ширина літери з запасом: довгий рядок стискається, як у SwiftUI, а не обрізається. */
const LETTER = 0.46;

export function S({ size, strong, color, room, style, children }: { size: number; strong?: boolean; color: string; room?: number; style?: TextStyle; children: string }) {
  const fit = room ? Math.min(size, room / (children.length * LETTER)) : size;
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={{ fontFamily: strong ? FONT.strong : FONT.text, fontSize: fit, lineHeight: Math.round(size * LINE), color, ...style }}
    >
      {children}
    </Text>
  );
}

/** Цифри Dela без порожнього місця над ними і під ними. */
export function Digits({ size, color, steady, children }: { size: number; color: string; steady?: boolean; children: string }) {
  const line = Math.round(size * 0.92);
  const spare = -(line - size * 0.758) / 2;
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={{ fontFamily: FONT.display, fontSize: size, lineHeight: line, color, marginVertical: spare, marginLeft: -0.04 * size, fontVariant: steady ? ['tabular-nums'] : undefined }}
    >
      {children}
    </Text>
  );
}

const useTone = (state: WidgetProps['state']): Tone => tonesOf(state)[useTheme().dark ? 'dark' : 'light'];

/** Останні 180 днів, по три дні в рисці. */
function Bars({ bars, width, height, ink, empty }: { bars: string; width: number; height: number; ink: string; empty: string }) {
  const step = (width + 1) / bars.length;
  const low = Math.max(2, Math.round(height * 0.22));
  const path = (want: string) =>
    [...bars].map((on, i) => (on === want ? `M${(i * step).toFixed(2)} ${on === '1' ? 0 : height - low}h${(step - 1).toFixed(2)}V${height}h-${(step - 1).toFixed(2)}z` : '')).join('');
  return (
    <Svg width={width} height={height}>
      <Path d={path('0')} fill={empty} />
      <Path d={path('1')} fill={ink} />
    </Svg>
  );
}

function Answer({ props, tone, room }: { props: WidgetProps; tone: Tone; room: number }) {
  return (
    <View>
      {props.name !== '' && (
        <S size={14} strong color={tone.ink} room={room}>
          {props.name}
        </S>
      )}
      <S size={14} color={props.name ? tone.sub : tone.ink} room={room} style={{ marginBottom: 8 }}>
        {props.headline}
      </S>
      <Digits size={props.name ? 58 : 68} color={tone.ink}>
        {props.number}
      </Digits>
      <S size={15} strong color={tone.ink} room={room} style={{ marginTop: 6 }}>
        {props.line}
      </S>
    </View>
  );
}

const PAD = 16;
/** Розміри віджетів на iPhone 17 Pro, у пунктах. */
export const SMALL = 170;
export const MEDIUM = 364;
const face = (bg: string) => ({ height: SMALL, padding: PAD, borderRadius: 27, borderCurve: 'continuous', backgroundColor: bg }) as const;

export function SmallWidget({ props }: { props: WidgetProps }) {
  const tone = useTone(props.state);
  const room = SMALL - PAD * 2;
  return (
    <View style={{ ...face(tone.bg), width: SMALL, justifyContent: 'space-between' }}>
      <Answer props={props} tone={tone} room={room} />
      <Bars bars={props.bars} width={room} height={16} ink={tone.ink} empty={tone.empty} />
    </View>
  );
}

export function MediumWidget({ props }: { props: WidgetProps }) {
  const tone = useTone(props.state);
  const room = (MEDIUM - PAD * 2 - 20) / 2;
  return (
    <View style={{ ...face(tone.bg), width: MEDIUM, flexDirection: 'row', gap: 20 }}>
      <View style={{ width: room }}>
        <Answer props={props} tone={tone} room={room} />
      </View>
      <View style={{ width: room, justifyContent: 'space-between' }}>
        <View>
          <Bars bars={props.bars} width={room} height={40} ink={tone.ink} empty={tone.empty} />
          <S size={13} color={tone.sub} style={{ marginTop: 6 }}>
            {props.used}
          </S>
        </View>
        {props.next && (
          <View>
            <S size={15} strong color={tone.ink} room={room}>
              {props.next.title}
            </S>
            <S size={13} color={tone.sub} room={room}>
              {props.next.line}
            </S>
          </View>
        )}
      </View>
    </View>
  );
}

/** На заблокованому екрані кольори дає система: лише білий різної сили. */
export const WHITE = '#FFFFFF';
export const DIM = 'rgba(255,255,255,0.72)';
const FAINT = 'rgba(255,255,255,0.3)';

/** Кружок і прямокутник під годинником. */
export function LockWidgets({ props }: { props: WidgetProps }) {
  const size = 72;
  const r = (size - 7) / 2;
  const turn = 2 * Math.PI * r;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={FAINT} strokeWidth={7} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={WHITE} strokeWidth={7} strokeLinecap="round" fill="none" strokeDasharray={`${turn * props.share} ${turn}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </Svg>
        <Digits size={20} color={WHITE}>
          {props.number}
        </Digits>
      </View>
      <View style={{ width: 170, height: size, justifyContent: 'center', gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5 }}>
          <Digits size={26} color={WHITE}>
            {props.number}
          </Digits>
          <S size={17} strong color={WHITE} style={{ marginBottom: -4 }}>
            {props.unit}
          </S>
        </View>
        <S size={14} color={DIM} room={170}>
          {props.name ? `${props.name}: ${props.lock}` : props.lock}
        </S>
        <Bars bars={props.bars} width={170} height={8} ink={WHITE} empty={FAINT} />
      </View>
    </View>
  );
}

const STOP = 14;

/** Кордон як відрізок лінії. Коли відомо, скільки чекати, видно, де ти зараз. */
function Route({ queue, now, color, hole }: { queue: QueueProps; now: number; color: string; hole: string }) {
  const { startedAt, endsAt } = queue;
  const done = endsAt ? Math.min(1, Math.max(0, (now - startedAt) / (endsAt - startedAt))) : 1;
  const stop = (filled: boolean) => (
    <View style={{ width: STOP, height: STOP, borderRadius: radius.full, borderWidth: 4, borderColor: color, backgroundColor: filled ? color : hole }} />
  );
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {stop(endsAt !== null)}
        <View style={{ flex: 1, height: 6, marginHorizontal: -1 }}>
          <View style={{ position: 'absolute', inset: 0, backgroundColor: color, opacity: 0.28 }} />
          <View style={{ width: `${done * 100}%`, height: 6, backgroundColor: color }} />
        </View>
        {stop(false)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <S size={15} strong color={color}>
          {queue.from}
        </S>
        <S size={15} strong color={color}>
          {queue.to}
        </S>
      </View>
    </View>
  );
}

/** Таймер черги на заблокованому екрані. */
export function QueueBanner({ queue, now }: { queue: QueueProps; now: number }) {
  const tone = useTone(queue.level);
  return (
    <View style={{ width: MEDIUM, padding: PAD, borderRadius: 27, borderCurve: 'continuous', backgroundColor: tone.bg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <S size={14} color={tone.sub}>
          {queue.since}
        </S>
        {queue.until !== '' && (
          <S size={14} color={tone.sub}>
            {queue.until}
          </S>
        )}
      </View>
      <View style={{ marginTop: 8, marginBottom: 12 }}>
        <Digits size={52} color={tone.ink} steady>
          {clock(now - queue.startedAt)}
        </Digits>
      </View>
      <Route queue={queue} now={now} color={tone.ink} hole={tone.bg} />
    </View>
  );
}

const SYMBOL: Record<QueueProps['icon'], IconName> = { 'bus.fill': 'bus-fill', 'car.fill': 'car-fill', 'figure.walk': 'person-simple-walk-fill' };

/** Dynamic Island: згорнутий таймер біля камери. */
export function IslandCompact({ queue, now }: { queue: QueueProps; now: number }) {
  const color = islandTone(queue.level);
  return (
    <View style={{ width: 236, height: 37, borderRadius: radius.full, backgroundColor: '#000000', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13 }}>
      <Icon name={SYMBOL[queue.icon]} size={19} color={color} />
      <S size={15} strong color={color} style={{ fontVariant: ['tabular-nums'] }}>
        {clock(now - queue.startedAt)}
      </S>
    </View>
  );
}

/** Dynamic Island, якщо його затиснути. */
export function IslandExpanded({ queue, now }: { queue: QueueProps; now: number }) {
  const color = islandTone(queue.level);
  return (
    <View style={{ width: 372, borderRadius: 44, borderCurve: 'continuous', backgroundColor: '#000000', padding: 22, paddingTop: 30, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View>
          <S size={14} color={DIM}>
            {queue.since}
          </S>
          {queue.until !== '' && (
            <S size={14} color={DIM}>
              {queue.until}
            </S>
          )}
        </View>
        <Digits size={30} color={color} steady>
          {clock(now - queue.startedAt)}
        </Digits>
      </View>
      <Route queue={queue} now={now} color={color} hole="#000000" />
    </View>
  );
}

/** Рядок, який читає VoiceOver замість малюнка. */
export const spoken = (p: WidgetProps): string => [p.name && `${p.name}.`, p.headline, p.number, p.line].filter(Boolean).join(' ');
