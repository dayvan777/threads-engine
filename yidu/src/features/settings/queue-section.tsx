import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Input } from '@/components/controls';
import { Icon } from '@/components/icon';
import { LinkRow } from '@/components/link';
import { T } from '@/components/text';
import { askConfirm } from '@/state/overlay';
import { LIVE_AVAILABLE, refreshLive, setLiveKey, useLive } from '@/state/live';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

export const LIVE_PROBLEM = {
  key: 'Ключ не підійшов. Перевір, чи він скопійований повністю.',
  country: 'Тариф ключа не містить цих країн. Додай їх у кабінеті Nakordoni.',
  limit: 'На сьогодні запити за цим ключем вичерпано. Дані повернуться завтра.',
  down: 'Nakordoni не відповідає. Спробуємо ще раз за кілька хвилин.',
} as const;

/** Звідки беруться черги. Свій ключ потрібен, бо спільний їхні умови забороняють. */
export function QueueSection() {
  const theme = useTheme();
  const { key, loading, problem, readings } = useLive();
  const { mode, direction } = useStore((s) => s.settings);
  const [draft, setDraft] = useState('');
  const [empty, setEmpty] = useState(false);

  const save = async () => {
    if (!draft.trim()) {
      setEmpty(true);
      return;
    }
    await setLiveKey(draft);
    setDraft('');
    await refreshLive(mode, direction);
  };

  if (!LIVE_AVAILABLE)
    return (
      <Section title="Живі черги">
        <Card>
          <T>У браузері живих черг немає: сайти з даними не відповідають стороннім сторінкам. У застосунку на iPhone їх можна підключити.</T>
        </Card>
      </Section>
    );

  const works = readings.some((r) => r.source === 'nakordoni');
  return (
    <Section title="Живі черги" hint="З Польщі в Україну час показує granica.gov.pl, підключати нічого не треба.">
      {key ? (
        <List>
          <Row
            icon={problem ? 'warning-circle' : works ? 'check' : 'broadcast'}
            title="Nakordoni підключено"
            subtitle={loading ? 'Питаємо дані' : problem ? LIVE_PROBLEM[problem] : works ? 'Черги оновлюються кожні 20 хвилин' : 'Свіжих вимірів поки немає'}
          />
          <Row
            icon="trash"
            title="Відключити ключ"
            danger
            onPress={() =>
              askConfirm({
                title: 'Відключити Nakordoni?',
                message: 'Ключ зникне з цього телефона, живі черги з України теж.',
                action: 'Відключити ключ',
                onConfirm: () => void setLiveKey(null),
              })
            }
          />
        </List>
      ) : (
        <Card style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Icon name="broadcast" size={22} color={theme.ink} />
            <T style={{ flex: 1 }}>
              Для черг з України потрібен безкоштовний ключ сервісу Nakordoni. Він зберігається у захищеній пам'яті цього телефона.
            </T>
          </View>
          <Input
            label="Ключ Nakordoni"
            value={draft}
            onChangeText={(next) => {
              setDraft(next);
              setEmpty(false);
            }}
            error={empty ? 'Встав ключ, який видав Nakordoni.' : null}
            placeholder="NKD-DEV-…"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            onSubmitEditing={() => void save()}
          />
          <Button label="Підключити ключ" onPress={() => void save()} />
        </Card>
      )}
      {!key && (
        <List>
          <LinkRow icon="ticket" title="Отримати ключ" subtitle="nakordoni.eu, розділ для розробників" url="https://nakordoni.eu/en/developers" />
        </List>
      )}
    </Section>
  );
}
