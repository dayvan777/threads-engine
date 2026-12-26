import { router } from 'expo-router';
import { Linking } from 'react-native';
import app from '../../../app.json';
import { Card, List, Row, Section } from '@/components/card';
import { Segmented, Toggle } from '@/components/controls';
import { LinkRow } from '@/components/link';
import { SubPage } from '@/components/page';
import { T } from '@/components/text';
import { sayShort } from '@/domain/say';
import { overview } from '@/domain/travel';
import { NOTIFY } from '@/lib/notify';
import { useToday } from '@/state/hooks';
import { allowReminders, useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { DataSection } from './data-section';
import { DemoCard } from './demo-card';
import { QueueSection } from './queue-section';

/** Патерн: налаштування. Спершу люди, потім вигляд і сповіщення, внизу дані. */
export function SettingsScreen() {
  const theme = useTheme();
  const today = useToday();
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.set);

  return (
    <SubPage title="Налаштування">
      {settings.sample && <DemoCard />}
      <Section title="Родина" hint="У кожного свій лічильник і своя підстава.">
        <List>
          {travelers.map((t) => (
            <Row
              key={t.id}
              icon={t.child ? 'baby' : 'user'}
              title={t.name}
              subtitle={sayShort(overview(trips, t, today, today))}
              onPress={() => router.push(`/traveler?id=${t.id}`)}
            />
          ))}
          <Row icon="user-plus" title="Додати людину" onPress={() => router.push('/traveler')} />
        </List>
      </Section>
      <Section title="Вигляд">
        <Segmented
          label="Вигляд"
          value={settings.appearance}
          onChange={(appearance) => set({ appearance })}
          options={[
            { value: 'system', label: 'Як у системі', icon: 'circle-half' },
            { value: 'light', label: 'Світлий', icon: 'sun' },
            { value: 'dark', label: 'Темний', icon: 'moon' },
          ]}
        />
        {NOTIFY && (
          <List>
            <Toggle title="Вібрація" subtitle="Легкий відгук на дотик і штамп" value={settings.haptics} onChange={(haptics) => set({ haptics })} />
          </List>
        )}
      </Section>
      <Reminders />
      <QueueSection />
      <DataSection />
      <Section title="Про Їду">
        <Card style={{ gap: 12 }}>
          <T>
            Їду рахує дні за правилом 90/180 так само, як калькулятор Єврокомісії. Це підказка, а не юридична консультація: останнє слово за
            прикордонником.
          </T>
          <T>Факти в гіді й про пункти пропуску перевірено 25 грудня 2026 року. Джерела стоять під кожною статтею.</T>
          <T v="small" color={theme.sub}>{`Версія ${app.expo.version}`}</T>
        </Card>
        <List>
          <LinkRow
            icon="shield-check"
            title="Офіційний калькулятор"
            subtitle="Єврокомісія, 90/180"
            url="https://home-affairs.ec.europa.eu/policies/schengen/border-crossing/short-stay-calculator_en"
          />
          <LinkRow icon="broadcast" title="Data by nakordoni.eu" subtitle="Живі черги за твоїм ключем" url="https://nakordoni.eu" />
          <LinkRow icon="globe-hemisphere-west" title="granica.gov.pl" subtitle="Ministerstwo Finansów, CC BY 4.0, години переведено у хвилини" url="https://granica.gov.pl" />
          <LinkRow icon="file-text" title="Шрифт Dela Gothic One" subtitle="Числа й заголовки, SIL Open Font License 1.1" url="https://github.com/syakuzen/DelaGothic" />
          <LinkRow icon="file-text" title="Шрифт DINish" subtitle="Увесь текст, SIL Open Font License 1.1" url="https://github.com/playbeing/dinish" />
          <LinkRow icon="file-text" title="Іконки Phosphor" subtitle="MIT License" url="https://phosphoricons.com" />
        </List>
      </Section>
    </SubPage>
  );
}

const WidgetsRow = () => <Row icon="device-mobile" title="Віджет і таймер" subtitle="Як це виглядає на iPhone" onPress={() => router.push('/widgets')} />;

function Reminders() {
  const { limitReminders, passportReminders, sample } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const access = useAccess((s) => s.access);

  if (!NOTIFY)
    return (
      <Section title="Коли застосунок закрито">
        <Card>
          <T>Нагадування, віджет і таймер на заблокованому екрані працюють у застосунку на iPhone. Сторінка в браузері так не вміє.</T>
        </Card>
        <List>
          <WidgetsRow />
        </List>
      </Section>
    );

  const change = (next: { limitReminders?: boolean; passportReminders?: boolean }) => {
    set(next);
    if (access === 'ask' && Object.values(next).some(Boolean)) void allowReminders();
  };
  const on = access === 'granted';
  return (
    <Section title="Коли застосунок закрито" hint={sample ? 'У прикладі сповіщення не надходять.' : undefined}>
      <List>
        <Toggle
          title="Нагадувати про дні й поїздки"
          subtitle="За 14, 7, 3 і 1 день до ліміту та напередодні дороги"
          value={on && limitReminders}
          onChange={(value) => change({ limitReminders: value })}
        />
        <Toggle
          title="Нагадувати про паспорт"
          subtitle="За шість і за три місяці до кінця"
          value={on && passportReminders}
          onChange={(value) => change({ passportReminders: value })}
        />
        {access === 'denied' && (
          <Row
            icon="bell"
            title="Дозволити сповіщення"
            subtitle="Їх вимкнено в налаштуваннях iPhone"
            onPress={() => void Linking.openSettings()}
          />
        )}
        <WidgetsRow />
      </List>
    </Section>
  );
}
