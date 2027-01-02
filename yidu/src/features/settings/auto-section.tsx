import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Toggle } from '@/components/controls';
import { Icon, type IconName } from '@/components/icon';
import { Says } from '@/components/says';
import { T } from '@/components/text';
import { type Spool, Token } from '@/components/token';
import { FENCES } from '@/lib/fences';
import { plural } from '@/lib/uk';
import { allowNext, checkLeave, type Need, nextNeed, retryZones, useAuto } from '@/state/auto';
import { usePlus } from '@/state/plus';
import { useAccess } from '@/state/reminders';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { Notice } from './notice';

type Step = {
  need: Exclude<Need['need'], 'precise'>;
  icon: IconName;
  tone: Spool;
  name: string;
  ask: string;
  button: string;
  closed: string;
};
const STEPS: Step[] = [
  {
    need: 'place',
    icon: 'map-pin-fill',
    tone: 'green',
    name: 'Місце',
    ask: 'Спершу дозволь бачити місце, поки Їду відкрито. Маршрут не записую, з телефона нічого не йде.',
    button: 'Дозволити місце',
    closed: 'Доступ до місця закрито. Відкрий його в Параметрах і вибери «Завжди».',
  },
  {
    need: 'always',
    icon: 'moon-fill',
    tone: 'navy',
    name: 'Завжди',
    ask: 'Тепер «Завжди». Так помічу кордон, навіть коли телефон у кишені, а Їду закрито.',
    button: 'Дозволити завжди',
    closed: 'Поки що бачу місце, лише коли Їду відкрито. Щоб помічати кордон із кишені, у Параметрах вибери «Завжди».',
  },
  {
    need: 'notices',
    icon: 'bell-fill',
    tone: 'yellow',
    name: 'Сповіщення',
    ask: 'Лишились сповіщення: ними питаю про штамп.',
    button: 'Дозволити сповіщення',
    closed: 'Сповіщення вимкнено, тож спитати про штамп нічим. Увімкни їх у Параметрах.',
  },
];
const ROUGH = 'iPhone дає лише приблизне місце, а з ним пункту не помітити. У Параметрах увімкни точну локацію.';

/** Те, що Їду робить без нагадувань: помічає кордон і складає поїздки з фото. */
export function AutoSection() {
  const plus = usePlus();
  const { autoCross, sample } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const on = autoCross && plus;
  return (
    <Section title="Сам рахує">
      <List>
        {FENCES && (
          <Toggle
            icon="map-pin-fill"
            tone="green"
            title="Помічати кордон"
            subtitle={plus ? 'Біля пункту пропуску спитаю, чи ставити штамп' : 'Біля пункту пропуску спитаю про штамп. Це «Їду Плюс»'}
            value={on}
            onChange={(value) => (plus ? set({ autoCross: value }) : router.push('/plus?from=auto'))}
          />
        )}
        <Row
          icon="images-fill"
          tone="blue"
          title="Знайти поїздки у фото"
          subtitle="За місцем і часом знімків"
          onPress={() => router.push('/photos')}
        />
      </List>
      {!FENCES && <Elsewhere />}
      {FENCES &&
        on &&
        (sample ? <Says>Зараз тут приклад, тож пунктів не пильную. Почни зі своїми даними, і спитаю про дозволи.</Says> : <Steps />)}
    </Section>
  );
}

/** Сторінка й Expo Go за місцем у тлі не стежать. Кажемо це й показуємо, як воно виглядатиме. */
function Elsewhere() {
  return (
    <>
      <Says mood="sleep">
        {process.env.EXPO_OS === 'web'
          ? 'Кордон помічаю лише в застосунку на iPhone: закрита сторінка не знає, де телефон. Виглядатиме це так:'
          : 'Expo Go у тлі не працює, тож кордон помічає лише встановлений застосунок. Виглядатиме це так:'}
      </Says>
      <Notice title="Схоже, ти вже в Польщі" text="Поставити штамп? Один дотик, і поїздку записано." />
    </>
  );
}

/** Три дозволи по черзі. Нашивка лягає, щойно дозвіл є; наступний питаємо лише з кнопки. */
function Steps() {
  const { leave, refused, zones, failed } = useAuto();
  const notices = useAccess((s) => s.access);
  const [busy, setBusy] = useState(false);
  useEffect(checkLeave, []);
  if (leave === null) return null;

  const next = nextNeed({ leave, refused, notices });
  if (!next && failed)
    return (
      <Card style={{ gap: 16 }}>
        <T>Телефон поки не дав стежити за пунктами. Дозволи на місці, тож варто спробувати ще.</T>
        <Button kind="secondary" label="Спробувати ще раз" onPress={retryZones} />
      </Card>
    );
  if (!next)
    return (
      <Says mood="happy" live>
        {zones.length
          ? `Стежу за ${zones.length} ${plural(zones.length, 'пунктом', 'пунктами', 'пунктами')} пропуску, найближчими до твоєї дороги. Записуєш завжди ти.`
          : 'Дозволи є. Вибираю пункти, найближчі до твоєї дороги.'}
      </Says>
    );

  const at = STEPS.findIndex((s) => s.need === (next.need === 'precise' ? 'place' : next.need));
  const step = STEPS[at];
  const allow = async () => {
    setBusy(true);
    try {
      await allowNext(step.need);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 16 }}>
      <Progress at={at} />
      <T accessibilityLiveRegion="polite">{next.need === 'precise' ? ROUGH : next.closed ? step.closed : step.ask}</T>
      {next.closed ? (
        <Button kind="secondary" icon="gear-six" label="Відкрити Параметри" onPress={() => void Linking.openSettings()} />
      ) : (
        <Button label={step.button} disabled={busy} onPress={() => void allow()} />
      )}
    </Card>
  );
}

function Progress({ at }: { at: number }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`Крок ${at + 1} з ${STEPS.length}: ${STEPS[at].name}`} style={{ flexDirection: 'row' }}>
      {STEPS.map((s, i) => (
        <View key={s.need} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <View>
            <Token icon={s.icon} color={s.tone} size={44} chalk={i >= at} />
            {i < at && (
              <View style={{ position: 'absolute', right: -8, bottom: -2, borderRadius: 99, backgroundColor: theme.card }}>
                <Icon name="check-circle-fill" size={20} color={theme.text.go} />
              </View>
            )}
          </View>
          <T v={i === at ? 'metaStrong' : 'meta'} color={i === at ? theme.ink : theme.sub} center>
            {s.name}
          </T>
        </View>
      ))}
    </View>
  );
}
