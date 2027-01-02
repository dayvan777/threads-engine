import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Row, Section, STITCHED } from '@/components/card';
import { Equation } from '@/components/equation';
import { Icon } from '@/components/icon';
import { Land } from '@/components/land';
import { Press } from '@/components/press';
import { Says } from '@/components/says';
import { SlideButton } from '@/components/slide';
import { T } from '@/components/text';
import { Ticket } from '@/components/ticket';
import { country } from '@/data/countries';
import { crossingNow } from '@/domain/changes';
import { sayPlan } from '@/domain/say';
import { pocketOf } from '@/domain/pocket';
import { LIMIT, WINDOW } from '@/domain/schengen';
import {
  checkTrip,
  countsFor,
  currentTrip,
  nextTrip,
  overview,
  passportLimit,
  permitOn,
  tally,
  type Traveler,
  tripEnd,
  tripStart,
  WARN_AT,
} from '@/domain/travel';
import { addMonths, type Day, toDay } from '@/lib/dates';
import { NOTIFY } from '@/lib/notify';
import { dateRange, dateSpan, dayMonth, dayMonthSmart, dayMonthYear, days, plural, relativeDay, roughly } from '@/lib/uk';
import { allowReminders, useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { HIT, radius, useTheme } from '@/theme';
import { cross } from './cross';

type Props = { person: Traveler; today: Day };

/** Перший вечір після в'їзду: вдома чекають на два слова. */
export function WriteHomeCard({ person, today }: Props) {
  const theme = useTheme();
  const trips = useStore((s) => s.trips);
  const wrote = useStore((s) => s.settings.wroteFor);
  const here = currentTrip(trips, person, today);
  if (!here || today - tripStart(here) > 1 || wrote === here.id) return null;
  const done = () => useStore.getState().set({ wroteFor: here.id });
  return (
    <Says mood="talk">
      <View style={{ gap: 2 }}>
        <T v="strong">Напиши своїм, як доїдеш. Хоч о третій ночі.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
          <Press
            onPress={() => {
              done();
              router.push(`/share?what=trip&id=${here.id}`);
            }}
            style={{ minHeight: HIT, justifyContent: 'center' }}
          >
            <T v="smallStrong" color={theme.text.go} style={STITCHED}>
              Написати рідним
            </T>
          </Press>
          <Press onPress={done} style={{ minHeight: HIT, justifyContent: 'center' }}>
            <T v="smallStrong" color={theme.sub} style={STITCHED}>
              Уже написано
            </T>
          </Press>
        </View>
      </View>
    </Says>
  );
}

/**
 * Головна дія дня: перетягнути автобус через кордон. Країну, людей і транспорт підказують поїздки,
 * тож на самому кордоні досить одного руху. Помилку повертає «Скасувати», а деталі міняє шторка.
 */
export function CheckInCard({ person, today }: Props) {
  const theme = useTheme();
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const here = currentTrip(trips, person, today);
  const { kind, country: code, travelerIds, transport } = crossingNow({ trips }, person, today);
  const company = travelers.filter((t) => t.id !== person.id && travelerIds.includes(t.id)).map((t) => t.name);
  const sheet = () => router.push(`/stamp?kind=${kind}`);
  const n = here ? today - tripStart(here) + 1 : 0;
  return (
    <Card style={{ gap: 14, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h2">{here ? `${person.name} ${country(here.country).in}` : 'Перетинаєш кордон?'}</T>
          <T color={theme.sub}>
            {here
              ? `${n}-й день${here.end ? `, виїзд ${relativeDay(toDay(here.end), today)}` : ', дати виїзду ще немає'}${countsFor(here.country, person, { start: today, end: today }) ? '' : '. Тут дні не рахуються'}`
              : code
                ? `Перетягни автобус, і лічильник піде сам${company.length ? `. З тобою ${company.join(', ')}` : ''}`
                : "Відміть в'їзд, і лічильник піде сам. День в'їзду вже рахується."}
          </T>
        </View>
        {code && <Land code={code} size={64} />}
      </View>
      <SlideButton
        key={kind}
        back={kind === 'out'}
        label={!code ? "Відмітити в'їзд" : kind === 'out' ? `Виїзд ${country(code).from}` : `В'їзд ${country(code).to}`}
        hint={code ? 'Записує сьогоднішній день. Можна скасувати' : 'Далі спитаємо, куди'}
        onDone={() => (code ? cross({ kind, country: code, travelerIds, on: today, transport }) : sheet())}
      />
      {code && <Button kind="plain" size="s" label={kind === 'out' ? 'Інший день чи люди' : 'Інша країна, день чи люди'} onPress={sheet} />}
    </Card>
  );
}

/** Просимо дозвіл лише тоді, коли є про що нагадати, і лише раз. Далі це вирішують у налаштуваннях. */
export function RemindersCard({ person, today }: Props) {
  const theme = useTheme();
  const access = useAccess((s) => s.access);
  const trips = useStore((s) => s.trips);
  const { sample, remindersAsked } = useStore((s) => s.settings);
  if (!NOTIFY || sample || remindersAsked || access !== 'ask') return null;
  if (!currentTrip(trips, person, today) && !nextTrip(trips, person, today)) return null;
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <T v="h2">Нагадати до ліміту?</T>
        <T color={theme.sub}>За 14, 7, 3 і 1 день до останнього дня. За 10 днів про дорогу додому, а напередодні поїздки про документи.</T>
      </View>
      <View style={{ gap: 4 }}>
        <Button kind="secondary" icon="bell-ringing" label="Увімкнути нагадування" onPress={() => void allowReminders()} />
        <Button kind="plain" label="Обійтись без них" onPress={() => useStore.getState().set({ remindersAsked: true })} />
      </View>
    </Card>
  );
}

/** Паспорт, з яким скоро не пустять. Про кого вже сказав квиток наступної поїздки, про того не повторюємо. */
export function PassportAlert({ person, today }: Props) {
  const theme = useTheme();
  const travelers = useStore((s) => s.travelers);
  const next = useNextTrip(person, today);
  const said = next?.verdict.why === 'passport' ? next.verdict.who : [];
  const risky = travelers.filter((t) => t.passport.expires && toDay(t.passport.expires) < addMonths(today, 6) && !said.includes(t));
  if (risky.length === 0) return null;
  return (
    <View style={{ gap: 8 }}>
      {risky.map((t) => {
        const last = passportLimit(t.passport, today);
        const c = theme.field[last === null && !permitOn(t, today) ? 'stop' : 'warn'];
        const title = `${t.name}: паспорт до ${dayMonthYear(toDay(t.passport.expires!))}`;
        const line = last === null ? 'До Шенгену за безвізом із ним уже не можна' : `З поїздки треба повернутись до ${dayMonth(last)}`;
        return (
          <Press
            key={t.id}
            onPress={() => router.push(`/traveler?id=${t.id}`)}
            accessibilityLabel={`${title}. ${line}`}
            patch={{ face: c.bg, edge: c.chipEdge, seam: c.ink, radius: radius.xl }}
            face={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 18 }}
          >
            <Icon name="warning" size={24} color={c.ink} />
            <View style={{ flex: 1, gap: 2 }}>
              <T v="strong" color={c.ink}>
                {title}
              </T>
              <T v="small" color={c.sub}>
                {line}
              </T>
            </View>
            <Icon name="caret-right" size={16} color={c.ink} />
          </Press>
        );
      })}
    </View>
  );
}

/** Найближча поїздка людини і відповідь на неї для всіх, хто їде. */
function useNextTrip(person: Traveler, today: Day) {
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  return useMemo(() => {
    const trip = nextTrip(trips, person, today);
    return trip ? { trip, ...checkTrip(trip, { trips, travelers, today }) } : null;
  }, [trips, travelers, person, today]);
}

export function NextTripCard({ person, today }: Props) {
  const theme = useTheme();
  const next = useNextTrip(person, today);
  if (!next)
    return (
      <Section title="Наступна поїздка">
        <Card style={{ gap: 16 }}>
          <T color={theme.sub}>Вибери дати, і ми скажемо, чи вистачить днів кожному з родини.</T>
          <Button kind="secondary" icon="calendar-plus" label="Перевірити дати" onPress={() => router.navigate('/plan')} />
        </Card>
      </Section>
    );
  const { trip, start, end, check, verdict } = next;
  const { state } = verdict;
  const mine = check.people.find((p) => p.traveler.id === person.id);
  const answer =
    state !== 'go'
      ? sayPlan(check).line
      : mine?.counts
        ? `Можна їхати, лишиться ${days(mine.leftAfter)}`
        : 'Можна їхати, дні тут не рахуються';
  return (
    <Section title="Наступна поїздка" action={{ label: 'Усі поїздки', onPress: () => router.navigate('/passport') }}>
      <Ticket
        code={trip.country}
        away={start - today}
        title={country(trip.country).name}
        dates={dateRange(start, end)}
        when={relativeDay(start, today)}
        length={days(end - start + 1)}
        state={state}
        answer={answer}
        onPress={() => router.push(`/trip?id=${trip.id}`)}
      />
    </Section>
  );
}

/** Довший список спершу згорнутий: перші поїздки повернуться найраніше, вони й важливі. */
const SHORT_LIST = 5;

/** Звідки взялось головне число: рівняння і поїздки, які забрали дні. Іде за датою на шкалі. */
export function ReceiptCard({ person, day, today, onShow }: Props & { day: Day; onShow: (day: Day) => void }) {
  const theme = useTheme();
  const trips = useStore((s) => s.trips);
  const pocket = useStore(pocketOf);
  const [all, setAll] = useState(false);
  const { rows, used, back, left } = tally(trips, person, day, today);
  if (rows.length === 0) return null;

  const o = overview(trips, person, day, today);
  const byDays = o.why === 'days';
  /** З приблизних дат питаємо про одну поїздку за раз: спершу про ту, що забрала найбільше. */
  const rough = rows.filter((r) => r.trip.rough && r.days > 0).sort((a, b) => b.days - a.days)[0];
  const shown = all || rows.length <= SHORT_LIST + 1 ? rows : rows.slice(0, SHORT_LIST);
  return (
    <Section
      title={o.until === null && byDays ? `Використано ${used} з ${LIMIT}` : `Звідки ${days(o.days)}`}
      hint={day === today ? 'Кожен день повертається через 180 днів' : `Якщо рахувати на ${dayMonthSmart(day, today)}`}
      action={{ label: 'Правило 90/180', onPress: () => router.push('/article/rule90') }}
    >
      <List>
        {left !== null && (
          <View key="sum" style={{ padding: 20, gap: 12 }}>
            <Equation
              used={used}
              back={back}
              left={left}
              state={left === 0 && o.until === null ? 'stop' : left <= WARN_AT ? 'warn' : 'go'}
            />
            {!byDays && (
              <T v="strong">
                {o.until !== null
                  ? `Але паспорт дозволяє лише до ${dayMonth(o.until)}`
                  : o.inside
                    ? 'Але паспорт уже недійсний'
                    : 'Але з цим паспортом уже не пустять'}
              </T>
            )}
          </View>
        )}
        {shown.map(({ trip, days: n, counts, start, end }) => {
          const open = trip.end === null;
          const dates = open ? `з ${dayMonth(tripStart(trip))}` : dateSpan(tripStart(trip), tripEnd(trip, today));
          const title = `${country(trip.country).name}, ${roughly(trip.rough, dates)}`;
          const last = end + WINDOW;
          const fate = !counts
            ? 'дні тут не рахуються'
            : n === 0
              ? 'ці дні вже враховано'
              : open
                ? 'ще триває'
                : `${plural(n, 'повернеться', 'повернуться', 'повернуться')} ${dateSpan(start + WINDOW, last)}`;
          const line = pocket?.after.some((t) => t.id === trip.id) ? `${fate}, записано без дотику` : fate;
          return (
            <Row
              key={trip.id}
              title={title}
              subtitle={line}
              accessibilityLabel={n === 0 ? `${title}, ${line}` : `${title}: мінус ${days(n)}, ${line}`}
              accessibilityHint={n === 0 ? undefined : 'Показати на шкалі день, коли вони повернуться'}
              onPress={n === 0 ? undefined : () => onShow(last)}
              trail={
                n > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <T v="row">−{n}</T>
                    <Icon name="caret-right" size={14} color={theme.faint} />
                  </View>
                )
              }
            />
          );
        })}
        {rough && (
          <Row
            key="rough"
            icon="pencil-simple"
            title="Уточнити дати"
            subtitle={`${country(rough.trip.country).name}: підкажуть штампи, квитки або фото`}
            accessibilityLabel={`Уточнити дати: ${country(rough.trip.country).name}`}
            onPress={() => router.push(`/trip?id=${rough.trip.id}`)}
          />
        )}
        {shown.length < rows.length && (
          <Row
            key="all"
            title={`Показати всі ${rows.length} ${plural(rows.length, 'поїздку', 'поїздки', 'поїздок')}`}
            onPress={() => setAll(true)}
            trail={<Icon name="caret-down" size={16} color={theme.sub} />}
          />
        )}
      </List>
    </Section>
  );
}
