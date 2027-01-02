import { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { crossPath } from '@/art/rushnyk';
import { Picture } from '@/components/art';
import { IconButton } from '@/components/button';
import { Card, STITCHED } from '@/components/card';
import { Check } from '@/components/check';
import { CountryPatch } from '@/components/land';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { type Found, guessed, type Span } from '@/domain/stays';
import { countedDays, type Traveler } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { dateRangeSmart, dateSpan, dayMonth, dayMonthSmart, days } from '@/lib/uk';
import { HIT, time, useTheme } from '@/theme';

/** Клітинки під один день, від великої: беремо найбільшу, з якою поїздка вміщається в один рядок. */
const CELLS = [16, 12, 10, 8];

/** Дні поїздки хрестиками: товстий там, де є знімок, а де знімків немає, лише крейда. */
const DayStrip = memo(function DayStrip({ seen, start, end, width }: { seen: readonly Day[]; start: Day; end: Day; width: number }) {
  const theme = useTheme();
  const { art, height } = useMemo(() => {
    const total = end - start + 1;
    const cell = CELLS.find((size) => size * total <= width) ?? CELLS[CELLS.length - 1];
    const cells = Math.floor(width / cell);
    const known = new Set(seen);
    const line = Array.from({ length: total }, (_, i) => (known.has(start + i) ? '#' : 'o')).join('');
    const rows = Array.from({ length: Math.ceil(total / cells) }, (_, i) => line.slice(i * cells, (i + 1) * cells));
    const threads = [
      { d: crossPath(rows, 'o', cell), stroke: theme.faint, width: Math.max(1.2, cell * 0.11) },
      { d: crossPath(rows, '#', cell), stroke: theme.text.go, width: cell * 0.26 },
    ];
    return { art: threads.filter((a) => a.d !== ''), height: rows.length * cell };
  }, [seen, start, end, width, theme]);
  return <Picture art={art} box={{ x: 0, y: 0, width, height }} width={width} height={height} />;
});

type Props = {
  found: Found;
  /** Дати після виправлень. */
  dates: Span;
  on: boolean;
  me: Traveler;
  today: Day;
  /** Скільки місця між полями екрана. */
  width: number;
  onToggle: () => void;
  onDates: (dates: Span) => void;
  /** Додати лише цю: відкриває звичайну форму. Для неточних дат виправляє їх одразу. */
  onAlone: () => void;
};

/** Одна знахідка. Доки її не вибрано, нашивку лише накреслено крейдою. */
export function StayCard({ found: f, dates, on, me, today, width, onToggle, onDates, onAlone }: Props) {
  const theme = useTheme();
  const [edit, setEdit] = useState(false);
  const { start, end } = dates;
  const c = country(f.country);
  const when = f.open ? `з ${dayMonthSmart(start, today)}, ще там` : dateRangeSmart(start, end, today);
  const total = end - start + 1;
  const free = countedDays(f.country, me, dates) === 0;
  const blank = guessed({ ...dates, seen: f.seen });
  const notes = [
    f.edge && 'Знімки біля самого кордону: може, це ще Україна.',
    f.was && `Зараз записано ${dateSpan(f.was.start, f.was.end)}, а знімки є і в інші дні.`,
    f.transit && 'Проїздом.',
    free && `${c.in[0].toLocaleUpperCase('uk')}${c.in.slice(1)} дні не рахуються.`,
    f.via.length > 0 && `Дорогою: ${f.via.map((code) => country(code).name).join(', ')}.`,
  ].filter(Boolean);
  const name = `${c.name}, ${when}`;
  const guess = blank > 0 && `${days(blank)} без знімків: це припущення`;
  const size = 60;
  const column = width - 32 - size - 14 - 3;
  return (
    <Card pad={0}>
      <Press
        accessibilityRole="checkbox"
        aria-checked={on}
        accessibilityLabel={[`${name}, ${days(total)}`, ...notes, guess].filter(Boolean).join('. ')}
        feel="tick"
        row
        onPress={onToggle}
        style={{ gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View>
            <CountryPatch code={f.country} size={size} empty />
            <Animated.View
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                opacity: on ? 1 : 0,
                transform: [{ scale: on ? 1 : 1.18 }],
                transitionProperty: ['opacity', 'transform'],
                transitionDuration: time.base,
              }}
            >
              <CountryPatch code={f.country} size={size} />
            </Animated.View>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="h3">{c.name}</T>
            <T v="small">{`${when}, ${days(total)}`}</T>
            {notes.length > 0 && (
              <T v="small" color={theme.sub}>
                {notes.join(' ')}
              </T>
            )}
          </View>
          <Check on={on} />
        </View>
        {guess && (
          <View style={{ marginLeft: size + 14, gap: 6 }}>
            <DayStrip seen={f.seen} start={start} end={end} width={column} />
            <T v="meta" color={theme.sub}>
              {guess}
            </T>
          </View>
        )}
      </Press>
      {edit && (
        <Animated.View
          entering={FadeIn.duration(time.base).reduceMotion(ReduceMotion.System)}
          style={{ paddingHorizontal: 16, paddingTop: 12, gap: 8 }}
        >
          <Edge
            label="В'їзд"
            day={start}
            min={start - 60}
            max={end}
            note={f.left === null ? undefined : `Останній знімок удома ${dayMonth(f.left)}`}
            onChange={(day) => onDates({ start: day, end })}
          />
          {!f.open && (
            <Edge
              label="Виїзд"
              day={end}
              min={start}
              max={today}
              note={f.back === null ? undefined : `Перший знімок удома ${dayMonth(f.back)}`}
              onChange={(day) => onDates({ start, end: day })}
            />
          )}
        </Animated.View>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingTop: 2, paddingBottom: 4 }}>
        {f.tripId === null ? (
          <>
            <Action
              label={edit ? 'Готово' : 'Змінити дати'}
              spoken={`${edit ? 'Готово' : 'Змінити дати'}: ${name}`}
              onPress={() => setEdit(!edit)}
            />
            <Action label="Додати окремо" spoken={`Додати окремо: ${name}`} onPress={onAlone} />
          </>
        ) : (
          <Action label="Виправити дати" spoken={`Виправити дати: ${name}`} onPress={onAlone} />
        )}
      </View>
    </Card>
  );
}

function Action({ label, spoken, onPress }: { label: string; spoken: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={spoken} style={{ minHeight: HIT, justifyContent: 'center', paddingHorizontal: 10 }}>
      <T v="smallStrong" color={theme.text.go} style={STITCHED}>
        {label}
      </T>
    </Press>
  );
}

/** Перший чи останній день: посунути на день і побачити, на що спертись. */
function Edge({
  label,
  day,
  min,
  max,
  note,
  onChange,
}: {
  label: string;
  day: Day;
  min: Day;
  max: Day;
  note?: string;
  onChange: (day: Day) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <T v="smallStrong" accessibilityLiveRegion="polite">{`${label} ${dayMonth(day)}`}</T>
        {note && (
          <T v="meta" color={theme.sub}>
            {note}
          </T>
        )}
      </View>
      <IconButton icon="minus" label={`${label} раніше`} feel="tick" disabled={day <= min} onPress={() => onChange(day - 1)} />
      <IconButton icon="plus" label={`${label} пізніше`} feel="tick" disabled={day >= max} onPress={() => onChange(day + 1)} />
    </View>
  );
}
