import { router } from 'expo-router';
import { Linking } from 'react-native';
import { List, Row, Section } from '@/components/card';
import { Segmented, Toggle } from '@/components/controls';
import { DayPatch } from '@/components/day-patch';
import { SubPage } from '@/components/page';
import { Says } from '@/components/says';
import { Token } from '@/components/token';
import { sayShort } from '@/domain/say';
import { overview } from '@/domain/travel';
import { EmbroideryRow, PlusCard } from '@/features/plus/card';
import { toDay } from '@/lib/dates';
import { NOTIFY } from '@/lib/notify';
import { dayMonthYear } from '@/lib/uk';
import { useToday } from '@/state/hooks';
import { allowReminders, useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { AutoSection } from './auto-section';
import { DataSection } from './data-section';
import { DemoCard } from './demo-card';
import { Farewell } from './farewell';
import { FeelSection } from './feel-section';
import { QueueSection } from './queue-section';

/** Патерн: налаштування. Спершу люди, потім вигляд і сповіщення, внизу дані. */
export function SettingsScreen() {
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  return (
    <SubPage title="Налаштування">
      {settings.sample && <DemoCard />}
      <Family />
      <PlusCard />
      <Section title="Вигляд">
        <Segmented
          label="Вигляд"
          value={settings.appearance}
          onChange={(appearance) => set({ appearance })}
          options={[
            { value: 'system', label: 'Системний', icon: 'circle-half' },
            { value: 'light', label: 'Світлий', icon: 'sun' },
            { value: 'dark', label: 'Темний', icon: 'moon' },
          ]}
        />
        <List>
          <EmbroideryRow />
          <Row
            icon="device-mobile-fill"
            tone="navy"
            title="Віджет і таймер"
            subtitle="Як це виглядає на iPhone"
            onPress={() => router.push('/widgets')}
          />
        </List>
      </Section>
      <AutoSection />
      <FeelSection />
      <Reminders />
      <QueueSection />
      <DataSection />
      <Section title="Про Їду">
        <List>
          <Row
            icon="shield-check-fill"
            tone="green"
            title="Приватність"
            subtitle="Що знає телефон, а що сервер"
            onPress={() => router.push('/article/privacy')}
          />
          <Row icon="file-text-fill" tone="navy" title="Умови користування" onPress={() => router.push('/article/terms')} />
          <Row
            icon="heart-fill"
            tone="red"
            title="Подяки"
            subtitle="Дані, шрифти й візерунки"
            onPress={() => router.push('/article/thanks')}
          />
        </List>
      </Section>
      <Farewell />
    </SubPage>
  );
}

/** Уся родина з числом біля кожного: видно, кому скоро додому, ще до натискання. */
function Family() {
  const today = useToday();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  return (
    <Section title="Родина" hint="У кожного свій лічильник і своя підстава.">
      <List>
        {travelers.map((t) => {
          const o = overview(trips, t, today, today);
          return (
            <Row
              key={t.id}
              lead={<DayPatch o={o} />}
              title={t.name}
              subtitle={sayShort(o)}
              onPress={() => router.push(`/traveler?id=${t.id}`)}
            />
          );
        })}
        <Row lead={<Token icon="user-plus" size={44} chalk />} title="Додати людину" onPress={() => router.push('/traveler')} />
        <Row
          lead={<Token icon="heart-fill" color="red" size={44} />}
          title="Показати дні рідним"
          subtitle="Тим, хто на іншому телефоні"
          onPress={() => router.push('/kin')}
        />
      </List>
    </Section>
  );
}

function Reminders() {
  const { limitReminders, passportReminders, greenCard, sample } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const access = useAccess((s) => s.access);

  const card = (
    <Row
      icon="car-fill"
      tone="green"
      title="Зелена картка"
      subtitle={greenCard ? `Діє до ${dayMonthYear(toDay(greenCard))}` : 'Запиши строк, і за тиждень нагадаю про нову'}
      onPress={() => router.push('/green-card')}
    />
  );
  if (!NOTIFY)
    return (
      <Section title="Нагадування">
        <Says mood="sleep">Нагадую лише в застосунку на iPhone. Сторінка в браузері так не вміє.</Says>
        <List>{card}</List>
      </Section>
    );

  const change = (next: { limitReminders?: boolean; passportReminders?: boolean }) => {
    set(next);
    if (access === 'ask' && Object.values(next).some(Boolean)) void allowReminders();
  };
  const on = access === 'granted';
  return (
    <Section title="Нагадування" hint={sample ? 'У прикладі сповіщення не надходять.' : undefined}>
      <List>
        <Toggle
          icon="bell-fill"
          tone="yellow"
          title="Про дні й поїздки"
          subtitle="За 14, 7, 3 і 1 день до ліміту, за 10 днів про дорогу додому і напередодні поїздки"
          value={on && limitReminders}
          onChange={(value) => change({ limitReminders: value })}
        />
        <Toggle
          icon="identification-card-fill"
          tone="red"
          title="Про паспорт"
          subtitle="За шість і за три місяці до кінця"
          value={on && passportReminders}
          onChange={(value) => change({ passportReminders: value })}
        />
        {card}
        {access === 'denied' && (
          <Row
            icon="gear-fill"
            tone="navy"
            title="Дозволити сповіщення"
            subtitle="Їх вимкнено в налаштуваннях iPhone"
            onPress={() => void Linking.openSettings()}
          />
        )}
      </List>
    </Section>
  );
}
