import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Segmented } from '@/components/controls';
import { Icon, type IconName } from '@/components/icon';
import { SubPage } from '@/components/page';
import { T } from '@/components/text';
import type { QueueSession } from '@/domain/changes';
import { queueActivity, type WidgetProps, widgetTimeline } from '@/domain/widget';
import { type Day, dayOfMonth, weekday } from '@/lib/dates';
import { clockTime, dayMonth, WEEKDAYS, WEEKDAYS_SHORT } from '@/lib/uk';
import { useNow, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { SIDEBAR, useLayout, useTheme } from '@/theme';
import { WIDGETS } from '@/widgets';
import { HomePhone, IslandPhone, LockPhone, QueuePhone } from './phone';

const WEB = process.env.EXPO_OS === 'web';

const NOTE = WEB
  ? 'Віджети працюють на iPhone. У браузері їх немає, тож тут вони намальовані.'
  : WIDGETS
    ? 'Відповідь видно, навіть коли застосунок закрито. Число оновлюється щоночі саме.'
    : 'Expo Go віджетів не показує: вони будуть у власній збірці застосунку.';

type Place = 'home' | 'lock' | 'queue';
const PLACES: { value: Place; label: string; title: string }[] = [
  { value: 'home', label: 'Початковий', title: 'Початковий екран' },
  { value: 'lock', label: 'Заблокований', title: 'Заблокований екран' },
  { value: 'queue', label: 'У черзі', title: 'У черзі' },
];

/** Ширша за справжній телефон картинка вже не допомагає. */
const WIDEST = 420;
/** Наскільки картка з кроками заходить на телефон. */
const LAP = 24;
const GAP = 32;
/** Три телефони поруч, коли кожному вистачає місця. */
const COLUMNS_FROM = 940;

/** Патерн: вітрина. Як виглядає Їду, коли застосунок закрито, і як це поставити. */
export function WidgetsScreen() {
  const today = useToday();
  const { content, side } = useLayout();
  const { trips, travelers, activeId, settings } = useStore();
  const [place, setPlace] = useState<Place>('home');
  const [entry] = widgetTimeline({ trips, travelers, activeId }, today, 1, settings.sample);
  if (!entry) return null;

  // Цей екран відкривається поверх вкладок: бокової панелі тут немає, її ширина вільна.
  const room = Math.min(content + (side ? SIDEBAR : 0), 1120);
  const columns = room >= COLUMNS_FROM;
  const width = Math.min(WIDEST, columns ? (room - GAP * 2) / 3 : room);
  const scene = (one: Place) =>
    one === 'queue' ? <Timer width={width} today={today} tall={columns ? 520 : undefined} /> : <Widget place={one} props={entry.props} width={width} today={today} tall={columns ? 520 : undefined} />;

  return (
    <SubPage title="Віджет і таймер" note={NOTE} max={columns ? 1120 : WIDEST}>
      {columns ? (
        <View style={{ flexDirection: 'row', gap: GAP }}>
          {PLACES.map(({ value, title }) => (
            <View key={value} style={{ width, gap: 16 }}>
              <T v="h2">{title}</T>
              {scene(value)}
            </View>
          ))}
        </View>
      ) : (
        <View style={{ width, alignSelf: 'center', gap: 24 }}>
          <Segmented label="Де показати" value={place} options={PLACES} onChange={setPlace} />
          {scene(place)}
        </View>
      )}
    </SubPage>
  );
}

type SceneProps = { width: number; today: Day; tall?: number };

function Widget({ place, props, width, today, tall }: SceneProps & { place: 'home' | 'lock'; props: WidgetProps }) {
  const time = clockTime(useNow(60_000));
  return place === 'home' ? (
    <Scene
      steps={[
        ['hand-tap', 'Затисни порожнє місце на екрані'],
        ['plus', 'Натисни «Змінити», а потім «Додати віджет»'],
        ['magnifying-glass', 'Знайди Їду, вибери розмір і натисни «Готово»'],
      ]}
    >
      <HomePhone width={width} tall={tall} props={props} time={time} />
    </Scene>
  ) : (
    <Scene
      steps={[
        ['hand-tap', 'Затисни заблокований екран'],
        ['sliders-horizontal', 'Натисни кнопку налаштування внизу'],
        ['magnifying-glass', 'Торкнись під годинником і додай Їду'],
      ]}
    >
      <LockPhone width={width} tall={tall} props={props} date={`${WEEKDAYS_SHORT[weekday(today)]}, ${dayOfMonth(today)}`} time={time} />
    </Scene>
  );
}

/** Таймер тікає щосекунди, тому живе окремо від решти екрана. */
function Timer({ width, today, tall }: SceneProps) {
  const theme = useTheme();
  const now = useNow(1000);
  const running = useStore((s) => s.queue);
  const [sample] = useState<QueueSession>(() => ({ crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', startedAt: Date.now() - 42 * 60_000, expected: 95 }));
  const queue = queueActivity(running ?? sample, now).props;
  const time = clockTime(now);
  return (
    <View style={{ gap: 24 }}>
      <Scene
        steps={[
          ['timer', "З'являється сам, щойно засікаєш час у черзі"],
          ['lock-simple', 'Телефон відмикати не треба'],
        ]}
      >
        <QueuePhone width={width} tall={tall} queue={queue} now={now} date={`${WEEKDAYS[weekday(today)]}, ${dayMonth(today)}`} time={time} />
      </Scene>
      <Scene steps={[['device-mobile', 'Поверх інших застосунків згортається до камери. Торкнись, і він розгорнеться']]}>
        <IslandPhone width={width} queue={queue} now={now} time={time} />
      </Scene>
      <View style={{ gap: 12 }}>
        <Button label={running ? 'Відкрити таймер' : 'Вибрати пункт'} onPress={() => (running ? router.push('/queue') : router.navigate('/border'))} />
        {!running && (
          <T v="small" color={theme.sub} center>
            На малюнку час для прикладу.
          </T>
        )}
      </View>
    </View>
  );
}

/** Телефон стоїть за карткою, а в ній написано, що робити. */
function Scene({ children, steps }: { children: ReactNode; steps: [IconName, string][] }) {
  return (
    <View>
      {children}
      <Card style={{ marginTop: -LAP, gap: 16 }}>
        {steps.map(([icon, text]) => (
          <View key={text} style={{ flexDirection: 'row', gap: 14 }}>
            <Icon name={icon} size={24} />
            <T style={{ flex: 1 }}>{text}</T>
          </View>
        ))}
      </Card>
    </View>
  );
}
