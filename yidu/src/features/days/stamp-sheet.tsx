import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Chips } from '@/components/button';
import { Calendar } from '@/components/calendar';
import { List, Row } from '@/components/card';
import { Field } from '@/components/controls';
import { DayPatch } from '@/components/day-patch';
import { DaysAnswer } from '@/components/days-answer';
import { CountryPicker, PeoplePicker, TransportPicker } from '@/components/pickers';
import { leave, Sheet } from '@/components/sheet';
import { Stamp } from '@/components/stamp';
import { type CountryCode, country, isCountryCode } from '@/data/countries';
import { crossing } from '@/data/crossings';
import { checkIn, checkOut, crossingNow } from '@/domain/changes';
import { ownerOf } from '@/domain/pocket';
import { isDate } from '@/domain/read';
import { sayAnswer, sayShort } from '@/domain/say';
import { countsFor, currentTrip, overview, permitsOn, type Transport, tripStart } from '@/domain/travel';
import { type Day, toDay } from '@/lib/dates';
import { capitalize, dayMonth } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { pickData, useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';
import { cross } from './cross';

/**
 * Відмітка перетину кордону. Відповідь видно ще до того, як поставити штамп.
 * `country` і `on` дає телефон, коли сам помітив кордон: пункту поруч могло й не бути, а день міг уже минути.
 */
export function StampSheet() {
  const params = useLocalSearchParams<{ kind?: string; crossing?: string; country?: string; on?: string }>();
  const out = params.kind === 'out';
  const theme = useTheme();
  const today = useToday();
  const active = useActive();
  const owner = useStore(ownerOf);
  const seen = isDate(params.on) ? Math.min(toDay(params.on), today) : null;
  // Кордон перетнув той, чий телефон, хоч на екрані могли лишитись дні іншої людини.
  const me = (seen !== null && owner) || active;
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);

  const place = crossing(params.crossing);
  const here = currentTrip(trips, me, today);
  const guess = crossingNow({ trips }, me, today);
  const inside = travelers.filter((t) => currentTrip(trips, t, today));
  const people = out ? inside : travelers;

  const told = isCountryCode(params.country) ? params.country : null;
  const [code, setCode] = useState<CountryCode>(place?.country ?? told ?? (out ? null : guess.country) ?? 'PL');
  const [who, setWho] = useState<string[]>(() =>
    out ? (here?.travelerIds ?? inside.map((t) => t.id)) : guess.kind === 'in' ? guess.travelerIds : [me.id],
  );
  const [transport, setTransport] = useState<Transport | undefined>(guess.transport ?? 'bus');
  const [day, setDay] = useState<Day>(seen ?? today);
  const [other, setOther] = useState(seen !== null && seen < today - 1);

  const chosen = people.filter((t) => who.includes(t.id));
  /** Поїздки, які ця відмітка закриє. Раніше за останній в'їзд її не поставити. */
  const closing = chosen.flatMap((t) => currentTrip(trips, t, today) ?? []).filter((t) => out || t.end === null);
  const earliest = closing.length ? Math.max(...closing.map(tripStart)) : undefined;
  const on = Math.max(day, earliest ?? day);
  const input = { id: 'preview', travelerIds: who, country: code, on, transport, crossingId: params.crossing };
  const data = pickData(useStore.getState());
  const after = out ? checkOut(data, who, on, () => 'preview-2') : checkIn(data, input);

  const save = () => {
    cross({ kind: out ? 'out' : 'in', country: code, travelerIds: who, on, transport, crossingId: params.crossing });
    leave();
  };

  const rows = chosen.map((t) => ({
    t,
    o: overview(after.trips, t, today, today),
    free: !out && !countsFor(code, t, { start: on, end: on }),
  }));
  // У шапці той, чий екран відкрито, а як він не їде, то перший із вибраних.
  const lead = rows.find((r) => r.t.id === me.id) ?? rows[0];
  const state = lead?.free ? 'go' : (lead?.o.state ?? 'go');
  const from = out ? (closing[0]?.country ?? code) : code;
  const seed = {
    seed: `${from}${out}`,
    code: from,
    start: out ? (earliest ?? on) : on,
    end: out ? on : null,
    count: out ? on - (earliest ?? on) + 1 : today - on + 1,
    transport: out ? closing[0]?.transport : transport,
  };

  return (
    <Sheet
      title={out ? 'Виїзд' : "В'їзд"}
      answer={{
        colors: theme.field[state],
        content: (
          <DaysAnswer
            state={state}
            {...(!lead
              ? { headline: out ? 'Хто виїжджає?' : "Хто в'їжджає?", line: 'Вибери хоча б одну людину' }
              : lead.free
                ? {
                    headline: `${capitalize(country(code).in)} дні не рахуються`,
                    line: `${lead.t.name}: тут діє ${permitsOn(lead.t, today).find((p) => p.country === code)?.kind === 'protection' ? 'захист' : 'документ'}`,
                  }
                : sayAnswer(lead.o, today, today))}
            aside={
              <View
                style={{
                  width: 148,
                  paddingVertical: 14,
                  alignItems: 'center',
                  borderRadius: radius.m,
                  borderCurve: 'continuous',
                  backgroundColor: theme.patch.linen.face,
                  boxShadow: `0px 4px 0px ${theme.scene[state].under}`,
                  transform: [{ rotate: '4deg' }],
                }}
              >
                <Stamp {...seed} state="past" straight width={124} under={theme.patch.linen.face} />
              </View>
            }
          />
        ),
      }}
      footer={<Button icon="stamp" label={out ? 'Відмітити виїзд' : 'Поставити штамп'} feel={false} onPress={save} />}
    >
      {!out && (
        <Field label="Країна, куди в'їжджаєш">
          <CountryPicker value={code} onChange={setCode} />
        </Field>
      )}
      {people.length > 1 && (
        <Field label={out ? 'Хто виїжджає' : "Хто в'їжджає"}>
          <PeoplePicker people={people} value={who} onChange={setWho} />
        </Field>
      )}
      <Field label="День" hint={on === today ? 'Сьогоднішній день уже рахується.' : undefined}>
        <Chips label="День">
          <Chip label="Сьогодні" selected={!other && on === today} onPress={() => (setDay(today), setOther(false))} />
          {(earliest ?? 0) < today && (
            <Chip label="Вчора" selected={!other && on === today - 1} onPress={() => (setDay(today - 1), setOther(false))} />
          )}
          {(earliest ?? 0) < today && (
            <Chip icon="calendar-blank" label={other ? dayMonth(on) : 'Інший'} selected={other} onPress={() => setOther(true)} />
          )}
        </Chips>
        {other && <Calendar value={{ start: on, end: on }} onPick={setDay} today={today} max={today} min={earliest} initial={on} />}
      </Field>
      {!out && (
        <Field label="Чим їдеш">
          <TransportPicker value={transport} onChange={setTransport} />
        </Field>
      )}
      {rows.length > 1 && (
        <List>
          {rows.map(({ t, o, free }) => (
            <Row
              key={t.id}
              lead={<DayPatch o={o} />}
              title={t.name}
              subtitle={free ? `${country(code).in} дні не рахуються` : sayShort(o)}
            />
          ))}
        </List>
      )}
    </Sheet>
  );
}
