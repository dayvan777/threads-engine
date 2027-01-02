import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Input } from '@/components/controls';
import { parseBackup, toBackup } from '@/domain/backup';
import type { Data } from '@/domain/changes';
import { plural } from '@/lib/uk';
import { eraseAll } from '@/state/erase';
import { useKin } from '@/state/kin';
import { askConfirm, showToast } from '@/state/overlay';
import { pickData, useStore } from '@/state/store';
import { PASTE, pickBackup, SAVE_FAILED, shareBackup } from './backup-files';

const WHY = {
  format: 'Це не схоже на копію з Їду. Потрібен файл або текст, який створив цей застосунок.',
  version: 'Копію зроблено в новішій версії. Онови застосунок і спробуй ще раз.',
  broken: 'У копії немає жодної людини, відновити нічого. Твої дані на місці.',
} as const;

const people = (n: number) => `${n} ${plural(n, 'людина', 'людини', 'людей')}`;
const trips = (n: number) => `${n} ${plural(n, 'поїздка', 'поїздки', 'поїздок')}`;
const kin = () => useKin.getState().list.length > 0 || useKin.getState().mine !== null;
const summary = (d: Data) => `${people(d.travelers.length)}, ${trips(d.trips.length)}`;

/** Дані живуть лише тут, тому копія і видалення у власних руках. */
export function DataSection() {
  const seen = useKin((s) => s.mine?.link != null);
  const told = useStore((s) => s.settings.shareWaits === true);
  const outside = [seen && 'дні для рідних, зашифровані', told && 'твій час у черзі без імені'].filter(Boolean).join(', і ');
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    try {
      await shareBackup(toBackup(pickData(useStore.getState()), new Date()));
      if (PASTE) showToast('Копію збережено в буфер обміну. Встав її в нотатки');
    } catch {
      showToast(SAVE_FAILED);
    }
  };

  const restore = (source: string) => {
    const result = parseBackup(source);
    if (!result.ok) {
      setError(WHY[result.reason]);
      return;
    }
    setError(null);
    askConfirm({
      title: 'Замінити дані копією?',
      message: `У копії: ${summary(result.data)}. Те, що є в застосунку зараз, зникне: ${summary(pickData(useStore.getState()))}.`,
      action: 'Замінити дані',
      onConfirm: () => {
        const before = pickData(useStore.getState());
        useStore.getState().restore(result.data);
        setPasting(false);
        setText('');
        showToast('Дані відновлено', () => useStore.getState().restore(before));
      },
    });
  };

  const open = async () => {
    if (PASTE) {
      setPasting(true);
      return;
    }
    const source = await pickBackup().catch(() => '');
    if (source !== null) restore(source);
  };

  const erase = () =>
    askConfirm({
      title: 'Стерти всі дані?',
      message: `Зникнуть ${summary(pickData(useStore.getState()))}, списки й записані черги. Повернути їх можна буде лише з копії${kin() ? ', а рідних додаси новим кодом' : ''}.`,
      action: 'Стерти дані',
      onConfirm: () => void eraseAll(),
    });

  return (
    <Section
      title="Мої дані"
      hint={
        outside
          ? `Усе зберігається на цьому пристрої, без акаунта. На сервері лише ${outside}.`
          : 'Усе зберігається лише на цьому пристрої. Без акаунта і без сервера.'
      }
    >
      <List>
        <Row
          icon="floppy-disk-fill"
          tone="blue"
          title="Зберегти копію"
          subtitle={PASTE ? 'Текст у буфер обміну' : 'Файл, який можна надіслати собі'}
          onPress={() => void save()}
        />
        <Row icon="folder-open-fill" tone="navy" title="Відновити з копії" onPress={() => void open()} />
        <Row icon="trash" title="Стерти всі дані" danger onPress={erase} />
      </List>
      {(pasting || error) && (
        <Card style={{ gap: 16 }}>
          <Input
            label="Текст копії"
            value={text}
            onChangeText={(next) => {
              setText(next);
              setError(null);
            }}
            error={error}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={'{ "app": "yidu", …'}
            style={{ minHeight: 120, textAlignVertical: 'top' }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button size="s" label="Відновити дані" onPress={() => restore(text)} />
            <Button
              size="s"
              kind="secondary"
              label="Скасувати"
              onPress={() => {
                setPasting(false);
                setError(null);
              }}
            />
          </View>
        </Card>
      )}
    </Section>
  );
}
