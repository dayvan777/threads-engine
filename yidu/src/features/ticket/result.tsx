import { router } from 'expo-router';
import { type ReactNode, useEffect, useEffectEvent, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button } from '@/components/button';
import { Field } from '@/components/controls';
import { Icon } from '@/components/icon';
import { CountryPicker, PeoplePicker, TransportPicker } from '@/components/pickers';
import { Lifted } from '@/components/scroll';
import { Stitched } from '@/components/stitched';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { sayShort } from '@/domain/say';
import { draftOf, type Ticket } from '@/domain/ticket';
import { keepPlan, type Plan, planOf } from '@/domain/ticket-plan';
import { checkTrip, firstCommonStart, groupRoom, overview, type Traveler, type Trip, tripEnd, tripStart, untilOf } from '@/domain/travel';
import { Fixes, PeopleAnswer } from '@/features/plan/verdict';
import type { Day } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { dayMonth } from '@/lib/uk';
import { useActive } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { pickData, useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { rise } from '@/theme/motion';
import { Dates } from './dates';
import { Frame, Words } from './frame';
import { PaperTicket } from './paper';
import { notesOf, type Sky, skyOf } from './say';
import type { Reading } from './use-reading';
import { Way } from './way';

const NEXT = { country: 'Вибрати країну', start: "Вибрати день в'їзду", end: 'Вибрати день виїзду' } as const;
const DONE = { new: 'Додати поїздку', update: 'Оновити поїздку', close: 'Записати виїзд', same: 'Відкрити поїздку' } as const;

/** Чи записано, де людина була напередодні: тоді про дорогу не з дому нагадувати нема чого. */
const coveredOn = (trips: readonly Trip[], who: readonly string[], day: Day, today: Day) =>
  trips.some((t) => t.travelerIds.some((id) => who.includes(id)) && tripStart(t) <= day && tripEnd(t, today) >= Math.min(day, today) - 1);

/** Прочитаний квиток: відповідь угорі, сам квиток, нижче все, що можна виправити. Записує лише людина. */
export function Result({ ticket, reading, today }: { ticket: Ticket; reading: Reading; today: Day }) {
  const theme = useTheme();
  const { edits, edit, example, failed } = reading;
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const me = useActive();
  /** Про що нагадала головна кнопка: це поле під'їжджає вгору. */
  const [asked, setAsked] = useState<{ what: Plan['missing'] } | null>(null);

  const draft = useMemo(() => draftOf(ticket), [ticket]);
  const plan = useMemo(() => planOf(draft, edits, { trips, me: me.id, today }), [draft, edits, trips, me.id, today]);
  const { country: code, start, end, fit, next, who, missing } = plan;
  const people = useMemo(() => travelers.filter((t) => who.includes(t.id)), [travelers, who]);
  const others = useMemo(() => (fit.kind === 'new' ? trips : trips.filter((t) => t.id !== fit.trip.id)), [trips, fit]);
  const seen = useMemo(() => next && checkTrip(next, { trips, travelers, today }), [next, trips, travelers, today]);
  const room = useMemo(
    () =>
      code !== null && start !== null && end === null && start > today
        ? groupRoom({ trips: others, travelers: people, country: code, from: start, to: start, today })?.[0]
        : undefined,
    [code, start, end, others, people, today],
  );
  const opens = code !== null && start !== null && room?.days === 0 ? firstCommonStart(others, people, code, today, start, 1) : null;
  const sky = skyOf({ draft, plan, seen, room, opens, today });
  const past = seen !== null && seen.end < today;
  /** Відповідь, на яку ще можна вплинути. */
  const live = past || fit.kind === 'same' ? null : seen;

  const { state } = sky;
  /** Клек прочитав: вібрація каже, чи все гаразд, ще до того, як людина дочитає. */
  const nudge = useEffectEvent(() => haptic[state === 'go' ? 'success' : 'warning']());
  useEffect(() => nudge(), [ticket]);

  if (draft.way === 'inside')
    return (
      <Nothing
        sky={sky}
        footer={
          <>
            <Button label="Вибрати інший квиток" onPress={reading.again} />
            <Button kind="plain" label="Додати вручну" onPress={() => router.push('/trip')} />
          </>
        }
      />
    );

  const keep = () => {
    if (fit.kind === 'same') return router.replace(`/trip?id=${fit.trip.id}`);
    const store = useStore.getState();
    const before = pickData(store);
    store.restore(keepPlan(before, plan, newId));
    haptic.success();
    const to = `Поїздку ${country(next!.country).to}`;
    showToast(fit.kind === 'new' ? `${to} додано` : fit.kind === 'update' ? `${to} оновлено` : `Виїзд ${dayMonth(end!)} записано`, () =>
      useStore.getState().restore(before),
    );
    router.dismissTo(past ? '/passport' : '/');
  };
  const notes = notesOf({ ticket, draft, plan, failed, today, known: start !== null && coveredOn(others, who, start, today) });

  return (
    <Frame
      verdict={state}
      example={example}
      top={<Answer sky={sky} />}
      picture={<Scene sky={sky} />}
      footer={
        example ? (
          <Button label="Вибрати свій квиток" onPress={reading.again} />
        ) : missing ? (
          <Button label={NEXT[missing]} onPress={() => setAsked({ what: missing })} />
        ) : (
          // Не вистачає днів: головним стає виправлення, але квиток уже куплено, тож записати можна й так.
          <Button
            kind={live && !live.check.ok ? 'secondary' : 'primary'}
            icon={fit.kind === 'same' ? undefined : 'calendar-check'}
            label={DONE[fit.kind]}
            feel={false}
            onPress={keep}
          />
        )
      }
    >
      <Animated.View entering={rise} style={{ gap: 12 }}>
        <PaperTicket
          ticket={ticket}
          chosen={code}
          today={today}
          onAddBack={draft.way === 'there' && !example ? reading.addBack : undefined}
        />
        {notes.length > 0 && (
          <View style={{ gap: 6, paddingHorizontal: 4 }}>
            {notes.map((note) => (
              <T key={note} v="small" color={theme.sub}>
                {note}
              </T>
            ))}
          </View>
        )}
      </Animated.View>
      {live && (
        <>
          <PeopleAnswer check={live.check} start={live.start} end={live.end} today={today} />
          <Fixes
            check={live.check}
            start={live.start}
            end={live.end}
            onFix={(fix) => edit(fix.kind === 'dates' ? { start: fix.start, end: fix.end } : { who: fix.ids })}
          />
        </>
      )}
      {past && fit.kind !== 'same' && next && (
        <After trips={others} next={next} person={people.find((t) => t.id === me.id) ?? people[0]} today={today} />
      )}
      {fit.kind !== 'same' && (
        <>
          <Lifted when={asked?.what === 'country' ? asked : null}>
            <Field label="Країна">
              <CountryPicker row={code !== null} value={code} onChange={(country) => edit({ country })} />
            </Field>
          </Lifted>
          <Lifted when={asked && asked.what !== 'country' ? asked : null}>
            <Dates plan={plan} today={today} until={start === null ? undefined : untilOf(room, start)} onEdit={edit} />
          </Lifted>
          {travelers.length > 1 && (
            <Field label="Хто їде">
              <PeoplePicker people={travelers} value={who} onChange={(who) => edit({ who })} />
            </Field>
          )}
          <Field label="Чим їдеш">
            <TransportPicker value={plan.transport} onChange={(transport) => edit({ transport })} />
          </Field>
        </>
      )}
      {!example && <Button kind="plain" label="Вибрати інший квиток" onPress={reading.again} />}
    </Frame>
  );
}

function Answer({ sky: { state, title, number, lines, spoken } }: { sky: Sky }) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const c = theme.field[state];
  if (number === undefined) return <Words title={title} text={lines[0]} verdict={state} />;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={spoken} accessibilityLiveRegion="polite" style={{ gap: 10 }}>
      <T v="lead" color={c.ink}>
        {title}
      </T>
      {/* Поруч із числом, а коли літери великі, то під ним: дати не рвуться посеред слова. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4 }}>
        <Stitched colors={theme.scene[state]} width={150} height={height < 720 ? 78 : 100} sew>
          {number}
        </Stitched>
        <View style={{ maxWidth: '100%' }}>
          {lines.map((line) => (
            <T key={line} v="lead" color={c.ink}>
              {line}
            </T>
          ))}
        </View>
      </View>
    </View>
  );
}

function Scene({ sky: { state, mood, number } }: { sky: Sky }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const small = height < 720;
  return (
    <Way
      bare
      dip={32}
      width={width}
      colors={theme.scene[state]}
      land={small ? 92 : 104}
      size={small ? 104 : 124}
      mood={mood}
      cheer={state === 'go' ? number : 0}
      place={width > 700 ? 0.62 : 0.82}
    />
  );
}

/** Записувати нічого: лише слова, дорога й Клек. */
export function Nothing({ sky, footer }: { sky: Sky; footer: ReactNode }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const small = height < 720;
  return (
    <Frame
      sky
      top={<Words title={sky.title} text={sky.lines[0]} />}
      picture={
        <View style={{ marginTop: 16 }}>
          <Way
            width={width}
            colors={theme.scene[sky.state]}
            land={small ? 136 : undefined}
            size={small ? 132 : 176}
            mood={sky.mood}
            cheer={sky.mood === 'happy' ? 1 : 0}
            place={width > 700 ? 0.5 : 0.36}
          />
        </View>
      }
      footer={footer}
    />
  );
}

/** Минула поїздка вже нічого не дозволить і не заборонить, але змінить залишок. Кажемо, на скільки. */
function After({ trips, next, person, today }: { trips: readonly Trip[]; next: Trip; person: Traveler; today: Day }) {
  const theme = useTheme();
  const [now, then] = [trips, [...trips, next]].map((list) => overview(list, person, today, today));
  const same = sayShort(now) === sayShort(then);
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Icon name={then.state === 'go' ? 'check-circle-fill' : 'warning-circle-fill'} size={22} color={theme.text[then.state]} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong">{`${next.travelerIds.length > 1 ? `${person.name}, якщо` : 'Якщо'} додати: ${sayShort(then)}`}</T>
        <T v="small" color={theme.sub}>
          {same ? 'На залишок днів це вже не впливає' : `Зараз у застосунку: ${sayShort(now)}`}
        </T>
      </View>
    </View>
  );
}
