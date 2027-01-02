import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, IconButton } from '@/components/button';
import { Calendar } from '@/components/calendar';
import { Card, List, Row, Section } from '@/components/card';
import { Field, Toggle } from '@/components/controls';
import { CountryPatch } from '@/components/land';
import { CountryPicker, PeoplePicker, TRANSPORT, TransportPicker } from '@/components/pickers';
import { Restored } from '@/components/restored';
import { Lifted } from '@/components/scroll';
import { leave, Sheet, useOpen } from '@/components/sheet';
import { Stamp } from '@/components/stamp';
import { Stitched } from '@/components/stitched';
import { T } from '@/components/text';
import { country, type CountryCode } from '@/data/countries';
import { crossing } from '@/data/crossings';
import { WINDOW } from '@/domain/schengen';
import { sayPlan } from '@/domain/say';
import { checkTrip, countedParts, groupRoom, type PlanCheck, type Traveler, type Trip, untilOf } from '@/domain/travel';
import type { Origin } from '@/features/found/target';
import { pocketOf } from '@/domain/pocket';
import { PocketCard } from '@/features/days/pocket';
import { TripPacking } from '@/features/guide/packing';
import { Fixes, PeopleAnswer } from '@/features/plan/verdict';
import { slider } from '@/lib/a11y';
import { addMonths, type Day, toDay, toISO } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { capitalize, dateRange, dateRangeSmart, dayMonth, days, daysWord, relativeDay } from '@/lib/uk';
import { useDraft } from '@/state/drafts';
import { useActive, useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { pickData, useStore } from '@/state/store';
import { type FieldColors, radius, useTheme, type Verdict } from '@/theme';

const WEB = process.env.EXPO_OS === 'web';

/** Поїздка: спершу відповідь, редагування в тій самій шторці. */
export function TripSheet() {
  const { id, from, edit } = useLocalSearchParams<{ id?: string; from?: Origin; edit?: '1' }>();
  const trip = useStore((s) => s.trips.find((t) => t.id === id));
  const [editing, setEditing] = useState(edit === '1');
  // Редактор щоразу відкривається заново: дати могли щойно посунути у відповіді.
  if (editing || !trip) return <TripEditor trip={trip} found={from !== undefined} onSaved={trip ? () => setEditing(false) : leave} />;
  return <TripView trip={trip} onEdit={() => setEditing(true)} />;
}

const NEW = { country: 'PL', start: null, end: null, open: false } as const;

/** `found`: дати щойно знайшлись у фото чи у Хронології, це не забута чернетка. */
function TripEditor({ trip, found, onSaved }: { trip: Trip | undefined; found: boolean; onSaved: () => void }) {
  const theme = useTheme();
  const today = useToday();
  const me = useActive();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const form = useDraft(
    'trip',
    trip
      ? {
          country: trip.country,
          who: trip.travelerIds,
          start: trip.start,
          end: trip.end,
          open: trip.end === null,
          rough: trip.rough,
          transport: trip.transport,
        }
      : { ...NEW, who: [me.id] },
    !trip,
  );
  const { country: code, open, rough = false, transport } = form.value;
  const start = form.value.start === null ? null : toDay(form.value.start);
  const end = form.value.end === null ? null : toDay(form.value.end);
  // Людину з чернетки могли вже видалити.
  const known = form.value.who.filter((id) => travelers.some((t) => t.id === id));
  const who = known.length ? known : [me.id];
  const [error, setError] = useState<{ text: string } | null>(null);

  const pick = (day: Day) => {
    setError(null);
    // Поки виїзду немає, пізніший день це він, а раніший виправляє в'їзд. Обидва вже є: починаємо спочатку.
    if (start === null || end !== null) form.patch({ start: toISO(day), end: null, open: false });
    else if (day < start) form.patch({ start: toISO(day) });
    else form.patch({ end: toISO(day), open: false });
  };

  const { rough: _, ...kept } = trip ?? {};
  /** Поїздка, якою вона стане після збереження. Поки дати не вибрано, її немає. */
  const next: Trip | null =
    form.value.start !== null && (end !== null || open)
      ? {
          ...kept,
          id: trip?.id ?? 'new',
          travelerIds: who,
          country: code,
          start: form.value.start,
          end: form.value.end,
          // Дати попереду й так лише план.
          ...(rough && toDay(form.value.start) <= today && { rough }),
          ...(transport && { transport }),
        }
      : null;
  const save = () => {
    if (start === null) return setError({ text: "Вибери в календарі день в'їзду, а потім день виїзду." });
    if (next === null) return setError({ text: start <= today ? 'Вибери день виїзду або познач, що ви ще там.' : 'Вибери день виїзду.' });
    const store = useStore.getState();
    const before = pickData(store);
    store.saveTrip({ ...next, id: trip?.id ?? newId() });
    haptic.success();
    form.done();
    showToast(`Поїздку ${country(code).to} збережено`, () => useStore.getState().restore(before));
    onSaved();
  };

  const people = travelers.filter((t) => who.includes(t.id));
  const others = trips.filter((t) => t.id !== trip?.id);
  const limit =
    start !== null && start > today
      ? untilOf(groupRoom({ trips: others, travelers: people, country: code, from: start, to: start, today })?.[0], start)
      : undefined;
  const seen = next && checkTrip(next, { trips, travelers, today });

  return (
    <Sheet title={trip ? 'Змінити поїздку' : 'Нова поїздка'} footer={<Button icon="check" label="Зберегти поїздку" onPress={save} />}>
      {form.restored && !found && <Restored onClear={form.clear} />}
      <Field label="Країна">
        <CountryPicker value={code} onChange={(next) => form.patch({ country: next })} />
      </Field>
      {travelers.length > 1 && (
        <Field label="Хто їде">
          <PeoplePicker people={travelers} value={who} onChange={(next) => form.patch({ who: next })} />
        </Field>
      )}
      <Lifted when={error}>
        <Field
          label={
            start === null ? "День в'їзду" : seen === null ? 'День виїзду' : `${dateRange(start, seen.end)}, ${days(seen.end - start + 1)}`
          }
          error={error?.text}
        >
          <Card pad={12}>
            <Calendar
              value={{ start, end }}
              onPick={pick}
              today={today}
              allowedUntil={limit}
              min={addMonths(today, -36)}
              max={addMonths(today, 18)}
              initial={start ?? today}
            />
          </Card>
        </Field>
      </Lifted>
      {start !== null && start <= today && (
        <List>
          <Toggle
            title="Ще там"
            subtitle="Дня виїзду поки немає, лічильник іде далі"
            value={open}
            onChange={(on) => {
              form.patch({ open: on, end: null });
              setError(null);
            }}
          />
          <Toggle
            title="Дати приблизні"
            subtitle="Порахуємо за ними й нагадаємо уточнити"
            value={rough}
            onChange={(on) => form.patch({ rough: on })}
          />
        </List>
      )}
      {seen && seen.end >= today && seen.verdict.state !== 'go' && (
        <PeopleAnswer title check={seen.check} start={seen.start} end={seen.end} today={today} />
      )}
      <Field label="Чим їдеш" hint="Необов'язково. Допоможе показати потрібний кордон.">
        <TransportPicker value={transport} onChange={(next) => form.patch({ transport: next })} />
      </Field>
      <T v="small" color={theme.sub}>
        {"Дні в'їзду та виїзду рахуються повністю, навіть якщо ти перетинаєш кордон опівночі."}
      </T>
    </Sheet>
  );
}

function TripView({ trip, onEdit }: { trip: Trip; onEdit: () => void }) {
  const theme = useTheme();
  const open = useOpen();
  const today = useToday();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const who = travelers.filter((t) => trip.travelerIds.includes(t.id));
  const { start, end, verdict, ...seen } = checkTrip(trip, { trips, travelers, today });
  const state = start > today ? 'plan' : end >= today ? 'now' : 'past';
  const place = crossing(trip.crossingId);
  const check = state === 'past' ? null : seen.check;
  const colors = check && theme.field[verdict.state];
  const auto = useStore((s) => pocketOf(s)?.after.some((t) => t.id === trip.id) ?? false);

  const move = (from: Day, to: Day) => useStore.getState().saveTrip({ ...trip, start: toISO(from), end: toISO(to) });
  const remove = () => {
    const store = useStore.getState();
    const before = pickData(store);
    leave();
    store.removeTrip(trip.id);
    showToast(`Поїздку ${country(trip.country).to} видалено`, () => useStore.getState().restore(before));
  };

  return (
    <Sheet
      title={country(trip.country).name}
      answer={
        check && colors
          ? {
              colors,
              content: (
                <TripAnswer
                  code={trip.country}
                  state={verdict.state}
                  check={check}
                  colors={colors}
                  start={start}
                  end={end}
                  today={today}
                  onEnd={trip.end === null ? undefined : (day) => move(start, day)}
                />
              ),
            }
          : undefined
      }
    >
      {auto && <PocketCard sheet={{ edit: onEdit, leave }} />}
      {check ? (
        <>
          {state === 'now' && trip.end === null && (
            <Button icon="sign-out" label="Відмітити виїзд" onPress={() => open('/stamp?kind=out')} />
          )}
          <PeopleAnswer check={check} start={start} end={end} today={today} />
          {state === 'plan' && (
            <Fixes
              check={check}
              start={start}
              end={end}
              onFix={(fix) => {
                const before = pickData(useStore.getState());
                if (fix.kind === 'dates') move(fix.start, fix.end);
                else useStore.getState().saveTrip({ ...trip, travelerIds: fix.ids });
                showToast(fix.kind === 'dates' ? `Нові дати: ${dateRange(fix.start, fix.end)}` : `Прибрано з поїздки: ${fix.out}`, () =>
                  useStore.getState().restore(before),
                );
              }}
            />
          )}
        </>
      ) : (
        <PastTrip trip={trip} who={who} start={start} end={end} today={today} />
      )}
      {trip.rough && (
        <Card style={{ gap: 12 }}>
          <T v="strong">Дати приблизні</T>
          <T color={theme.sub}>Точні знайдеш на штампах у паспорті, у квитках, виписці з картки або у фото з дороги.</T>
          <Button
            size="s"
            kind="secondary"
            icon="pencil-simple"
            label="Уточнити дати"
            onPress={onEdit}
            style={{ alignSelf: 'flex-start' }}
          />
        </Card>
      )}
      {state === 'plan' && (
        <Section title="Збори">
          <TripPacking trip={trip} />
        </Section>
      )}
      <List>
        {trip.transport && state !== 'past' && (
          <Row
            icon={TRANSPORT[trip.transport].icon}
            title={place ? `${TRANSPORT[trip.transport].label}, ${place.ua}` : TRANSPORT[trip.transport].label}
            subtitle="Подивитись черги на кордоні"
            onPress={() => open(place ? `/crossing/${place.id}` : '/border')}
          />
        )}
        {state !== 'past' && (
          <Row
            icon="share-fat"
            title={state === 'now' ? 'Написати рідним, що все гаразд' : 'Поділитись поїздкою'}
            subtitle="Карткою для сторіс або словами"
            onPress={() => open(`/share?what=trip&id=${trip.id}`)}
          />
        )}
        <Row icon="pencil-simple" title="Змінити поїздку" onPress={onEdit} />
        <Row icon="trash" title="Видалити поїздку" danger onPress={remove} />
      </List>
    </Sheet>
  );
}

/** Відповідь на всю ширину: скільки днів, коли і чи можна. Виїзд рухається тут же. */
function TripAnswer({
  code,
  check,
  state,
  colors: c,
  start,
  end,
  today,
  onEnd,
}: {
  code: CountryCode;
  check: PlanCheck;
  state: Verdict;
  colors: FieldColors;
  start: Day;
  end: Day;
  today: Day;
  onEnd?: (day: Day) => void;
}) {
  const theme = useTheme();
  const length = end - start + 1;
  const say = sayPlan(check);
  const least = Math.max(start, today);
  const most = start + 364;
  const text = `Виїзд ${dayMonth(end)}`;
  const a11y = onEnd
    ? WEB
      ? ({ role: 'group', accessibilityLabel: 'День виїзду' } as const)
      : slider({
          label: 'День виїзду',
          text: `${text}, ${days(length)}. ${say.title}`,
          now: end,
          min: least,
          max: most,
          onChange: onEnd,
          page: 7,
          home: least,
        })
    : null;
  return (
    <View style={{ gap: 20 }}>
      <View
        accessible
        accessibilityLabel={`${say.title}. ${days(length)}, ${dateRange(start, end)}, ${relativeDay(start, today)}`}
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', gap: 12 }}
      >
        <View style={{ flex: 1, gap: 12 }}>
          <T v="lead" color={c.ink}>
            {say.title}
          </T>
          <Stitched colors={theme.scene[state]} width={190} height={92}>
            {length}
          </Stitched>
          <View>
            <T v="lead" color={c.ink}>{`${daysWord(length)}, ${dateRange(start, end)}`}</T>
            <T v="small" color={c.sub}>
              {start > today ? relativeDay(start, today) : 'триває зараз'}
            </T>
          </View>
        </View>
        {/* Нашивка ще не пришита, а приколота: поїздка попереду. */}
        <View style={{ alignSelf: 'center', transform: [{ rotate: '5deg' }] }}>
          <CountryPatch code={code} size={112} />
        </View>
      </View>
      {onEnd && (
        <View
          {...a11y}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 4, borderRadius: radius.full, backgroundColor: c.chip }}
        >
          <IconButton
            icon="minus"
            label="Виїхати на день раніше"
            feel="tick"
            kind="go"
            on={c}
            disabled={end <= least}
            onPress={() => onEnd(end - 1)}
          />
          <T v="strong" color={c.ink} center accessibilityLiveRegion="polite" style={{ flex: 1 }}>
            {text}
          </T>
          <IconButton
            icon="plus"
            label="Виїхати на день пізніше"
            feel="tick"
            kind="go"
            on={c}
            disabled={end >= most}
            onPress={() => onEnd(end + 1)}
          />
        </View>
      )}
    </View>
  );
}

function PastTrip({ trip, who, start, end, today }: { trip: Trip; who: Traveler[]; start: Day; end: Day; today: Day }) {
  const theme = useTheme();
  const place = crossing(trip.crossingId);
  const parts = who.flatMap((t) => countedParts(trip.country, t, { start, end }));
  const counted = parts.length > 0;
  const back = { start: Math.min(...parts.map((s) => s.start)) + WINDOW, end: Math.max(...parts.map((s) => s.end)) + WINDOW };
  const facts = [
    who.map((t) => t.name).join(', '),
    trip.transport ? TRANSPORT[trip.transport].label : null,
    place ? `пункт пропуску ${place.ua}` : null,
  ].filter(Boolean) as string[];
  return (
    <>
      <View style={{ alignItems: 'center', gap: 20 }}>
        <Stamp
          seed={trip.id}
          code={trip.country}
          start={start}
          end={end}
          count={end - start + 1}
          transport={trip.transport}
          state="past"
          width={280}
          under={theme.paper}
        />
        <View style={{ gap: 2 }}>
          {facts.map((fact) => (
            <T key={fact} color={theme.sub} center>
              {fact}
            </T>
          ))}
        </View>
      </View>
      <Card>
        <T v="strong">{!counted ? 'Ці дні не рахуються' : today >= back.end ? 'Дні вже повернулись' : 'Коли повернуться ці дні'}</T>
        <T color={theme.sub}>
          {!counted
            ? `${capitalize(country(trip.country).in)} обмеження 90/180 на тебе не діє.`
            : today >= back.end
              ? 'Минуло понад 180 днів, на лічильник вони не впливають.'
              : back.start === back.end
                ? dateRangeSmart(back.start, back.end, today)
                : `${dateRangeSmart(Math.max(back.start, today + 1), back.end, today)}, по одному щодня.`}
        </T>
      </Card>
    </>
  );
}
