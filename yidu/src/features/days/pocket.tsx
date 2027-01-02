import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Chips } from '@/components/button';
import { Card, Row } from '@/components/card';
import { Land } from '@/components/land';
import { T } from '@/components/text';
import { crossing } from '@/data/crossings';
import { type Ask, isOpen } from '@/domain/fences';
import { ownerOf, type Pass, passName, pocketOf, tripOf } from '@/domain/pocket';
import type { Day } from '@/lib/dates';
import { dismiss } from '@/lib/fences';
import { haptic } from '@/lib/haptics';
import { withdraw } from '@/lib/notify';
import { dayMonth } from '@/lib/uk';
import { useAsk } from '@/state/ask';
import { useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { pickData, useStore } from '@/state/store';
import { useTheme } from '@/theme';

/** Скільки останніх перетинів видно одразу: решту показує кнопка. */
const SHORT = 3;

/**
 * Записане без дотику, доки людина не скаже «так». Стоїть на «Днях» і в самій поїздці, куди веде сповіщення.
 * `sheet`: картка в шторці поїздки. Звідти правка відкривається на місці, а скасування спершу закриває шторку.
 */
export function PocketCard({ sheet }: { sheet?: { edit: () => void; leave: () => void } }) {
  const theme = useTheme();
  const pocket = useStore(pocketOf);
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const [all, setAll] = useState(false);
  if (!pocket) return null;

  const { passes } = pocket;
  const last = passes[passes.length - 1];
  const owner = last.who[0];
  const others = travelers.filter((t) => t.id !== owner);
  const trip = tripOf(trips, last, owner);
  const unsure = passes.filter((p) => p.doubt !== undefined);
  const days = [...new Set(unsure.flatMap((p) => [p.doubt!, p.on]))].sort((a, b) => a - b);

  const settle = (act: 'keepPocket' | 'undoPocket') => {
    const store = useStore.getState();
    const before = pickData(store);
    if (act === 'undoPocket') sheet?.leave();
    store[act]();
    void withdraw('fence-wrote').catch(() => {});
    const back = () => useStore.getState().restore(before);
    if (act === 'undoPocket') return showToast('Запис скасовано', { label: 'Повернути', spoken: 'Повернути запис', run: back });
    haptic.success();
    showToast('Записано остаточно', back);
  };
  const pickDay = (day: Day) =>
    useStore.getState().amendPocket((p) => (p.doubt === day && p.on !== day ? { ...p, on: day, doubt: p.on } : p));
  const join = (id: string) =>
    useStore.getState().amendPocket((p) => ({ ...p, who: p.who.includes(id) ? p.who.filter((x) => x !== id) : [...p.who, id] }));
  const fix = () => (sheet ? sheet.edit() : router.push(trip ? `/trip?id=${trip.id}&edit=1` : '/passport'));

  return (
    <Card pad={0} style={{ paddingTop: 20, paddingBottom: 8 }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 8, gap: 4 }}>
        <T v="h2">Поки телефон був у кишені…</T>
        <T color={theme.sub}>Записано без твого дотику. Звір, чи все так.</T>
      </View>
      {(all ? passes : passes.slice(-SHORT)).map((p) => {
        const names = others.length ? travelers.filter((t) => p.who.includes(t.id)).map((t) => t.name) : [];
        const at = tripOf(trips, p, owner);
        return (
          <Row
            key={`${p.at}${p.kind}`}
            lead={<Land code={p.country} size={40} />}
            title={passName(p)}
            subtitle={[...names, dayMonth(p.on), place(p)].filter(Boolean).join(', ')}
            onPress={sheet || !at ? undefined : () => router.push(`/trip?id=${at.id}`)}
          />
        );
      })}
      {passes.length > SHORT && !all && (
        <Button
          kind="plain"
          size="s"
          label={`Показати всі ${passes.length}`}
          onPress={() => setAll(true)}
          style={{ alignSelf: 'center' }}
        />
      )}
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 16 }}>
        {days.length > 0 && (
          <View style={{ gap: 8 }}>
            <T v="smallStrong">Кордон випав на північ. Який день у штампі?</T>
            <Chips label="День у штампі">
              {days.map((day) => (
                <Chip key={day} lined label={dayMonth(day)} selected={unsure.some((p) => p.on === day)} onPress={() => pickDay(day)} />
              ))}
            </Chips>
          </View>
        )}
        {others.length > 0 && (
          <View style={{ gap: 8 }}>
            <T v="smallStrong">Хто ще їхав?</T>
            <Chips multi label="Хто ще їхав?">
              {others.map((t) => (
                <Chip key={t.id} multi lined label={t.name} selected={last.who.includes(t.id)} onPress={() => join(t.id)} />
              ))}
            </Chips>
          </View>
        )}
        <View style={{ gap: 4 }}>
          <Button kind="secondary" icon="check" label="Усе так" feel={false} onPress={() => settle('keepPocket')} />
          <View style={{ flexDirection: 'row' }}>
            <Button kind="plain" label="Виправити" onPress={fix} style={{ flex: 1, paddingHorizontal: 8 }} />
            <Button kind="plain" label="Скасувати" onPress={() => settle('undoPocket')} style={{ flex: 1, paddingHorizontal: 8 }} />
          </View>
        </View>
      </View>
    </Card>
  );
}

const place = ({ crossingId, kind }: Pass): string | undefined => crossing(crossingId)?.[kind === 'in' ? 'foreign' : 'ua'];

/** Питання телефона про кордон, на яке ще немає відповіді ні тут, ні в поїздках. */
export function useOpenAsk(): Ask | null {
  const ask = useAsk((s) => s.ask);
  const trips = useStore((s) => s.trips);
  const me = useStore(ownerOf);
  const today = useToday();
  return ask && me && isOpen(ask, { trips, me, today, queue: null }) ? ask : null;
}

/** Телефон помітив іншу країну, але сам не записав: людина ще не відповіла на сповіщення або не бачила його. */
export function AskCard({ ask }: { ask: Ask }) {
  const theme = useTheme();
  const { title, body, href } = ask.word;
  return (
    <Card style={{ gap: 16, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="h2">{title}</T>
          <T color={theme.sub}>{body}</T>
        </View>
        <Land code={ask.to} size={64} />
      </View>
      <View style={{ gap: 4 }}>
        <Button
          kind={ask.trip ? 'secondary' : 'primary'}
          icon={ask.trip ? 'pencil-simple' : 'stamp'}
          label={ask.trip ? 'Звірити день' : 'Поставити штамп'}
          onPress={() => router.push(href as `/trip?id=${string}`)}
        />
        <Button kind="plain" label={ask.trip ? 'Лишити як є' : 'Пропустити'} onPress={() => void dismiss()} />
      </View>
    </Card>
  );
}
