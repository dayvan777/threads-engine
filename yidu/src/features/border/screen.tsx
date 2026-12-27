import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Amount } from '@/components/amount';
import { Button, Chip, ChipRow } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Icon } from '@/components/icon';
import { CountryPatch } from '@/components/land';
import { LinkRow, TextLink } from '@/components/link';
import { keepClear, useTabInset } from '@/components/page';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { country } from '@/data/countries';
import { type Crossing, CROSSINGS, type Neighbour } from '@/data/crossings';
import { fastest, fastestByCountry, levelOf, type Line } from '@/domain/queues';
import { currentTrip, nextTrip } from '@/domain/travel';
import { duration } from '@/lib/uk';
import { useActive, useNow, useToday } from '@/state/hooks';
import { LIVE_AVAILABLE, useLive, useLiveUpdates } from '@/state/live';
import { useStore } from '@/state/store';
import { radius, useLayout, useTheme } from '@/theme';
import { AnswerCard } from './answer-card';
import { CrossingDetail } from './detail';
import { BorderRoad } from './line';
import { ModeSwitch, WaySwitch } from './switches';
import { sourceLine, useLines } from './use-lines';

const COUNTRIES: Neighbour[] = ['PL', 'SK', 'HU', 'RO', 'MD'];
type Leader = NonNullable<ReturnType<typeof fastest>>;

/** Патерн: список і деталі. Де краще перетнути кордон просто зараз; на широкому екрані пункт відкривається поруч. */
export function BorderScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = useTabInset();
  const { wide, gutter } = useLayout();
  const now = useNow(30_000);
  const { mode, direction, sample } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const trips = useStore((s) => s.trips);
  const me = useActive();
  const today = useToday();
  // Країна поїздки відома, то й починаємо з неї.
  const [filter, setFilter] = useState<Neighbour | null>(() => {
    const trip = currentTrip(trips, me, today) ?? nextTrip(trips, me, today);
    return COUNTRIES.find((code) => code === trip?.country) ?? null;
  });
  const [opened, setOpened] = useState<string | null>(null);
  useLiveUpdates(mode, direction);

  const lines = useLines(mode, direction, filter);
  // Молдова не в ЄС: на питання «де швидше до Європи» вона не відповідь.
  const best = fastest(filter === null && direction === 'out' ? lines.filter((l) => l.crossing.country !== 'MD') : lines) ?? fastest(lines);
  const others = filter === null ? fastestByCountry(lines).filter((l) => l.crossing.country !== best?.crossing.country) : [];
  // Права панель показує лише те, що є у списку: інакше транспорт ліворуч і пункт праворуч розійдуться.
  const place = lines.find((l) => l.crossing.id === opened)?.crossing ?? best?.crossing ?? lines[0]?.crossing ?? CROSSINGS[0];
  const open = (c: Crossing) => {
    if (!wide) return router.push(`/crossing/${c.id}`);
    if (filter !== null && c.country !== filter) setFilter(c.country);
    setOpened(c.id);
  };

  const list = (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <T v="title">Кордон</T>
          <WaySwitch value={direction} onChange={(d) => set({ direction: d })} />
        </View>
        <ChipRow label="Країна" lead={<ModeSwitch value={mode} onChange={(m) => set({ mode: m })} />}>
          <Chip label="Усі" selected={filter === null} onPress={() => setFilter(null)} />
          {COUNTRIES.map((code) => (
            <Chip key={code} label={country(code).name} selected={filter === code} onPress={() => setFilter(code)} />
          ))}
        </ChipRow>
      </View>
      {(best || sample) && (
        <View style={{ gap: 12 }}>
          {best && <Best best={best} lines={lines} filter={filter} now={now} onOpen={open} />}
          {sample && <SampleNote />}
        </View>
      )}
      {!best && !sample && <NoData />}
      {others.length > 0 && <Others leaders={others} selected={wide ? place.id : undefined} onOpen={open} />}
      {lines.length > 0 ? (
        <BorderRoad lines={lines} now={now} best={best?.crossing.id} selected={wide ? place.id : undefined} onSelect={open} />
      ) : (
        <Card style={{ gap: 12 }}>
          <T v="h2">{`Пішки ${filter ? country(filter).to : ''} не пускають`}</T>
          <T color={theme.sub}>Спробуй іншу країну або інший транспорт.</T>
          <Button kind="secondary" label="Показати всі країни" onPress={() => setFilter(null)} />
        </Card>
      )}
      <Advice />
    </View>
  );

  if (wide)
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.paper, paddingTop: insets.top }}>
        <Weave />
        <ScrollView style={[{ flex: 1, maxWidth: 460, minWidth: 360 }, keepClear(bottom)]} contentContainerStyle={{ padding: gutter, paddingTop: 32, paddingBottom: bottom }}>
          {list}
        </ScrollView>
        <View style={{ width: 1, backgroundColor: theme.line }} />
        <ScrollView key={place.id} style={[{ flex: 1.2 }, keepClear(bottom)]} contentContainerStyle={{ padding: gutter, paddingTop: 32, paddingBottom: bottom, maxWidth: 720 }}>
          <CrossingDetail panel place={place} onOpen={open} />
        </ScrollView>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <ScrollView
        style={keepClear(bottom)}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: bottom, paddingHorizontal: gutter }}
      >
        <View style={{ width: '100%', maxWidth: 640, marginHorizontal: 'auto' }}>{list}</View>
      </ScrollView>
    </View>
  );
}

function Best({ best, lines, filter, now, onOpen }: { best: Leader; lines: Line[]; filter: Neighbour | null; now: number; onOpen: (c: Crossing) => void }) {
  const { direction, mode } = useStore((s) => s.settings);
  const known = lines.filter((l) => l.reading !== null);
  const worst = known.reduce((a, b) => (b.reading!.minutes > a.reading!.minutes ? b : a));
  const gap = worst.reading!.minutes - best.reading.minutes;
  const where = filter ? ` ${country(filter).to}` : direction === 'out' && best.crossing.country !== 'MD' ? ' до ЄС' : '';
  return (
    <AnswerCard
      place={best.crossing}
      direction={direction}
      mode={mode}
      state={levelOf(best.reading.minutes)}
      minutes={best.reading.minutes}
      label={known.length > 1 ? `Найшвидше${direction === 'out' ? where : ''} зараз` : 'Єдине свіже показання'}
      value={duration(best.reading.minutes)}
      line={best.reading.source !== 'sample' ? sourceLine(best.reading, now) : gap >= 30 ? `${worst.crossing.ua}: на ${duration(gap)} довше` : undefined}
      onPress={() => onOpen(best.crossing)}
    />
  );
}

/** Решта країн поруч: де там найшвидше і наскільки це довше. */
function Others({ leaders, selected, onOpen }: { leaders: Leader[]; selected?: string; onOpen: (c: Crossing) => void }) {
  const theme = useTheme();
  return (
    <Section title="Через інші країни">
      <List>
        {leaders.map(({ crossing: c, reading }) => {
          const name = country(c.country).name;
          const route = `${c.ua} – ${c.foreign}${c.country === 'MD' ? ', поза ЄС' : ''}`;
          return (
            <Row
              key={c.id}
              title={name}
              subtitle={route}
              selected={selected === undefined ? undefined : selected === c.id}
              accessibilityLabel={`${name}: ${route}, ${duration(reading.minutes)}`}
              onPress={() => onOpen(c)}
              lead={<CountryPatch code={c.country} size={44} />}
              trail={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Amount v="row" steady>
                    {duration(reading.minutes)}
                  </Amount>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: theme.dot[levelOf(reading.minutes)] }} />
                </View>
              }
            />
          );
        })}
      </List>
    </Section>
  );
}

/** Людина не повинна сплутати приклад зі справжньою чергою. */
function SampleNote() {
  const theme = useTheme();
  return (
    <Press
      onPress={() => router.push('/settings')}
      accessibilityLabel="Це приклад, черги тут вигадані. Відкрити налаштування"
      scale={0.99}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 16, borderRadius: radius.l, borderCurve: 'continuous', borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.faint }}
    >
      <Icon name="info" size={20} />
      <T v="small" style={{ flex: 1 }}>
        <T v="smallStrong">Це приклад. </T>
        Черги вигадані, щоб показати, як працює екран.
      </T>
      <Icon name="caret-right" size={14} color={theme.faint} />
    </Press>
  );
}

function NoData() {
  const theme = useTheme();
  const { direction, mode } = useStore((s) => s.settings);
  const { key, problem, polishDown, loading } = useLive();
  const official = direction === 'in' && mode !== 'foot';
  const text = loading
    ? 'Питаємо джерела, це кілька секунд.'
    : problem === 'key'
      ? 'Ключ Nakordoni не підійшов. Перевір його в налаштуваннях.'
      : problem === 'limit'
        ? 'Ключ Nakordoni вичерпав запити на сьогодні. Дані повернуться завтра.'
        : problem === 'country'
          ? 'Тариф Nakordoni не містить цих країн. Додай їх в особистому кабінеті.'
          : problem === 'down' || (official && polishDown)
            ? `${problem ? 'Nakordoni' : 'granica.gov.pl'} не відповідає. Спробуємо ще раз за кілька хвилин.`
            : !LIVE_AVAILABLE
              ? 'У браузері їх не буде: сайти з чергами пускають лише застосунок. Години роботи й обмеження нижче справжні.'
              : key || official
                ? 'Свіжих вимірів поки немає. Години роботи й обмеження нижче справжні.'
                : 'Щоб бачити черги з України, підключи безкоштовний ключ Nakordoni. Години роботи й обмеження нижче справжні.';
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <T v="h2">{loading ? 'Оновлюємо черги' : 'Живих даних поки немає'}</T>
        <T color={theme.sub}>{text}</T>
      </View>
      {LIVE_AVAILABLE && !loading && <Button kind="secondary" label="Налаштувати джерело" onPress={() => router.push('/settings')} />}
    </Card>
  );
}

function Advice() {
  const theme = useTheme();
  const readings = useLive((s) => s.readings);
  const used = new Set(readings.map((r) => r.source));
  return (
    <>
      <Section title="Коли черг менше">
        <List>
          <Row icon="clock" title="Вранці в будні" subtitle="Більшість пунктів без черги. До обіду й увечері людей більше" />
          <Row icon="calendar-blank" title="Не на вихідних" subtitle="Найдовше чекають у суботу та неділю" />
          <Row icon="ticket" title="У саме свято" subtitle="Перед святами черги вдвічі довші, а 25 грудня і 1 січня найвільніше" />
          <Row icon="bell-ringing" title="Не під час тривоги" subtitle="У загрозливих областях пропуск зупиняють" />
        </List>
        <T v="small" color={theme.sub}>
          За словами ДПСУ, 2025–2026
        </T>
      </Section>
      <Section title="Офіційні джерела">
        <List>
          <LinkRow icon="map-trifold" title="Карта ДПСУ" subtitle="Авто й вантажівки на виїзд" url="https://dpsu.gov.ua/uk/map" />
          <LinkRow icon="broadcast" title="Telegram ДПСУ" subtitle="Стан черг зранку і ввечері" url="https://t.me/DPSUkr" />
          <LinkRow icon="bus" title="єЧерга" subtitle="Скільки автобусів записано" url="https://echerha.gov.ua/workload/2/1" />
          <LinkRow icon="globe-hemisphere-west" title="granica.gov.pl" subtitle="З Польщі в Україну" url="https://granica.gov.pl/index.php/en/waiting-time/ukraine" />
        </List>
        {used.has('nakordoni') && <TextLink title="Data by nakordoni.eu" url="https://nakordoni.eu" />}
        {used.has('granica') && (
          <TextLink title="granica.gov.pl, Ministerstwo Finansów, CC BY 4.0, години переведено у хвилини" url="https://granica.gov.pl" />
        )}
      </Section>
    </>
  );
}
