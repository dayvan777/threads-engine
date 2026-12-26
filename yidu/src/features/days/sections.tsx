import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Equation } from '@/components/equation';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { Ticket } from '@/components/ticket';
import { country } from '@/data/countries';
import { sayPlan } from '@/domain/say';
import { LIMIT, WINDOW } from '@/domain/schengen';
import {
  checkTrip,
  countedStays,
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
import { dateRange, dateSpan, dayMonth, dayMonthSmart, dayMonthYear, days, plural, relativeDay } from '@/lib/uk';
import { allowReminders, useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';

type Props = { person: Traveler; today: Day };

/** Головна дія дня: відмітити перетин кордону. */
export function CheckInCard({ person, today }: Props) {
  const theme = useTheme();
  const trips = useStore((s) => s.trips);
  const here = currentTrip(trips, person, today);
  if (here) {
    const n = today - tripStart(here) + 1;
    return (
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 4 }}>
          <T v="h2">{`${person.name} ${country(here.country).in}`}</T>
          <T color={theme.sub}>
            {`${n}-й день${here.end ? `, виїзд ${relativeDay(toDay(here.end), today)}` : ', дати виїзду ще немає'}`}
            {!countsFor(here.country, person, { start: today, end: today }) && '. Тут дні не рахуються'}
          </T>
        </View>
        <Button icon="sign-out" label="Відмітити виїзд" onPress={() => router.push('/stamp?kind=out')} />
      </Card>
    );
  }
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <T v="h2">Перетинаєш кордон?</T>
        <T color={theme.sub}>{"Відміть в'їзд, і лічильник піде сам. День в'їзду вже рахується."}</T>
      </View>
      <Button icon="stamp" label="Відмітити в'їзд" onPress={() => router.push('/stamp?kind=in')} />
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
        <T color={theme.sub}>За 14, 7, 3 і 1 день до останнього дня. І напередодні дороги, щоб перевірити документи.</T>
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
            scale={0.99}
            style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.bg }}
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
  const trips = useStore((s) => s.trips);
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
  const answer = state !== 'go' ? sayPlan(check).line : mine?.counts ? `Можна їхати, лишиться ${days(mine.leftAfter)}` : 'Можна їхати, дні тут не рахуються';
  return (
    <Section title="Наступна поїздка" action={{ label: 'Усі поїздки', onPress: () => router.navigate('/passport') }}>
      <Ticket
        title={country(trip.country).name}
        dates={dateRange(start, end)}
        when={relativeDay(start, today)}
        length={days(end - start + 1)}
        stays={countedStays(trips, person, today, mine?.leave?.by ?? start - 1)}
        end={end}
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
  const [all, setAll] = useState(false);
  const { rows, used, back, left } = tally(trips, person, day, today);
  if (rows.length === 0) return null;

  const o = overview(trips, person, day, today);
  const byDays = o.why === 'days';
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
            <Equation used={used} back={back} left={left} state={left === 0 && o.until === null ? 'stop' : left <= WARN_AT ? 'warn' : 'go'} />
            {!byDays && (
              <T v="strong">
                {o.until !== null ? `Але паспорт дозволяє лише до ${dayMonth(o.until)}` : o.inside ? 'Але паспорт уже недійсний' : 'Але з цим паспортом уже не пустять'}
              </T>
            )}
          </View>
        )}
        {shown.map(({ trip, days: n, counts, start, end }) => {
          const open = trip.end === null;
          const title = `${country(trip.country).name}, ${open ? `з ${dayMonth(tripStart(trip))}` : dateSpan(tripStart(trip), tripEnd(trip, today))}`;
          const last = end + WINDOW;
          const line = !counts
            ? 'дні тут не рахуються'
            : n === 0
              ? 'ці дні вже враховано'
              : open
                ? 'ще триває'
                : `${plural(n, 'повернеться', 'повернуться', 'повернуться')} ${dateSpan(start + WINDOW, last)}`;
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
        {shown.length < rows.length && <Row key="all" title={`Показати всі ${rows.length} ${plural(rows.length, 'поїздку', 'поїздки', 'поїздок')}`} onPress={() => setAll(true)} trail={<Icon name="caret-down" size={16} color={theme.sub} />} />}
      </List>
    </Section>
  );
}
