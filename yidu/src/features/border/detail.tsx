import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, IconButton } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Icon } from '@/components/icon';
import { CountryPatch } from '@/components/land';
import { LinkRow } from '@/components/link';
import { T } from '@/components/text';
import { type Crossing, CROSSINGS_CHECKED, crossing } from '@/data/crossings';
import type { Direction, Mode } from '@/domain/changes';
import { hoursNote, isOpen, levelOf, myWaits, neighbours, opensAgainAt, takes } from '@/domain/queues';
import { today as dayOf, toDay } from '@/lib/dates';
import { clockTime, dayMonth, dayMonthYear, duration } from '@/lib/uk';
import { useNow } from '@/state/hooks';
import { useLiveUpdates } from '@/state/live';
import { askConfirm } from '@/state/overlay';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { AnswerCard } from './answer-card';
import { Forecast } from './forecast';
import { MODES, ModeSwitch, WAYS, WaySwitch } from './switches';
import { sourceLine, useReading } from './use-lines';

const BY: Record<Mode, string> = { bus: 'автобусом', car: 'на авто', foot: 'пішки' };
const WAY: Record<Direction, string> = { out: 'з України', in: 'в Україну' };
/** Скільки своїх черг показувати: далі вони вже ні про що не кажуть. */
const HISTORY = 4;

type Props = {
  place: Crossing;
  onOpen: (crossing: Crossing) => void;
  /** Панель поруч зі списком: транспорт і напрямок уже вибрані там. */
  panel?: boolean;
  onBack?: () => void;
};

/** Один пункт пропуску: екран на телефоні, права панель на великому екрані. */
export function CrossingDetail({ place, onOpen, panel, onBack }: Props) {
  const theme = useTheme();
  const now = useNow(30_000);
  const read = useReading();
  const settings = useStore((s) => s.settings);
  const queue = useStore((s) => s.queue);
  const reports = useStore((s) => s.reports);
  const available = MODES.filter((m) => takes(place, m.value, 'out') || takes(place, m.value, 'in'));
  const [own, setPicked] = useState<{ mode: Mode; direction: Direction }>({ mode: settings.mode, direction: settings.direction });
  const picked = panel ? settings : own;
  const mode = available.some((m) => m.value === picked.mode) ? picked.mode : available[0].value;
  const ways = WAYS.filter((w) => takes(place, mode, w.value));
  const direction = ways.some((w) => w.value === picked.direction) ? picked.direction : ways[0].value;

  // Пункт відкривають і напряму: з віджета, з таймера, з посилання.
  useLiveUpdates(mode, direction);

  const reading = read(place, mode, direction);
  const open = isOpen(place, now);
  const reopen = opensAgainAt(place, now);
  const near = neighbours(place, mode, direction, 3);
  const mine = myWaits(reports, place.id).slice(0, HISTORY);
  const here = queue?.crossingId === place.id;

  const begin = () => {
    useStore
      .getState()
      .startQueue({ crossingId: place.id, mode, direction, startedAt: Date.now(), ...(reading && { expected: reading.minutes }) });
    router.push('/queue');
  };
  const start = () => {
    if (here) router.push('/queue');
    else if (queue)
      askConfirm({
        title: 'Почати новий таймер?',
        message: `Зараз іде таймер: ${crossing(queue.crossingId)?.ua ?? 'інший пункт'}. Його час не збережеться.`,
        action: `Почати тут, ${place.ua}`,
        onConfirm: begin,
      });
    else begin();
  };

  const source = !reading
    ? reopen !== null
      ? `Відчиниться о ${clockTime(reopen)}`
      : "Засічи свій час, і він з'явиться тут"
    : reading.source === 'sample'
      ? 'Приклад, а не справжня черга'
      : sourceLine(reading, now);
  const hours = hoursNote(place, now);

  return (
    <View style={{ gap: 32 }}>
      <View style={{ gap: 16 }}>
        {!panel && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {onBack && <IconButton icon="arrow-left" label="Назад" size={48} onPress={onBack} style={{ marginRight: 'auto' }} />}
            {available.length > 1 && (
              <ModeSwitch quiet value={mode} options={available} onChange={(m) => setPicked({ mode: m, direction })} />
            )}
            {ways.length > 1 && <WaySwitch value={direction} onChange={(d) => setPicked({ mode, direction: d })} />}
          </View>
        )}
        <AnswerCard
          titled
          place={place}
          direction={direction}
          mode={mode}
          minutes={reading?.minutes}
          state={reading ? levelOf(reading.minutes) : 'neutral'}
          label={`Черга ${BY[mode]} ${WAY[direction]}`}
          value={reading ? duration(reading.minutes) : open ? 'Немає даних' : 'Зачинено'}
          line={open && hours ? `${source}. Працює ${hours}` : source}
        >
          <Button kind="go" icon="timer" label={here ? 'Відкрити таймер' : 'Засікти час у черзі'} onPress={start} />
        </AnswerCard>
      </View>

      {settings.sample && (
        <Section title="Коли їхати" hint="Приклад: числа вигадані">
          <Card>
            <Forecast key={`${place.id}${mode}${direction}`} crossing={place} mode={mode} direction={direction} now={now} />
          </Card>
        </Section>
      )}

      {mine.length > 0 && (
        <Section title="Твої черги тут" hint={settings.sample ? 'Приклад' : undefined}>
          <List>
            {mine.map((r) => (
              <Row
                key={r.at}
                icon={MODES.find((m) => m.value === r.mode)?.icon}
                title={duration(r.minutes)}
                subtitle={`${BY[r.mode]} ${WAY[r.direction]}`}
                value={`${dayMonth(dayOf(new Date(r.at)))}, ${clockTime(r.at)}`}
              />
            ))}
          </List>
        </Section>
      )}

      <Section title="Про пункт">
        <List>
          <Row
            icon="clock"
            title={place.hours ? `${hour(place.hours[0])}–${hour(place.hours[1])} за Києвом` : 'Цілодобово'}
            subtitle={place.hours ? `${hour(place.hours[0] - 1)}–${hour(place.hours[1] - 1)} за місцевим часом сусіда` : undefined}
          />
          {MODES.map((m) => {
            const both = takes(place, m.value, 'out') && takes(place, m.value, 'in');
            const any = takes(place, m.value, 'out') || takes(place, m.value, 'in');
            return (
              <Row
                key={m.value}
                icon={m.icon}
                title={m.label}
                value={both ? 'можна' : any ? `лише ${takes(place, m.value, 'in') ? 'в Україну' : 'з України'}` : 'не можна'}
              />
            );
          })}
        </List>
        {(place.note || place.unsure) && (
          <Card style={{ gap: 14 }}>
            {place.note && <T>{place.note}</T>}
            {place.unsure && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Icon name="warning-circle" size={20} color={theme.text.warn} />
                <T v="small" color={theme.sub} style={{ flex: 1 }}>
                  {place.unsure}
                </T>
              </View>
            )}
          </Card>
        )}
        {mode === 'bus' && direction === 'out' && place.busQueue && (
          <T v="small" color={theme.sub}>
            {"Автобус записує в єЧергу перевізник. Тобі нічого робити не треба, але спитай у нього час в'їзду на пункт."}
          </T>
        )}
      </Section>

      {near.length > 0 && (
        <Section title="Поруч" hint="Відстань по прямій, дорогою буде довше">
          <List>
            {near.map(({ crossing: n, km }) => {
              const r = read(n, mode, direction);
              return (
                <Row
                  key={n.id}
                  title={n.ua}
                  subtitle={`${n.foreign}, ${Math.round(km)} км`}
                  onPress={() => onOpen(n)}
                  lead={<CountryPatch code={n.country} size={40} />}
                  value={r ? duration(r.minutes) : isOpen(n, now) ? undefined : 'зачинено'}
                />
              );
            })}
          </List>
        </Section>
      )}

      <Section title="Корисні посилання">
        <List>
          <LinkRow
            icon="navigation-arrow"
            title="Прокласти маршрут"
            subtitle="Карти Apple"
            url={`https://maps.apple.com/?daddr=${place.lat},${place.lon}`}
          />
          {mode === 'bus' && direction === 'out' && place.busQueue && (
            <LinkRow
              icon="bus"
              title="єЧерга для автобусів"
              subtitle="Скільки автобусів записано"
              url="https://echerha.gov.ua/workload/2/1"
            />
          )}
          {place.id === 'reni-giurgiulesti' && mode === 'car' && (
            <LinkRow icon="car" title="Забронювати час в єЧерзі" subtitle="Для легкових, за бажанням" url="https://echerha.gov.ua" />
          )}
          <LinkRow icon="map-trifold" title="Карта ДПСУ" subtitle="Авто перед пунктами на виїзд" url="https://dpsu.gov.ua/uk/map" />
          {place.country === 'PL' && direction === 'in' && (
            <LinkRow
              icon="globe-hemisphere-west"
              title="granica.gov.pl"
              subtitle="Черги з Польщі в Україну"
              url="https://granica.gov.pl/index.php/en/waiting-time/ukraine"
            />
          )}
        </List>
        <T
          v="small"
          color={theme.sub}
        >{`Перевірено ${dayMonthYear(toDay(CROSSINGS_CHECKED))}. Правила можуть змінитись за день: перед дорогою глянь на офіційну карту.`}</T>
      </Section>
    </View>
  );
}

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
