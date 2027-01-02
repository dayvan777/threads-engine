import { useState } from 'react';
import { View } from 'react-native';
import { IconButton } from '@/components/button';
import { Calendar } from '@/components/calendar';
import { Card, List, STITCHED } from '@/components/card';
import { Field, Toggle } from '@/components/controls';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import type { Edits, Plan } from '@/domain/ticket-plan';
import { addMonths, type Day, weekday } from '@/lib/dates';
import { dayMonthSmart, WEEKDAYS } from '@/lib/uk';
import { HIT, useTheme } from '@/theme';

type Props = {
  plan: Plan;
  today: Day;
  /** До якого дня можна бути, якщо в'їхати в цей день. */
  until: Day | null | undefined;
  onEdit: (edits: Edits) => void;
};

/** Дати з квитка: посунути на день або вибрати в календарі. Поки якоїсь бракує, календар уже відкрито. */
export function Dates({ plan: { start, end, open, missing }, today, until, onEdit }: Props) {
  const theme = useTheme();
  const [more, setMore] = useState(false);
  const asked = missing === 'start' || missing === 'end';
  const pick = (day: Day) => {
    // День в'їзду до квитка додому або день виїзду до квитка туди. Обидва вже є: починаємо спочатку.
    if (start === null) onEdit(end !== null && day <= end ? { start: day } : { start: day, end: null });
    else if (end !== null) onEdit({ start: day, end: null, open: false });
    else onEdit(day < start ? { start: day } : { end: day, open: false });
  };
  return (
    <View style={{ gap: 12 }}>
      <Field label={missing === 'start' ? "День в'їзду" : missing === 'end' ? (start! > today ? 'Коли назад?' : 'День виїзду') : 'Дати'}>
        <Card pad={12} style={{ gap: 8 }}>
          {start !== null && (
            <Edge label="В'їзд" day={start} today={today} max={end ?? undefined} onChange={(day) => onEdit({ start: day })} />
          )}
          {end !== null && <Edge label="Виїзд" day={end} today={today} min={start ?? undefined} onChange={(day) => onEdit({ end: day })} />}
          {(more || asked) && (
            <Calendar
              value={{ start, end }}
              onPick={pick}
              today={today}
              allowedUntil={end === null ? until : undefined}
              min={addMonths(today, -36)}
              max={addMonths(today, 18)}
              initial={start ?? end ?? today}
            />
          )}
          {!asked && (
            <Press
              aria-expanded={more}
              onPress={() => setMore(!more)}
              style={{ minHeight: HIT, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 4 }}
            >
              <T v="smallStrong" color={theme.text.go} style={STITCHED}>
                {more ? 'Сховати календар' : 'Вибрати в календарі'}
              </T>
            </Press>
          )}
        </Card>
      </Field>
      {start !== null && start <= today && end === null && (
        <List>
          <Toggle
            title="Ще там"
            subtitle="Дня виїзду поки немає, лічильник іде далі"
            value={open}
            onChange={(on) => onEdit({ open: on })}
          />
        </List>
      )}
    </View>
  );
}

/** Один край поїздки: день, день тижня і крок у кожен бік. */
function Edge({
  label,
  day,
  today,
  min = -Infinity,
  max = Infinity,
  onChange,
}: {
  label: string;
  day: Day;
  today: Day;
  min?: Day;
  max?: Day;
  onChange: (day: Day) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
      <View style={{ flex: 1 }}>
        <T v="strong" accessibilityLiveRegion="polite">{`${label} ${dayMonthSmart(day, today)}`}</T>
        <T v="small" color={theme.sub}>
          {WEEKDAYS[weekday(day)]}
        </T>
      </View>
      <IconButton icon="minus" label={`${label} раніше`} feel="tick" disabled={day <= min} onPress={() => onChange(day - 1)} />
      <IconButton icon="plus" label={`${label} пізніше`} feel="tick" disabled={day >= max} onPress={() => onChange(day + 1)} />
    </View>
  );
}
