import { router } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Chips } from '@/components/button';
import { Segmented } from '@/components/controls';
import { SubPage } from '@/components/page';
import { T } from '@/components/text';
import { styleOf } from '@/data/embroidery';
import type { QueueSession } from '@/domain/changes';
import { queueActivity, whoseDays, widgetTimeline } from '@/domain/widget';
import { FAMILY } from '@/domain/widget-empty';
import { dayOfMonth, weekday } from '@/lib/dates';
import { clockTime, dayMonth, WEEKDAYS, WEEKDAYS_SHORT } from '@/lib/uk';
import { useNow, useToday } from '@/state/hooks';
import { usePlus } from '@/state/plus';
import { useStore } from '@/state/store';
import { SIDEBAR, useLayout } from '@/theme';
import { WIDGETS } from '@/widgets';
import type { DaysProps, Look } from '@/widgets/place';
import { clothOf } from '@/widgets/skins';
import { FIT, useFelt } from './live';
import { Looks } from './looks';
import { HomePhone, IslandPhone, LockPhone, QueuePhone } from './phone';
import { Pocket, SIDE, usePocket } from './pocket';
import { Steps } from './steps';

const NOTE =
  process.env.EXPO_OS === 'web'
    ? 'Віджети працюють на iPhone. Тут це малюнок, зшитий із тих самих клаптиків.'
    : WIDGETS
      ? 'Відповідь видно, навіть коли застосунок закрито. Опівночі число міняється саме.'
      : 'Expo Go віджетів не показує: вони будуть у власній збірці застосунку.';

type Place = 'home' | 'lock' | 'queue';
const PLACES: { value: Place; label: string; title: string }[] = [
  { value: 'home', label: 'Початковий', title: 'Початковий екран' },
  { value: 'lock', label: 'Заблокований', title: 'Заблокований екран' },
  { value: 'queue', label: 'У черзі', title: 'У черзі' },
];

const CHOOSE = 'Для іншої людини чи вигляду візьми віджет «Дні на твій вибір». Затисни його і натисни «Редагувати віджет». Є з iOS 17';
const STEPS: Record<Place, string[]> = {
  home: [
    'Затисни порожнє місце на екрані',
    'Натисни «Змінити», а потім «Додати віджет»',
    'Знайди Їду, вибери розмір і натисни «Готово»',
    CHOOSE,
  ],
  lock: ['Затисни заблокований екран', 'Натисни кнопку налаштування внизу', 'Торкнись місця під годинником і додай Їду'],
  queue: [
    'Відкрий свій пункт і натисни «Засікти час у черзі»',
    'Заблокуй телефон: таймер уже там, відмикати не треба',
    'В іншому застосунку він стоїть біля камери. Затисни його, і він розгорнеться',
  ],
};

/** Ширша за справжній телефон картинка вже не допомагає. */
const WIDEST = 420;
/** Кишеня трохи ширша за рядок тексту. */
const BLEED = 8;
const GAP = 32;
/** Три телефони поруч, коли кожному вистачає місця. */
const COLUMNS_FROM = 940;

/** Патерн: вітрина. Як виглядає Їду, коли застосунок закрито, і як це поставити. */
export function WidgetsScreen() {
  const { content, side } = useLayout();
  const [place, setPlace] = useState<Place>('home');
  const props = useProps();
  const ready = useFelt();
  if (!props) return null;

  // Цей екран відкривається поверх вкладок: бокової панелі тут немає, її ширина вільна.
  const room = Math.min(content + (side ? SIDEBAR : 0), 1120);
  const columns = room >= COLUMNS_FROM;
  const width = columns ? (room - GAP * 2) / 3 : Math.min(WIDEST, room + BLEED * 2);
  const column = (one: Place) => (
    <>
      {one === 'home' ? (
        <Home width={width} props={props} ready={ready} />
      ) : one === 'lock' ? (
        <Lock width={width} props={props} ready={ready} />
      ) : (
        <Queue width={width} ready={ready} />
      )}
      <View style={{ gap: 16, paddingTop: 16, paddingHorizontal: columns ? 0 : BLEED }}>
        <T v="h2">{one === 'queue' ? 'Зʼявляється сам' : 'Як поставити'}</T>
        <Steps>{STEPS[one]}</Steps>
      </View>
    </>
  );

  return (
    <SubPage title="Віджет і таймер" note={NOTE} max={columns ? 1120 : WIDEST}>
      {columns ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: GAP }}>
          {PLACES.map(({ value, title }) => (
            <View key={value} style={{ width, gap: 16 }}>
              <T v="h2">{title}</T>
              {column(value)}
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 24 }}>
          <Segmented label="Де показати" value={place} options={PLACES} onChange={setPlace} />
          <View key={place} style={{ width, alignSelf: 'center', gap: 16 }}>
            {column(place)}
          </View>
        </View>
      )}
    </SubPage>
  );
}

/** Те саме, що отримає справжній віджет, лише розміри намальованого телефона. */
function useProps(): (DaysProps & { sample: boolean }) | null {
  const today = useToday();
  const { trips, travelers, activeId, settings } = useStore();
  const { embroidery, sample } = settings;
  return useMemo(() => {
    const [entry] = widgetTimeline({ trips, travelers, activeId }, today, 1);
    return entry ? { ...entry.props, plus: true, cloth: clothOf(styleOf(embroidery)), ...FIT, sample } : null;
  }, [trips, travelers, activeId, today, embroidery, sample]);
}

type StandProps = { width: number; ready: boolean };
type DaysStand = StandProps & { props: DaysProps & { sample: boolean } };
const inside = (width: number) => width - SIDE * 2;

/** Підписаний рядок у кишені. */
function Setting({ title, children }: { title: string; children: ReactNode }) {
  const c = usePocket();
  return (
    <View style={{ gap: 8 }}>
      <T v="smallStrong" color={c.sub}>
        {title}
      </T>
      {children}
    </View>
  );
}

function Hint({ children }: { children: string }) {
  const c = usePocket();
  return (
    <T v="small" color={c.sub} accessibilityLiveRegion="polite">
      {children}
    </T>
  );
}

/** «Чиї дні»: ті самі слова, що й у налаштуванні самого віджета. */
function Whose({ props, who, onPick }: { props: DaysProps; who: string | undefined; onPick: (who: string) => void }) {
  const travelers = useStore((s) => s.travelers);
  const [, all, ...names] = whoseDays(travelers);
  if (!all) return null;
  const chosen = who ?? props.people[props.active].name;
  return (
    <Setting title="Чиї дні">
      <Chips label="Чиї дні">
        {[...names, all].map(({ value }) => (
          <Chip key={value} label={value} selected={value === chosen} onPress={() => onPick(value)} />
        ))}
      </Chips>
    </Setting>
  );
}

function Home({ width, props, ready }: DaysStand) {
  const time = clockTime(useNow(60_000));
  const plus = usePlus();
  const embroidery = useStore((s) => s.settings.embroidery);
  const [who, setWho] = useState<string>();
  const [look, setLook] = useState<Look>('road');
  const about = {
    road: 'Клаптикова дорога безкоштовна назавжди, і для всієї родини.',
    cloth: `${styleOf(embroidery).title} вишивка, та сама, що на твоєму рушнику.`,
    night: 'Місяць-ґудзик і зорі, навіть удень.',
  };
  return (
    <Pocket width={width} ready={ready} phone={<HomePhone width={inside(width)} props={props} who={who} look={look} time={time} />}>
      <Whose props={props} who={who} onPick={setWho} />
      <Setting title="Вигляд">
        <Looks width={width - 32} props={props} who={who} look={look} plus={plus} onPick={setLook} />
      </Setting>
      <Hint>{`${about[look]}${props.sample ? ' Дні на малюнку для прикладу.' : ''}`}</Hint>
      {look !== 'road' && !plus && (
        <Button kind="go" icon="lock-simple-fill" label="Відкрити з «Їду Плюс»" onPress={() => router.push('/plus?from=widgets')} />
      )}
    </Pocket>
  );
}

function Lock({ width, props, ready }: DaysStand) {
  const today = useToday();
  const time = clockTime(useNow(60_000));
  const [who, setWho] = useState<string>();
  // Коли показано всю родину, на місці смужки стоїть список.
  const strip = who === FAMILY ? '' : ' На смужці зашито ті, що вже минули.';
  return (
    <Pocket
      width={width}
      ready={ready}
      phone={
        <LockPhone
          width={inside(width)}
          props={props}
          who={who}
          date={`${WEEKDAYS_SHORT[weekday(today)]}, ${dayOfMonth(today)}`}
          time={time}
        />
      }
    >
      <Whose props={props} who={who} onPick={setWho} />
      <Hint>{`Стібки навколо кружечка це дні, які ще є.${strip} Колір усьому дає сама iOS.${props.sample ? ' Дні на малюнку для прикладу.' : ''}`}</Hint>
    </Pocket>
  );
}

/** Таймер тікає щосекунди, тому живе окремо від решти екрана. */
function Queue({ width, ready }: StandProps) {
  const today = useToday();
  const now = useNow(1000);
  const [where, setWhere] = useState<'lock' | 'camera'>('lock');
  const running = useStore((s) => s.queue);
  const [sample] = useState<QueueSession>(() => ({
    crossingId: 'krakivets-korczowa',
    mode: 'bus',
    direction: 'out',
    startedAt: Date.now() - 42 * 60_000,
    expected: 95,
  }));
  const session = running ?? sample;
  const minute = Math.floor(now / 60_000);
  // Поки хвилина та сама, міняються лише цифри: решту малюнка не перераховуємо.
  const queue = useMemo(() => queueActivity(session, Math.max(session.startedAt, minute * 60_000)).props, [session, minute]);
  const frame = { width: inside(width), queue, now, time: clockTime(now) };
  return (
    <Pocket
      width={width}
      ready={ready}
      phone={
        where === 'lock' ? <QueuePhone {...frame} date={`${WEEKDAYS[weekday(today)]}, ${dayMonth(today)}`} /> : <IslandPhone {...frame} />
      }
    >
      <Setting title="Де видно таймер">
        <Chips label="Де видно таймер">
          <Chip label="Заблокований екран" selected={where === 'lock'} onPress={() => setWhere('lock')} />
          <Chip label="Біля камери" selected={where === 'camera'} onPress={() => setWhere('camera')} />
        </Chips>
      </Setting>
      <Hint>{`Яка черга, таке й небо: до години синє, до трьох бурштинове, далі червоне.${running ? '' : ' Час на малюнку для прикладу.'}`}</Hint>
      <Button
        kind="go"
        label={running ? 'Відкрити таймер' : 'Вибрати пункт'}
        onPress={() => (running ? router.push('/queue') : router.navigate('/border'))}
      />
    </Pocket>
  );
}
