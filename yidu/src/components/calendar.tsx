import { memo, type ReactNode, useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import { pressed } from '@/lib/a11y';
import { addMonths, type Day, dayOfMonth, monthStart, yearMonth } from '@/lib/dates';
import { dayMonthYear, MONTHS, WEEKDAYS_SHORT } from '@/lib/uk';
import { radius, useTheme } from '@/theme';
import { Dash } from './dash';
import { IconButton } from './button';
import { type Band, type CalendarTrip, monthWeeks, type Range, type Week, weekBands, weekTrips } from './calendar-layout';
import { Press } from './press';
import { Seam } from './seam';
import { T } from './text';

export type { CalendarTrip, Range } from './calendar-layout';

type Props = {
  value: Range;
  /** `y`: де на екрані торкнулись, щоб вибраний день можна було не дати чомусь закрити. */
  onPick: (day: Day, y?: number) => void;
  today: Day;
  /** Останній день, коли ще можна бути, якщо виїхати у вибраний день. null: не можна навіть в'їхати. */
  allowedUntil?: Day | null;
  /** Уже записані поїздки. */
  trips?: readonly CalendarTrip[];
  min?: Day;
  max?: Day;
};

/** Рядок під датою. */
export type Note = {
  text: string;
  /** Що почує VoiceOver. */
  say: string;
  tone?: 'strong' | 'warn';
  /** Цей день не підходить: дата бліда. */
  off?: boolean;
};

/** Один місяць, інші за стрілками. */
export function Calendar({ initial, ...props }: Props & { initial?: Day }) {
  const { value, today, min, max } = props;
  const [month, setMonth] = useState(() => monthStart(initial ?? value.start ?? today));
  const { year, month: m } = yearMonth(month);
  const canBack = min === undefined || month > monthStart(min);
  const canNext = max === undefined || addMonths(month, 1) <= max;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T v="h3" accessibilityLiveRegion="polite" style={{ flex: 1, paddingLeft: 4 }}>
          {`${MONTHS[m - 1]} ${year}`}
        </T>
        <IconButton
          icon="caret-left"
          label="Попередній місяць"
          feel="tick"
          disabled={!canBack}
          onPress={() => setMonth(addMonths(month, -1))}
        />
        <IconButton
          icon="caret-right"
          label="Наступний місяць"
          feel="tick"
          disabled={!canNext}
          onPress={() => setMonth(addMonths(month, 1))}
        />
      </View>
      <Weekdays />
      <View>
        {monthWeeks(month).map((week, i) => (
          <WeekRow key={i} {...props} week={week} />
        ))}
      </View>
    </View>
  );
}

/** Місяці один під одним, починаючи з поточного тижня: минулі дні не займають екран. */
export function MonthList({
  count,
  note,
  aside,
  ...props
}: Props & {
  count: number;
  note?: (day: Day) => Note | null;
  /** Що сказати про весь місяць поруч із назвою. */
  aside?: (month: Day) => ReactNode;
}) {
  const first = monthStart(props.today);
  return (
    <View style={{ gap: 8 }}>
      <Weekdays />
      {Array.from({ length: count }, (_, i) => {
        const month = addMonths(first, i);
        const { year, month: m } = yearMonth(month);
        return (
          <View key={month} style={{ gap: 4, paddingBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingHorizontal: 8 }}>
              <T v="h3" accessibilityRole="header">
                {`${MONTHS[m - 1]} ${year}`}
              </T>
              {aside?.(month)}
            </View>
            <View>
              {monthWeeks(month, props.today).map((week, w) => (
                <WeekRow key={w} {...props} week={week} note={note} tall />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Weekdays() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row' }} aria-hidden>
      {WEEKDAYS_SHORT.map((d) => (
        <T key={d} v="meta" color={theme.sub} center style={{ flex: 1, paddingVertical: 4 }}>
          {d}
        </T>
      ))}
    </View>
  );
}

/** Висота рисунка в рядку: з підписом під датою і без. Навколо ще по 2 точки до сусіднього рядка. */
const TALL = 46;
const LOW = 40;
/** Ширина плашки вибраного дня. */
const PILL = 44;

/** Відрізок у рядку тижня. Край вибору стоїть рівно під плашкою, хоч яка широка клітинка. */
const span = ({ from, to, left, right }: Pick<Band, 'from' | 'to' | 'left' | 'right'>): ViewStyle => ({
  position: 'absolute',
  left: `${((left === 'edge' ? from + 0.5 : from) * 100) / 7}%`,
  right: `${((right === 'edge' ? 6.5 - to : 6 - to) * 100) / 7}%`,
  marginLeft: left === 'edge' ? -PILL / 2 : left === 'flat' ? -1 : 0,
  marginRight: right === 'edge' ? -PILL / 2 : 0,
});
const CORNER = { edge: 14, row: 10, flat: 0 } as const;

function WeekRow({
  week,
  value,
  onPick,
  today,
  allowedUntil,
  trips = [],
  min,
  max,
  note,
  tall,
}: Props & { week: Week; note?: (day: Day) => Note | null; tall?: boolean }) {
  const theme = useTheme();
  const { start, end } = value;
  const height = tall ? TALL : LOW;
  const bands = weekBands(week, value, allowedUntil);
  const spans = weekTrips(week, trips);
  const { yellow, red } = theme.patch;
  /** Вибрані дні це пришита стрічка, понад ліміт вона червона. Крейдою показано, докуди ще можна тягнути. */
  const paint = {
    range: { face: yellow.face, line: yellow.seam },
    over: { face: red.face, line: red.seam },
    free: { face: theme.dark ? 'rgba(75,139,255,0.18)' : 'rgba(37,103,222,0.1)', line: theme.dot.go },
  };
  return (
    <View style={{ flexDirection: 'row', height: height + 4 }}>
      {bands.map((b) => (
        <View
          key={b.from}
          pointerEvents="none"
          style={[
            span(b),
            {
              top: 2,
              height,
              backgroundColor: paint[b.kind].face,
              borderTopLeftRadius: CORNER[b.left],
              borderBottomLeftRadius: CORNER[b.left],
              borderTopRightRadius: CORNER[b.right],
              borderBottomRightRadius: CORNER[b.right],
              justifyContent: 'space-between',
              paddingVertical: b.kind === 'free' ? 0 : 3,
              paddingLeft: b.left === 'flat' ? 0 : 8,
              paddingRight: b.right === 'flat' ? 0 : 8,
            },
          ]}
        >
          <Dash color={paint[b.kind].line} width={1.6} dash={[6, 4.5]} opacity={0.75} />
          <Dash color={paint[b.kind].line} width={1.6} dash={[6, 4.5]} opacity={0.75} />
        </View>
      ))}
      {spans.map((s) => (
        <View
          key={`t${s.from}`}
          pointerEvents="none"
          aria-hidden
          style={[
            span({ from: s.from, to: s.to, left: 'row', right: 'row' }),
            {
              bottom: tall ? 5 : 3,
              height: tall ? 16 : 3,
              marginLeft: s.first ? 3 : 0,
              marginRight: s.last ? 3 : 0,
              paddingHorizontal: 6,
              justifyContent: 'center',
              backgroundColor: theme.patch.navy.face,
              borderTopLeftRadius: s.first ? radius.full : 0,
              borderBottomLeftRadius: s.first ? radius.full : 0,
              borderTopRightRadius: s.last ? radius.full : 0,
              borderBottomRightRadius: s.last ? radius.full : 0,
            },
          ]}
        >
          {tall && (s.to > s.from || (s.first && s.last)) && (
            <T
              v="metaStrong"
              color={theme.patch.navy.ink}
              center={s.to === s.from}
              numberOfLines={1}
              maxFontSizeMultiplier={1}
              style={{ letterSpacing: 0 }}
            >
              {s.to > s.from ? s.trip.name : s.trip.code}
            </T>
          )}
        </View>
      ))}
      {week.map((day, i) => {
        if (day === null) return <View key={i} style={{ flex: 1 }} />;
        const edge =
          start === null ? null : day === start && day === (end ?? start) ? 'both' : day === start ? 'start' : day === end ? 'end' : null;
        const beyond = start !== null && day >= start && allowedUntil !== undefined && (allowedUntil === null || day > allowedUntil);
        const inside = start !== null && end !== null && day >= start && day <= end;
        const there = spans.find((s) => i >= s.from && i <= s.to)?.trip;
        const mark = there && !edge ? null : note?.(day);
        return (
          <DayCell
            key={i}
            day={day}
            onPick={onPick}
            height={height}
            today={day === today}
            trip={there?.name}
            disabled={(min !== undefined && day < min) || (max !== undefined && day > max)}
            edge={edge}
            over={beyond && inside}
            inside={inside}
            off={(beyond && !inside) || (mark?.off ?? false)}
            // Порожній підпис лишає місце для стрічки поїздки.
            note={!tall ? undefined : edge ? edgeNote(edge, end) : there ? '' : mark?.text || undefined}
            say={mark?.say}
            tone={mark?.tone}
          />
        );
      })}
    </View>
  );
}

const edgeNote = (edge: 'start' | 'end' | 'both', end: Day | null) =>
  edge === 'both' && end !== null ? '1 день' : edge === 'end' ? 'виїзд' : "в'їзд";

type CellProps = {
  day: Day;
  onPick: Props['onPick'];
  height: number;
  today: boolean;
  /** Назва поїздки, яка вже стоїть на цей день. */
  trip?: string;
  disabled: boolean;
  /** Початок або кінець вибору. */
  edge: 'start' | 'end' | 'both' | null;
  /** Вибраний день понад ліміт. */
  over: boolean;
  /** День лежить на стрічці вибору. */
  inside: boolean;
  off: boolean;
  note?: string;
  say?: string;
  tone?: Note['tone'];
};

const DayCell = memo(function DayCell({ day, onPick, height, today, trip, disabled, edge, over, inside, off, note, say, tone }: CellProps) {
  const theme = useTheme();
  const solid = edge !== null;
  const { ink, ...patch } = over ? { ...theme.patch.red, face: theme.dark ? '#A3220F' : '#8E1D0C', edge: '#5E1207' } : theme.patch.blue;
  /** Числа на жовтій стрічці темні в обох темах, на червоній білі. */
  const color = solid ? ink : over ? theme.patch.red.ink : inside ? theme.patch.yellow.ink : off || disabled ? theme.faint : theme.ink;
  const label = [
    dayMonthYear(day),
    today && 'сьогодні',
    trip && `поїздка: ${trip}`,
    edge === 'start' ? "день в'їзду" : edge === 'end' ? 'день виїзду' : edge && 'вибрано',
    (over || (off && !say)) && 'понад ліміт',
    say,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <Press
      feel="tick"
      scale={0.92}
      disabled={disabled}
      onPress={(e) => onPick(day, e?.nativeEvent?.pageY)}
      accessibilityLabel={label}
      {...pressed(edge !== null)}
      style={{ flex: 1, height: height + 4, borderRadius: CORNER.edge, alignItems: 'center', justifyContent: 'center' }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: PILL,
          height,
          borderRadius: CORNER.edge,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: solid ? patch.face : undefined,
          boxShadow: solid ? `0px 3px 0px ${patch.edge}` : undefined,
          borderWidth: today && !solid ? 1.8 : 0,
          borderStyle: 'dashed',
          borderColor: color,
        }}
      >
        {solid && <Seam color={patch.seam} radius={CORNER.edge} inset={3} width={1.3} />}
        <T
          v={edge || over || today ? 'strong' : 'body'}
          color={color}
          maxFontSizeMultiplier={1.1}
          style={{ lineHeight: 20, fontVariant: ['tabular-nums'] }}
        >
          {dayOfMonth(day)}
        </T>
        {note !== undefined && (
          <T
            v={edge || tone ? 'metaStrong' : 'meta'}
            color={edge || inside ? color : tone === 'warn' ? theme.text.warn : tone === 'strong' ? theme.ink : theme.sub}
            numberOfLines={1}
            maxFontSizeMultiplier={1.05}
            style={{ letterSpacing: 0, minHeight: 16 }}
          >
            {note}
          </T>
        )}
      </View>
    </Press>
  );
});
