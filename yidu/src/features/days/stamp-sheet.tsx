import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Chips } from '@/components/button';
import { Calendar } from '@/components/calendar';
import { Field } from '@/components/controls';
import { Icon } from '@/components/icon';
import { CountryPicker, PeoplePicker, TransportPicker } from '@/components/pickers';
import { leave, Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { type CountryCode, country } from '@/data/countries';
import { crossing } from '@/data/crossings';
import { checkIn, checkOut } from '@/domain/changes';
import { sayShort } from '@/domain/say';
import { countsFor, currentTrip, nextTrip, overview, type Transport, tripStart } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { newId } from '@/lib/id';
import { dayMonth } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { showStamp, showToast } from '@/state/overlay';
import { pickData, useStore } from '@/state/store';
import { useTheme } from '@/theme';

/** Відмітка перетину кордону. Відповідь видно ще до того, як поставити штамп. */
export function StampSheet() {
  const params = useLocalSearchParams<{ kind?: string; crossing?: string }>();
  const out = params.kind === 'out';
  const theme = useTheme();
  const today = useToday();
  const me = useActive();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);

  const place = crossing(params.crossing);
  const here = currentTrip(trips, me, today);
  const planned = nextTrip(trips, me, today);
  const inside = travelers.filter((t) => currentTrip(trips, t, today));
  const people = out ? inside : travelers;

  const [code, setCode] = useState<CountryCode>(place?.country ?? planned?.country ?? 'PL');
  const [who, setWho] = useState<string[]>(() =>
    out ? (here?.travelerIds ?? inside.map((t) => t.id)) : (planned?.travelerIds ?? [me.id]),
  );
  const [transport, setTransport] = useState<Transport | undefined>(planned?.transport ?? 'bus');
  const [day, setDay] = useState<Day>(today);
  const [other, setOther] = useState(false);

  const chosen = people.filter((t) => who.includes(t.id));
  /** Поїздки, які ця відмітка закриє. Раніше за останній в'їзд її не поставити. */
  const closing = chosen.flatMap((t) => currentTrip(trips, t, today) ?? []).filter((t) => out || t.end === null);
  const earliest = closing.length ? Math.max(...closing.map(tripStart)) : undefined;
  const on = Math.max(day, earliest ?? day);
  const input = { id: 'preview', travelerIds: who, country: code, on, transport, crossingId: params.crossing };
  const data = pickData(useStore.getState());
  const after = out ? checkOut(data, who, on, () => 'preview-2') : checkIn(data, input);

  const save = () => {
    const store = useStore.getState();
    const before = pickData(store);
    if (out) store.checkOut(who, on);
    else store.checkIn({ ...input, id: newId() });
    leave();
    if (out) showStamp({ country: closing[0].country, start: tripStart(closing[0]), end: on, transport: closing[0].transport });
    else showStamp({ country: code, start: on, end: null, transport });
    showToast(out ? `Виїзд ${dayMonth(on)} записано` : `В'їзд ${dayMonth(on)} записано`, () => useStore.getState().restore(before));
  };

  return (
    <Sheet title={out ? 'Виїзд' : "В'їзд"} footer={<Button icon="stamp" label={out ? 'Відмітити виїзд' : 'Поставити штамп'} feel={false} onPress={save} />}>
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
          {(earliest ?? 0) < today && <Chip label="Вчора" selected={!other && on === today - 1} onPress={() => (setDay(today - 1), setOther(false))} />}
          {(earliest ?? 0) < today && <Chip icon="calendar-blank" label={other ? dayMonth(on) : 'Інший'} selected={other} onPress={() => setOther(true)} />}
        </Chips>
        {other && (
          <Calendar
            value={{ start: on, end: on }}
            onPick={setDay}
            today={today}
            max={today}
            min={earliest}
            initial={on}
          />
        )}
      </Field>
      {!out && (
        <Field label="Чим їдеш">
          <TransportPicker value={transport} onChange={setTransport} />
        </Field>
      )}
      <View style={{ gap: 10, paddingVertical: 4 }}>
        {chosen.map((t) => {
          const o = overview(after.trips, t, today, today);
          const free = !out && !countsFor(code, t, { start: on, end: on });
          return (
            <View key={t.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Icon name={o.state === 'go' ? 'check-circle-fill' : 'warning-circle-fill'} size={20} color={theme.text[free ? 'go' : o.state]} />
              <T v="small" style={{ flex: 1 }}>
                {free ? `${t.name}: ${country(code).in} дні не рахуються` : `${t.name}: ${sayShort(o)}`}
              </T>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
