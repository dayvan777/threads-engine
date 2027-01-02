import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { Button, Chip, Chips } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Field, Toggle } from '@/components/controls';
import { Icon, type IconName } from '@/components/icon';
import { Says } from '@/components/says';
import { T } from '@/components/text';
import { type Spool, Token } from '@/components/token';
import { ownerOf } from '@/domain/pocket';
import { FENCES } from '@/lib/fences';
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
  /** Чому це треба й що буде із зарядом. `write`: людина просила записувати самостійно. */
  ask: (write: boolean) => string;
  button: string;
  closed: (write: boolean) => string;
};
const BATTERY =
  'Заряд майже не витрачається: GPS не працює весь час, iPhone сам будить Їду, коли ти виходиш за коло до найближчого кордону.';
const STEPS: Step[] = [
  {
    need: 'place',
    icon: 'map-pin-fill',
    tone: 'green',
    name: 'Місце',
    ask: () => 'Спершу дозволь бачити місце, поки Їду відкрито. Маршрут не записую, з телефона нічого не йде.',
    button: 'Дозволити місце',
    closed: () => 'Доступ до місця закрито. Відкрий його в Параметрах і вибери «Завжди».',
  },
  {
    need: 'always',
    icon: 'moon-fill',
    tone: 'navy',
    name: 'Завжди',
    ask: () => `Тепер «Завжди»: на кордоні телефон у кишені, а Їду закрито. ${BATTERY}`,
    button: 'Дозволити завжди',
    closed: () => 'Поки що бачу місце, лише коли Їду відкрито. Щоб помічати кордон із кишені, у Параметрах вибери «Завжди».',
  },
  {
    need: 'notices',
    icon: 'bell-fill',
    tone: 'yellow',
    name: 'Сповіщення',
    ask: (write) => (write ? 'Лишились сповіщення: ними кажу, що записано.' : 'Лишились сповіщення: ними питаю про штамп.'),
    button: 'Дозволити сповіщення',
    closed: (write) =>
      `Сповіщення вимкнено. ${write ? 'Записане побачиш, лише коли відкриєш Їду' : 'Про штамп спитаю, лише коли відкриєш Їду'}. Увімкни їх у Параметрах.`,
  },
];
const ROUGH = 'iPhone дає лише приблизне місце, а з ним кордону не помітити. У Параметрах увімкни точну локацію.';

/** Те, що Їду робить без нагадувань: помічає кордон і складає поїздки з фото. */
export function AutoSection() {
  const plus = usePlus();
  const { autoCross, sample } = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const on = autoCross && plus;
  const turn = (autoCross: boolean) => {
    const { activeId, settings } = useStore.getState();
    // Далі дивитись можна на будь-чиї дні, а телефон лишається того самого.
    set({ autoCross, phoneOf: settings.phoneOf ?? activeId });
  };
  return (
    <Section title="Сам рахує">
      <List>
        <Row
          icon="images-fill"
          tone="blue"
          title="Знайти поїздки у фото"
          subtitle="За місцем і часом знімків"
          onPress={() => router.push('/photos')}
        />
        <Row
          icon="map-trifold-fill"
          tone="green"
          title="Взяти поїздки з Google Карт"
          subtitle="Якщо вони записували, де ти буваєш"
          onPress={() => router.push('/timeline')}
        />
        {FENCES && (
          <Toggle
            icon="map-pin-fill"
            tone="red"
            title="Помічати кордон"
            subtitle={plus ? 'Їду помітить нову країну без твого дотику' : 'Їду помітить нову країну без твого дотику. Це «Їду Плюс»'}
            value={on}
            onChange={(value) => (plus ? turn(value) : router.push('/plus?from=auto'))}
          />
        )}
      </List>
      {!FENCES && <Elsewhere />}
      {FENCES && on && sample && <Says>Зараз тут приклад, тож кордону не пильную. Почни зі своїми даними, і спитаю про дозволи.</Says>}
      {FENCES && on && !sample && (
        <>
          <Choice />
          <Steps />
        </>
      )}
    </Section>
  );
}

/** Питати чи записувати, і чиї це дні, якщо людей у застосунку кілька. */
function Choice() {
  const write = useStore((s) => s.settings.autoWrite);
  const travelers = useStore((s) => s.travelers);
  const owner = useStore(ownerOf);
  const set = useStore((s) => s.set);
  return (
    <View style={{ paddingVertical: 8, gap: 20 }}>
      <Field
        label="Коли помічу кордон"
        hint={
          write
            ? 'Записую, лише коли сумнівів немає, і одразу кажу, що саме. Інакше питаю. Кожен запис можна скасувати.'
            : 'Прийде сповіщення, а поїздку запишеш ти, одним дотиком.'
        }
      >
        <Chips label="Коли помічу кордон">
          <Chip label="Питати мене" selected={!write} onPress={() => set({ autoWrite: false })} />
          <Chip label="Записувати самостійно" selected={write} onPress={() => set({ autoWrite: true })} />
        </Chips>
      </Field>
      {travelers.length > 1 && (
        <Field label="Чий це телефон?" hint="Кордон відмічаю цій людині. Інших додаси потім, одним дотиком.">
          <Chips label="Чий це телефон?">
            {travelers.map((t) => (
              <Chip key={t.id} label={t.name} selected={t.id === owner?.id} onPress={() => set({ phoneOf: t.id })} />
            ))}
          </Chips>
        </Field>
      )}
    </View>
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
  const theme = useTheme();
  const write = useStore((s) => s.settings.autoWrite);
  const { leave, refused, zones, failed } = useAuto();
  const notices = useAccess((s) => s.access);
  const [busy, setBusy] = useState(false);
  useEffect(checkLeave, []);
  if (leave === null) return null;

  const next = nextNeed({ leave, refused, notices });
  if (!next && failed)
    return (
      <Card style={{ gap: 16 }}>
        <T>Телефон поки не дав пильнувати кордон. Дозволи на місці, тож варто спробувати ще.</T>
        <Button kind="secondary" label="Спробувати ще раз" onPress={retryZones} />
      </Card>
    );
  if (!next)
    return (
      <View style={{ gap: 12 }}>
        <Says mood="happy" live>
          {zones.length
            ? `Пильную кордон, навіть коли Їду закрито. Невдовзі після нього ${write ? 'запишу поїздку або спитаю' : 'спитаю про штамп'}.`
            : 'Дозволи є. Дивлюсь, де ти зараз.'}
        </Says>
        <T v="small" color={theme.sub}>
          {`Маршрут не записую: телефон пам'ятає лише країну, останні пункти пропуску і коло навколо себе. ${BATTERY}`}
        </T>
      </View>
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
      <T accessibilityLiveRegion="polite">{next.need === 'precise' ? ROUGH : (next.closed ? step.closed : step.ask)(write)}</T>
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
