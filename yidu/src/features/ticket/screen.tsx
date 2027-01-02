import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { inBeak } from '@/art/props';
import { Button } from '@/components/button';
import { List, Row } from '@/components/card';
import { Input } from '@/components/controls';
import { Icon } from '@/components/icon';
import { Road } from '@/components/road';
import { Lifted } from '@/components/scroll';
import { SkyPage, Words } from '@/components/sky-page';
import { T } from '@/components/text';
import { copied, pickFiles, pickShots, SHOTS, SIGHT } from '@/lib/papers';
import { useToday } from '@/state/hooks';
import { useTheme } from '@/theme';
import { Nothing, Result } from './result';
import { sayTrouble } from './say';
import { type Reading, useReading } from './use-reading';

const WEB = process.env.EXPO_OS === 'web';
const HELD = [inBeak.ticket];

/** Патерн: один крок на екран. Дали квиток, прочитали, показали відповідь і поля; записує лише людина. */
export function TicketScreen() {
  const today = useToday();
  const reading = useReading(today);
  const { stage, ticket } = reading;
  /** Поле для тексту відкрито. Новий об'єкт щоразу, щоб воно знову вийшло на очі. */
  const [typing, setTyping] = useState<object | null>(null);
  if (stage === 'reading') return <Walk />;
  if (stage === 'ready' && ticket) return <Result ticket={ticket} reading={reading} today={today} />;
  if (stage === 'failed')
    return (
      <Trouble
        reading={reading}
        onText={() => {
          setTyping({});
          reading.back();
        }}
      />
    );
  return <Start reading={reading} typing={typing} onTyping={setTyping} />;
}

type StartProps = { reading: Reading; typing: object | null; onTyping: (typing: object | null) => void };

function Start({ reading, typing, onTyping }: StartProps) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [text, setText] = useState('');
  const [error, setError] = useState<{ text: string } | null>(null);
  const small = height < 720;
  const { second } = reading;
  const read = (from: string) => {
    if (reading.paste(from)) return onTyping(null);
    setError({ text: 'Дороги тут не видно. Додай рядок із містами й датою, наприклад: Київ - Краків, 5 січня 2027.' });
  };
  const paste = async () => {
    const found = await copied();
    if (!found) return setError({ text: 'Скопійованого тексту не видно. Скопіюй його ще раз або встав прямо в поле.' });
    setText(found);
    read(found);
  };
  return (
    <SkyPage
      top={
        second ? (
          <Words title="Тепер квиток назад" text="Додамо його до дороги туди." />
        ) : (
          <Words title="Поїздка з квитка" text="Клек прочитає дати з квитка або бронювання." />
        )
      }
      picture={
        <View style={{ marginTop: 14 }}>
          <Road
            bare
            held={HELD}
            width={width}
            colors={theme.scene.go}
            dip={small ? 32 : 0}
            land={small ? 92 : 132}
            size={small ? 104 : 148}
            place={width > 700 ? 0.45 : 0.3}
          />
        </View>
      }
      footer={
        typing ? (
          <Button label="Прочитати текст" onPress={() => read(text)} />
        ) : second ? (
          <Button kind="secondary" label="Без квитка назад" onPress={reading.back} />
        ) : (
          <Button kind="secondary" label="Подивитись на прикладі" onPress={reading.showExample} />
        )
      }
    >
      <List>
        <Row
          icon="file-pdf-fill"
          tone="red"
          title="Вибрати файл"
          subtitle={SIGHT ? 'PDF, картинка або текст' : 'PDF або текст'}
          onPress={() => void reading.choose(pickFiles)}
        />
        {SHOTS && (
          <Row
            icon="images-fill"
            tone="blue"
            title="Вибрати знімок екрана"
            subtitle="Решти фото застосунок не бачить"
            onPress={() => void reading.choose(pickShots)}
          />
        )}
        <Row
          icon="envelope-simple-fill"
          tone="yellow"
          title="Вставити текст"
          subtitle="З листа, повідомлення або сайту"
          onPress={() => onTyping({})}
        />
      </List>
      {typing && (
        <Lifted when={error ?? typing}>
          <View style={{ gap: 12 }}>
            <Input
              label="Текст квитка або листа"
              hint="Досить рядків із містами й датами."
              multiline
              autoCorrect={false}
              // На телефоні клавіатура закрила б кнопки, а лист частіше вставляють, ніж друкують.
              autoFocus={WEB}
              value={text}
              error={error?.text}
              onChangeText={(next) => {
                setText(next);
                setError(null);
              }}
              style={{ minHeight: 132, textAlignVertical: 'top' }}
            />
            <Button kind="secondary" size="s" icon="copy" label="Вставити скопійоване" onPress={() => void paste()} />
          </View>
        </Lifted>
      )}
      <View style={{ gap: 12, paddingHorizontal: 4 }}>
        <Promise icon="lock-simple-fill">
          {`Квиток читає сам ${WEB ? 'браузер' : 'телефон'}, нікуди не надсилає. Файл, ім'я і номер квитка не зберігаємо: лише країну, дати й транспорт.`}
        </Promise>
        {SIGHT ? (
          <Promise icon="export-fill">Ще простіше: у Файлах, Пошті чи Фото натисни «Поділитись» і вибери «Їду».</Promise>
        ) : (
          <Promise icon="device-mobile-fill">
            {WEB ? 'Знімки екрана читає лише застосунок на iPhone.' : 'Знімків екрана Expo Go не читає: це вміє встановлений застосунок.'}
          </Promise>
        )}
      </View>
    </SkyPage>
  );
}

function Promise({ icon, children }: { icon: 'lock-simple-fill' | 'export-fill' | 'device-mobile-fill'; children: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Icon name={icon} size={20} color={theme.sub} />
      <T v="small" color={theme.sub} style={{ flex: 1 }}>
        {children}
      </T>
    </View>
  );
}

/** Читання коротке: Клек рушає з квитком у дзьобі. */
function Walk() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const small = height < 720;
  return (
    <SkyPage
      sky
      top={
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Читаємо квиток"
          accessibilityLiveRegion="polite"
          style={{ gap: 8 }}
        >
          <T v="title" color={theme.field.go.ink}>
            Читаємо квиток
          </T>
          <T v="lead" color={theme.field.go.ink}>
            Шукаємо міста й дати.
          </T>
        </View>
      }
      picture={
        <Road
          walking
          held={HELD}
          width={width}
          colors={theme.scene.go}
          land={small ? 136 : undefined}
          size={small ? 132 : 176}
          place={width > 700 ? 0.5 : 0.36}
        />
      }
    />
  );
}

/** Не вийшло: чому і що зробити просто зараз. */
function Trouble({ reading, onText }: { reading: Reading; onText: () => void }) {
  const why = reading.failed ?? 'none';
  const { title, text } = sayTrouble(why, SIGHT);
  const shot = <Button label="Вибрати знімок екрана" onPress={() => void reading.choose(pickShots)} />;
  return (
    <Nothing
      sky={{ state: 'go', mood: 'worry', title, lines: [text] }}
      footer={
        <>
          {why === 'locked' && SHOTS ? shot : <Button label="Вставити текст" onPress={onText} />}
          {(why === 'broken' || why === 'none') && (
            <Button kind="secondary" label="Вибрати інший файл" onPress={() => void reading.choose(pickFiles)} />
          )}
          {reading.ticket ? (
            <Button kind="plain" label="Повернутись до квитка" onPress={reading.back} />
          ) : (
            <Button kind="plain" label="Додати вручну" onPress={() => router.push('/trip')} />
          )}
        </>
      }
    />
  );
}
