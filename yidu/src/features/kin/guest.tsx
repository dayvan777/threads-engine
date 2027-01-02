import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { LAND } from '@/art/scene';
import { at } from '@/art/shape';
import { envelope } from '@/art/stickers';
import { Button, Chip, Chips } from '@/components/button';
import { List, Row, Section } from '@/components/card';
import { DaysAnswer } from '@/components/days-answer';
import { CountryPatch } from '@/components/land';
import { SubPage } from '@/components/page';
import { Says } from '@/components/says';
import { Scene } from '@/components/scene';
import { leave } from '@/components/sheet';
import { Skeleton } from '@/components/skeleton';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { type Guest, guests, type Shared } from '@/domain/kin';
import { sayAnswer } from '@/domain/say';
import { currentTrip, tripEnd, tripsOf, tripStart } from '@/domain/travel';
import { haptic } from '@/lib/haptics';
import { today as dayOn } from '@/lib/dates';
import { dateRangeSmart, dayMonth, days } from '@/lib/uk';
import { useWidth } from '@/lib/width';
import { useToday } from '@/state/hooks';
import { acceptKin, DEMO, dropKin, meetKin, type Meeting, useKinList } from '@/state/kin';
import { askConfirm, showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';
import { countOf, whereIs } from './where';

const TROUBLE: Record<Exclude<Meeting['kind'], 'found'>, { title: string; line: string }> = {
  unknown: { title: 'Це не код від рідних', line: 'Попроси надіслати його ще раз і скопіюй повідомлення повністю.' },
  gone: { title: 'Доступу вже немає', line: 'Ці дні більше не показують. Якщо це помилка, попроси новий код.' },
  down: { title: "Немає зв'язку", line: 'Сервер не відповідає. Код справний, спробуй ще раз за хвилину.' },
  broken: {
    title: 'Код не читається',
    line: 'Його пошкоджено дорогою або створено в новішій версії «Їду». Онови застосунок і попроси код ще раз.',
  },
};

/** Дні рідних: за новим кодом або вже доданих. Працює й тоді, коли застосунок відкрили вперше. */
export function GuestScreen() {
  const params = useLocalSearchParams<{ f?: string; id?: string; who?: string; '#'?: string }>();
  const code = params.f ?? params['#'];
  const saved = useKinList().find((k) => k.id === params.id);
  const [found, setFound] = useState<Meeting | null>(null);
  const read = useCallback(() => {
    setFound(null);
    void meetKin(code ?? '').then(setFound);
  }, [code]);
  useEffect(() => {
    if (!params.id) read();
  }, [params.id, read]);

  if (params.id) {
    if (saved?.shared)
      return (
        <Days
          shared={saved.shared}
          from={saved.id}
          first={Number(params.who) || 0}
          still={saved.kind === 'still'}
          onDrop={saved.id === DEMO ? undefined : () => remove(saved.id, saved.name)}
        />
      );
    return (
      <Trouble
        {...TROUBLE.gone}
        title={saved ? saved.name : TROUBLE.gone.title}
        action={saved && { label: 'Прибрати з рідних', onPress: () => remove(saved.id, saved.name) }}
      />
    );
  }
  if (!found)
    return (
      <SubPage title="Дні рідних">
        <Skeleton height={320} />
      </SubPage>
    );
  if (found.kind !== 'found')
    return (
      <Trouble
        {...TROUBLE[found.kind]}
        action={
          found.kind === 'down'
            ? { label: 'Спробувати ще раз', onPress: read }
            : { label: useStore.getState().onboarded ? 'Вставити інший код' : 'Рахувати свої дні', onPress: () => router.replace('/kin') }
        }
      />
    );
  return <Days shared={found.shared} from="new" first={0} still={!found.link} onAdd={() => add(found)} />;
}

async function add(found: Extract<Meeting, { kind: 'found' }>) {
  await acceptKin(found);
  haptic.success();
  if (!useStore.getState().onboarded) return router.replace('/welcome');
  router.dismissTo('/');
  showToast('Тепер ці дні на головному екрані', { label: 'Показати й мої', run: () => router.push('/kin') });
}

const remove = (id: string, name: string) =>
  askConfirm({
    title: `Прибрати «${name}» з рідних?`,
    message: 'Їхні дні зникнуть із цього телефона. Щоб повернути, знадобиться код.',
    action: 'Прибрати',
    onConfirm: () => {
      leave();
      void dropKin(id);
    },
  });

function Trouble({ title, line, action }: { title: string; line: string; action?: { label: string; onPress: () => void } }) {
  return (
    <SubPage title={title}>
      <Says mood="worry">{line}</Says>
      {action && <Button kind="secondary" label={action.label} onPress={action.onPress} />}
    </SubPage>
  );
}

type DaysProps = {
  shared: Shared;
  from: string;
  first: number;
  /** Знімок: сам не оновиться. */ still: boolean;
  onAdd?: () => Promise<void>;
  onDrop?: () => void;
};

function Days({ shared, from, first, still, onAdd, onDrop }: DaysProps) {
  const theme = useTheme();
  const today = useToday();
  const onboarded = useStore((s) => s.onboarded);
  const list = guests(from, shared);
  const [chosen, choose] = useState(Math.min(first, list.length - 1));
  const guest = list[chosen];
  const place = whereIs(guest, today);
  const own = tripsOf(guest.trips, guest.traveler)
    .filter((t) => t !== currentTrip(guest.trips, guest.traveler, today))
    .sort((a, b) => tripStart(b) - tripStart(a));
  const sentOn = dayOn(new Date(shared.at));
  const sent = sentOn === today ? 'сьогодні' : dayMonth(sentOn);
  return (
    <SubPage title={guest.traveler.name} cover={<Window guest={guest} />}>
      {list.length > 1 && (
        <Chips label="Чиї дні">
          {list.map((g, i) => (
            <Chip key={g.traveler.id} label={g.traveler.name} selected={i === chosen} onPress={() => choose(i)} />
          ))}
        </Chips>
      )}
      <View style={{ gap: 12 }}>
        {place && (
          <List>
            <Row icon="map-pin-fill" tone="blue" title={place.title} subtitle={place.line} />
          </List>
        )}
        <T v="small" color={theme.sub}>
          {from === DEMO
            ? "Це приклад. Справжні дні з'являться, коли відкриєш код від рідних."
            : still
              ? `Код створено ${sent}. Після нової поїздки попроси новий.`
              : `Оновлено ${sent}. Нові поїздки з'являться самі.`}
        </T>
      </View>
      {onAdd && (
        <Button
          kind="go"
          icon="heart-fill"
          label={onboarded ? 'Додати до рідних' : 'Додати й рахувати свої дні'}
          onPress={() => void onAdd()}
        />
      )}
      {own.length > 0 && (
        <Section title="Поїздки">
          <List>
            {own.map((t) => (
              <Row
                key={t.id}
                lead={<CountryPatch code={t.country} size={44} empty={tripStart(t) > today} />}
                title={country(t.country).name}
                subtitle={dateRangeSmart(tripStart(t), tripEnd(t, today), today)}
                value={days(tripEnd(t, today) - tripStart(t) + 1)}
              />
            ))}
          </List>
        </Section>
      )}
      {onDrop && (
        <List>
          <Row icon="trash" title="Прибрати з рідних" danger onPress={onDrop} />
        </List>
      )}
    </SubPage>
  );
}

const KLEK = 96;
const letter = [at(238, 92, envelope, { rotate: -5 })];

/** Вікно до рідних: небо кольору їхньої відповіді, число і Клек із листом. */
function Window({ guest }: { guest: Guest }) {
  const theme = useTheme();
  const today = useToday();
  const [width, onLayout] = useWidth();
  const o = countOf(guest, today);
  const { bg, ink } = theme.field[o.state];
  return (
    <View
      onLayout={onLayout}
      style={{
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: bg,
        paddingHorizontal: 22,
        paddingTop: 20,
        paddingBottom: LAND - 40,
        gap: 8,
      }}
    >
      {width > 0 && <Scene colors={theme.scene[o.state]} width={width} />}
      <T v="title" color={ink}>
        {guest.traveler.name}
      </T>
      <DaysAnswer state={o.state} {...sayAnswer(o, today, today)} />
      <View style={{ position: 'absolute', right: 14, bottom: storkSize(KLEK).ground - storkSize(KLEK).height + 8 }}>
        <Stork size={KLEK} mood="ok" held={letter} flip />
      </View>
    </View>
  );
}
