import { router } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Chip, ChipRow, IconButton } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Segmented } from '@/components/controls';
import { Page } from '@/components/page';
import { TRANSPORT } from '@/components/pickers';
import { Press } from '@/components/press';
import { Stamp } from '@/components/stamp';
import { T } from '@/components/text';
import { TicketStub } from '@/components/ticket';
import { country } from '@/data/countries';
import { passportOf } from '@/domain/passport';
import { stayReport } from '@/domain/report';
import { sayPlan } from '@/domain/say';
import { checkTrip, countedDays, daysAway, type Traveler, type Trip, tripEnd, tripStart } from '@/domain/travel';
import { type Day, yearMonth } from '@/lib/dates';
import { dateRange, dateRangeSmart, days, plural, relativeDay, roughly } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { usePlus } from '@/state/plus';
import { useStore } from '@/state/store';
import { PlusCard } from '@/features/plus/card';
import { YearCard } from '@/features/year/card';
import { useLayout, useTheme } from '@/theme';
import { Cloth, GAP, SIDE } from './cloth';
import { Europe } from './europe';
import { EXPORT_LABEL, exportReport } from './export';
import { Guilloche } from './guilloche';
import { stampPage } from './page-layout';

type Look = 'cloth' | 'stamps' | 'rows';
const LOOKS: { value: Look; label: string }[] = [
  { value: 'cloth', label: 'Рушник' },
  { value: 'stamps', label: 'Штампи' },
  { value: 'rows', label: 'Список' },
];

const isNow = (trip: Trip, today: Day) => trip.end === null || tripEnd(trip, today) >= today;

/** Патерн: список. Поїздки рушником, штампами або рядками, а поруч мапа і нашивки країн. */
export function PassportScreen() {
  const { wide } = useLayout();
  const today = useToday();
  const me = useActive();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const setActive = useStore((s) => s.setActive);
  const plus = usePlus();
  const [look, setLook] = useState<Look>('cloth');

  const view = useMemo(() => passportOf(trips, me, today), [trips, me, today]);
  const been = view.sewn.map((t) => t.trip);
  const planned = view.chalk.map((t) => t.trip).reverse();
  const years = [...new Set(been.map((t) => yearMonth(tripStart(t)).year))];

  const tickets = planned.length > 0 && (
    <View style={{ gap: 8 }}>
      {planned.map((trip) => (
        <Planned key={trip.id} trip={trip} today={today} />
      ))}
    </View>
  );
  const search = () => router.push('/photos');
  const about = (
    <List>
      {been.length > 0 && (
        <Row
          icon="images-fill"
          tone="yellow"
          title="Знайти поїздки у фото"
          subtitle="Раптом якусь забуто. Шукаємо за місцем і часом знімків."
          onPress={search}
        />
      )}
      {been.length > 0 && (
        <Row
          icon="file-text-fill"
          tone="blue"
          title={EXPORT_LABEL}
          subtitle="Поїздки за 180 днів, українською та англійською. Стане в пригоді, якщо спитають на кордоні."
          onPress={() => exportReport(stayReport(trips, me, today), me)}
        />
      )}
      <Row
        icon="seal-check-fill"
        tone="green"
        title="Справжніх штампів більше немає"
        subtitle="З квітня 2026 у Шенгені дні рахує система EES. Тому варто мати власний запис."
        onPress={() => router.push('/article/ees')}
      />
    </List>
  );
  // Хто вже вишив хоч одну поїздку, знає, що пропонуємо. Решту не турбуємо.
  const offer = been.length > 0 && !plus && <PlusCard />;
  const add = () => router.push('/trip');
  const pages =
    look === 'cloth' || been.length === 0 ? (
      <Cloth view={view} today={today} name={travelers.length > 1 ? me.name : null} onAdd={add} onSearch={search} />
    ) : (
      years.map((year) => (
        <YearPage
          key={year}
          year={year}
          trips={been.filter((t) => yearMonth(tripStart(t)).year === year)}
          person={me}
          today={today}
          rows={look === 'rows'}
        />
      ))
    );
  const views = been.length > 0 && <Segmented label="Як показати поїздки" value={look} options={LOOKS} onChange={setLook} />;

  return (
    <Page
      title="Паспорт"
      actions={
        <>
          {been.length > 0 && <IconButton icon="share-fat" label="Поділитись рушником" onPress={() => router.push('/share?what=cloth')} />}
          <IconButton icon="plus" label="Додати поїздку" kind="go" onPress={add} />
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
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: GAP }}>
          <View style={{ flex: 1, gap: 24 }}>
            {views}
            {pages}
          </View>
          <View style={{ width: SIDE, gap: 32 }}>
            <YearCard />
            {look !== 'cloth' && tickets && <Section title="Попереду">{tickets}</Section>}
            <Europe places={view.places} />
            {offer}
            {about}
          </View>
        </View>
      ) : (
        <>
          {views}
          {look !== 'cloth' && tickets}
          {pages}
          <YearCard />
          <Europe places={view.places} />
          {offer}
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
      code={trip.country}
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
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          paddingHorizontal: 20,
          paddingTop: 18,
          paddingBottom: 14,
        }}
      >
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
  return {
    start,
    end,
    count,
    label: `${country(trip.country).name}, ${roughly(trip.rough, dateRange(start, end))}, ${days(count)}. Відкрити`,
  };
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
              <Press
                key={spot.id}
                onPress={() => openTrip(trip)}
                accessibilityLabel={label}
                scale={0.95}
                style={{ position: 'absolute', left: spot.x, top: spot.y }}
              >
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
          subtitle={[
            roughly(trip.rough, dateRange(start, end)),
            isNow(trip, today) && 'триває',
            counted === 0 ? 'не рахується' : counted < count && `рахується ${counted}`,
          ]
            .filter(Boolean)
            .join(', ')}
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
