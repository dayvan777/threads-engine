import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Button, Chip, ChipRow, IconButton } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Page } from '@/components/page';
import { TRANSPORT } from '@/components/pickers';
import { Press } from '@/components/press';
import { Stamp } from '@/components/stamp';
import { T } from '@/components/text';
import { TicketStub } from '@/components/ticket';
import { country } from '@/data/countries';
import { stayReport } from '@/domain/report';
import { sayPlan } from '@/domain/say';
import { checkTrip, countedDays, daysAway, type Traveler, type Trip, tripEnd, tripsOf, tripStart } from '@/domain/travel';
import { type Day, yearMonth } from '@/lib/dates';
import { dateRange, dateRangeSmart, days, plural, relativeDay } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';
import { EXPORT_LABEL, exportReport } from './export';
import { Guilloche } from './guilloche';
import { stampPage } from './page-layout';

const isNow = (trip: Trip, today: Day) => trip.end === null || tripEnd(trip, today) >= today;

/** Патерн: список. Заплановане квитками, минуле сторінками паспорта, по одній на рік. */
export function PassportScreen() {
  const theme = useTheme();
  const { wide } = useLayout();
  const today = useToday();
  const me = useActive();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const setActive = useStore((s) => s.setActive);
  const [rows, setRows] = useState(false);

  const mine = tripsOf(trips, me).sort((a, b) => tripStart(b) - tripStart(a));
  const been = mine.filter((t) => tripStart(t) <= today);
  const planned = mine.filter((t) => tripStart(t) > today).reverse();
  const years = [...new Set(been.map((t) => yearMonth(tripStart(t)).year))];

  const tickets = planned.length > 0 && (
    <View style={{ gap: 8 }}>
      {planned.map((trip) => (
        <Planned key={trip.id} trip={trip} today={today} />
      ))}
    </View>
  );
  const about = (
    <List>
      {been.length > 0 && (
        <Row
          icon="export"
          title={EXPORT_LABEL}
          subtitle="Поїздки за 180 днів, українською та англійською. Стане в пригоді, якщо спитають на кордоні."
          onPress={() => exportReport(stayReport(trips, me, today), me)}
        />
      )}
      <Row
        icon="seal-check"
        title="Справжніх штампів більше немає"
        subtitle="З квітня 2026 у Шенгені дні рахує система EES. Тому варто мати власний запис."
        onPress={() => router.push('/article/ees')}
      />
    </List>
  );
  const pages = been.length ? (
    years.map((year) => <YearPage key={year} year={year} trips={been.filter((t) => yearMonth(tripStart(t)).year === year)} person={me} today={today} rows={rows} />)
  ) : (
    <Empty name={travelers.length > 1 ? me.name : null} planned={planned.length > 0} today={today} onAdd={() => router.push('/trip')} />
  );

  return (
    <Page
      title="Паспорт"
      actions={
        <>
          {been.length > 0 && (
            <IconButton icon={rows ? 'stamp' : 'list-bullets'} label={rows ? 'Показати штампами' : 'Показати списком'} feel="tick" onPress={() => setRows(!rows)} />
          )}
          <IconButton icon="plus" label="Додати поїздку" color={theme.card} bg={theme.ink} onPress={() => router.push('/trip')} />
        </>
      }
    >
      {travelers.length > 1 && (
        <ChipRow label="Чий паспорт">
          {travelers.map((t) => (
            <Chip key={t.id} label={t.name} selected={t.id === me.id} onPress={() => setActive(t.id)} />
          ))}
        </ChipRow>
      )}
      {wide ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
          <View style={{ flex: 1, gap: 24 }}>{pages}</View>
          <View style={{ width: 380, gap: 24 }}>
            {tickets && <Section title="Попереду">{tickets}</Section>}
            {about}
          </View>
        </View>
      ) : (
        <>
          {tickets}
          {pages}
          {about}
        </>
      )}
    </Page>
  );
}

function Planned({ trip, today }: { trip: Trip; today: Day }) {
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const { start, end, check, verdict } = checkTrip(trip, { trips, travelers, today });
  return (
    <TicketStub
      title={country(trip.country).name}
      dates={`${dateRangeSmart(start, end, today)}, ${days(end - start + 1)}`}
      length={days(end - start + 1)}
      when={relativeDay(start, today)}
      state={verdict.state}
      answer={verdict.state === 'go' ? sayPlan(check).title : sayPlan(check).line}
      onPress={() => router.push(`/trip?id=${trip.id}`)}
    />
  );
}

type PageProps = { trips: Trip[]; person: Traveler; today: Day };

/** Сторінка паспорта за один рік: скільки днів за кордоном і поїздки, з яких вони склались. */
function YearPage({ year, trips, person, today, rows }: PageProps & { year: number; rows: boolean }) {
  const theme = useTheme();
  const places = new Set(trips.map((t) => t.country)).size;
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      {!rows && <Guilloche />}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h2">{String(year)}</T>
          <T v="small" color={theme.sub}>
            {`${trips.length} ${plural(trips.length, 'поїздка', 'поїздки', 'поїздок')}, ${places} ${plural(places, 'країна', 'країни', 'країн')}`}
          </T>
        </View>
        <Amount v="numL">{days(daysAway(trips, today))}</Amount>
      </View>
      {rows ? <TripRows trips={trips} person={person} today={today} /> : <Stamps trips={trips} today={today} />}
    </Card>
  );
}

const openTrip = (trip: Trip) => router.push(`/trip?id=${trip.id}`);

function describe(trip: Trip, today: Day) {
  const start = tripStart(trip);
  const end = tripEnd(trip, today);
  const count = end - start + 1;
  return { start, end, count, label: `${country(trip.country).name}, ${dateRange(start, end)}, ${days(count)}. Відкрити` };
}

function Stamps({ trips, today }: Omit<PageProps, 'person'>) {
  const [width, setWidth] = useState(0);
  const { spots, height } = stampPage(
    trips.map((t) => ({ id: t.id, days: describe(t, today).count })),
    width,
  );
  return (
    <View style={{ paddingHorizontal: 8, paddingBottom: 20 }}>
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={{ height }}>
        {width > 0 &&
          spots.map((spot, i) => {
            const trip = trips[i];
            const { start, end, count, label } = describe(trip, today);
            return (
              <Press key={spot.id} onPress={() => openTrip(trip)} accessibilityLabel={label} scale={0.95} style={{ position: 'absolute', left: spot.x, top: spot.y }}>
                <Stamp
                  seed={trip.id}
                  code={trip.country}
                  start={start}
                  end={trip.end === null ? null : end}
                  count={count}
                  transport={trip.transport}
                  state={isNow(trip, today) ? 'now' : 'past'}
                  width={spot.width}
                />
              </Press>
            );
          })}
      </View>
    </View>
  );
}

function TripRows({ trips, person, today }: PageProps): ReactNode {
  const theme = useTheme();
  return trips.map((trip) => {
    const { start, end, count, label } = describe(trip, today);
    const counted = countedDays(trip.country, person, { start, end });
    return (
      <View key={trip.id} style={{ borderTopWidth: 1, borderColor: theme.line }}>
        <Row
          icon={trip.transport ? TRANSPORT[trip.transport].icon : 'path'}
          title={country(trip.country).name}
          subtitle={[dateRange(start, end), isNow(trip, today) && 'триває', counted === 0 ? 'не рахується' : counted < count && `рахується ${counted}`].filter(Boolean).join(', ')}
          onPress={() => openTrip(trip)}
          accessibilityLabel={label}
          trail={
            <T v="num" color={counted > 0 ? theme.ink : theme.faint}>
              {count}
            </T>
          }
        />
      </View>
    );
  });
}

/** `name` потрібне лише в родині: коли людина одна, і так зрозуміло, чий паспорт. */
function Empty({ name, planned, today, onAdd }: { name: string | null; planned: boolean; today: Day; onAdd: () => void }) {
  const theme = useTheme();
  const none = planned ? 'минулих поїздок немає' : 'поїздок поки немає';
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      <Guilloche />
      <View style={{ alignItems: 'center', gap: 24, padding: 32 }}>
        <Stamp seed="empty" code="PL" start={today} end={today + 6} count={7} state="plan" width={206} />
        <View style={{ gap: 4, alignItems: 'center' }}>
          <T v="h2" center>{name ? `${name}: ${none}` : none[0].toUpperCase() + none.slice(1)}</T>
          <T color={theme.sub} center style={{ maxWidth: 340 }}>
            Додай поїздки за останні 180 днів, і лічильник покаже точне число.
          </T>
        </View>
        <Button icon="plus" label="Додати поїздку" onPress={onAdd} />
      </View>
    </Card>
  );
}
