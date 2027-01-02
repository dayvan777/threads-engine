import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { Mood } from '@/art/stork';
import { Button } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Segmented } from '@/components/controls';
import { Icon } from '@/components/icon';
import { Road } from '@/components/road';
import { Message, SkyPage } from '@/components/sky-page';
import { T } from '@/components/text';
import { findTrips, SINCE } from '@/domain/stays';
import type { Timeline } from '@/domain/timeline';
import { Result } from '@/features/found/result';
import { type Target, useOwn } from '@/features/found/target';
import { Walk } from '@/features/found/walk';
import { Steps } from '@/features/widgets/steps';
import type { Day } from '@/lib/dates';
import { PHOTOS } from '@/lib/photos';
import { pickTimeline } from '@/lib/timeline-file';
import { dayMonthSmart } from '@/lib/uk';
import { useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { exampleFile, PIECE } from './example';
import { Trail } from './trail';
import { useFile } from './use-file';

/** Скільки триває кожен шматок вигаданого файла. Без руху чекати нема чого. */
const PACE = 95;

/** Патерн: один крок на екран. Сказали, де взяти файл, прочитали, показали знайдене; записує лише людина. */
export function TimelineScreen() {
  return <TimelineFlow target={useOwn('timeline')} />;
}

/** Уся дорога від пояснення до знайденого. Так само працює під час знайомства. */
export function TimelineFlow({ target }: { target: Target }) {
  const today = useToday();
  const calm = useReducedMotion();
  const sample = useStore((s) => s.settings.sample);
  const { first, leave } = target;
  const family = useOwn('timeline', true);
  // Чиї поїздки у вигаданому файлі. Записати їх нікуди, хіба що весь застосунок зараз із прикладом.
  const cast = sample ? target : family;
  // На знайомстві видно, як рахунок складається з нуля.
  const shown = first ? { ...target, trips: [], invented: true } : cast;
  const { state, read, reset } = useFile(today, first ? 'count' : 'europe');
  const [example, setExample] = useState(false);

  const pick = () => {
    setExample(false);
    void read(pickTimeline);
  };
  const show = () => {
    setExample(true);
    void read(async () => exampleFile(cast.trips, cast.me, today, calm ? 0 : PACE), PIECE);
  };

  switch (state.stage) {
    case 'start':
      return <Start target={target} onPick={pick} onShow={show} />;
    case 'search':
      return (
        <Walk
          origin="timeline"
          day={state.day}
          done={state.done}
          lands={state.lands}
          deep={!first}
          badge={example}
          stop="Скасувати"
          onStop={reset}
          onBack={leave}
        />
      );
    case 'result':
      return <Findings timeline={state.timeline} target={example ? shown : target} example={example} onPick={pick} onOwn={reset} />;
    case 'fault':
      return (
        <Message
          mood="worry"
          {...FAULTS[state.fault]}
          onBack={leave}
          footer={
            <>
              <Button label="Вибрати інший файл" onPress={pick} />
              <Button kind="plain" label="Як дістати файл" onPress={reset} />
            </>
          }
        />
      );
  }
}

const FAULTS = {
  foreign: {
    title: 'Це інший файл',
    text: 'Потрібен файл із Google Карт: з iPhone це location-history.json, з Android Timeline.json.',
  },
  zip: { title: 'Це архів', text: 'Торкнись його у «Файлах», і він розпакується. Тоді вибери файл, який був усередині.' },
  cut: { title: 'Файл обривається', text: 'Схоже, він зберігся не до кінця. Вивантаж його з Карт іще раз.' },
  big: { title: 'Файл завеликий', text: 'Понад гігабайт важить лише старий архів Google. Файл із самих Карт значно менший.' },
  shut: { title: 'Файл не відкрився', text: 'Вибери його ще раз. Якщо він лежить у хмарі, спершу завантаж його на телефон.' },
};

const STEPS = {
  iphone: [
    'Відкрий Google Карти, торкнись свого фото вгорі й вибери «Налаштування».',
    'Далі «Особисті дані», а там «Експортувати дані Хронології».',
    'Вибери «Зберегти у Файли».',
    'Повернись сюди й вибери цей файл. Його звуть location-history.json.',
  ],
  android: [
    'На тому телефоні відкрий «Налаштування», далі «Місцезнаходження», «Геолокація», «Хронологія».',
    'Натисни «Експортувати дані Хронології» і збережи файл.',
    'Надішли його собі: поштою, у месенджері чи через Google Диск.',
    'Відкрий його тут. Його звуть Timeline.json.',
  ],
};
type Phone = keyof typeof STEPS;

function Start({ target, onPick, onShow }: { target: Target; onPick: () => void; onShow: () => void }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [phone, setPhone] = useState<Phone>('iphone');
  const c = theme.field.go;
  const small = height < 720;
  return (
    <SkyPage
      onBack={target.leave}
      top={
        <View style={{ gap: 8 }}>
          <T v="title" color={c.ink}>
            {'Взяти поїздки з Google\u00a0Карт'}
          </T>
          <T v="lead" color={c.ink}>
            Клек складе їх із місць, які Карти запам'ятали.
          </T>
        </View>
      }
      picture={
        <View style={{ marginTop: 14 }}>
          <View style={{ zIndex: 1, marginBottom: small ? -20 : -26 }}>
            <Trail width={width} ink={c.ink} size={small ? 44 : 56} />
          </View>
          <Road
            bare
            width={width}
            colors={theme.scene.go}
            land={small ? 92 : 140}
            size={small ? 66 : 88}
            mood="wow"
            place={width > 700 ? 0.5 : 0.24}
          />
        </View>
      }
      footer={
        <>
          <Button icon="file-text" label="Вибрати файл" onPress={onPick} />
          <Button kind="plain" label="Подивитись на прикладі" onPress={onShow} />
        </>
      }
    >
      <Card style={{ gap: 12 }}>
        <View style={{ gap: 4 }}>
          <T v="h3">Спершу глянь, чи там щось є</T>
          <T v="small" color={theme.sub}>
            Місця пам'ятає Хронологія, а її треба вмикати окремо, тож у багатьох вона порожня. Відкрий Google Карти, торкнись свого фото й
            вибери «Ваша Хронологія». Порожньо? Тоді швидше буде так:
          </T>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {PHOTOS && <Button size="s" kind="secondary" icon="images" label="Знайти у фото" onPress={() => target.go('photos')} />}
          <Button size="s" kind="secondary" icon="plus" label="Додати вручну" onPress={target.byHand} />
        </View>
      </Card>
      <Section title="Як дістати файл" hint="На тому телефоні, з яким їздиш: у кожного своя Хронологія.">
        <Segmented<Phone>
          label="Який це телефон"
          value={phone}
          onChange={setPhone}
          options={[
            { value: 'iphone', label: 'iPhone' },
            { value: 'android', label: 'Android' },
          ]}
        />
        <Steps key={phone}>{STEPS[phone]}</Steps>
        <T v="small" color={theme.sub}>
          Назви в телефоні можуть трохи різнитись.
        </T>
      </Section>
      <List>
        <Row icon="map-pin-fill" tone="blue" title="Читаємо лише місце й час" subtitle="Просто тут, навіть без інтернету" />
        <Row icon="lock-simple-fill" tone="yellow" title="Файл нікуди не йде" subtitle="І в застосунку не зберігається" />
        <Row icon="needle-fill" tone="red" title="Записуєш лише ти" subtitle="Спершу покажемо знайдене й спитаємо" />
      </List>
    </SkyPage>
  );
}

/** Скільки днів без записів у кінці файла ще не привід турбувати. */
const FRESH = 3;

/** Про які дні файл мовчить. Якщо вони рахуються зараз, людина має додати їх сама. */
function sayGaps({ from, to }: Timeline, today: Day): string {
  const since = SINCE.count(today);
  const gaps = [
    from !== null &&
      from > since &&
      `Хронологія починається ${dayMonthSmart(from, today)}, а рахуються дні від ${dayMonthSmart(since, today)}. Давніші поїздки додай вручну.`,
    to !== null &&
      to < today - FRESH &&
      `Файл закінчується ${dayMonthSmart(to, today)}. Новіших поїздок у ньому немає: додай їх вручну або вивантаж файл ще раз.`,
  ];
  return gaps.filter(Boolean).join(' ');
}

type FindingsProps = { timeline: Timeline; target: Target; example: boolean; onPick: () => void; onOwn: () => void };

function Findings({ timeline, target, example, onPick, onOwn }: FindingsProps) {
  const theme = useTheme();
  const today = useToday();
  const { trips, me, first } = target;
  const { all, near } = useMemo(() => {
    const find = (since: Day) => findTrips(timeline.shots, { trips, me, today, since });
    return { all: find(SINCE.europe(today)), near: find(SINCE.count(today)) };
  }, [timeline, trips, me, today]);
  const [recent, setRecent] = useState(false);
  const split = !first && near.found.length > 0 && near.found.length < all.found.length;
  const findings = first || (split && recent) ? near : all;
  const gaps = sayGaps(timeline, today);
  if (findings.found.length === 0)
    return <Nothing timeline={timeline} known={findings.known} gaps={gaps} target={target} onPick={onPick} />;
  return (
    <Result origin="timeline" target={target} findings={findings} badge={example} today={today} onOwn={onOwn}>
      {gaps !== '' && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Icon name="warning-circle-fill" size={22} color={theme.text.warn} />
          <T v="small" style={{ flex: 1 }}>
            {gaps}
          </T>
        </View>
      )}
      {split && (
        <Segmented<'all' | 'near'>
          label="За який час показати"
          value={recent ? 'near' : 'all'}
          onChange={(value) => setRecent(value === 'near')}
          options={[
            { value: 'all', label: '3 роки' },
            { value: 'near', label: '180 днів' },
          ]}
        />
      )}
    </Result>
  );
}

type NothingProps = { timeline: Timeline; known: number; gaps: string; target: Target; onPick: () => void };

function Nothing({ timeline: { to }, known, gaps, target, onPick }: NothingProps) {
  const { first, byHand, leave, go } = target;
  const when = first ? 'За останні 180 днів' : 'За останні три роки';
  const [title, text, mood]: [string, string, Mood] =
    to === null
      ? ['Хронологія порожня', 'Google Карти нічого не записали. Так буває, коли Хронологію не ввімкнено або її вже стерто.', 'worry']
      : known
        ? ['Усе вже записано', `Хронологія збіглася з твоїми поїздками. ${gaps}`, 'happy']
        : ['Поїздок не видно', `${when} у Хронології немає поїздок Європою. ${gaps}`, 'ok'];
  return (
    <Message
      mood={mood}
      title={title}
      text={text.trim()}
      onBack={leave}
      footer={
        known ? (
          <>
            <Button label="Повернутись" onPress={leave} />
            <Button kind="plain" label="Додати вручну" onPress={byHand} />
          </>
        ) : PHOTOS ? (
          <>
            <Button icon="images" label="Знайти у фото" onPress={() => go('photos')} />
            <Button kind="plain" label="Додати вручну" onPress={byHand} />
          </>
        ) : (
          <>
            <Button icon="plus" label="Додати вручну" onPress={byHand} />
            <Button kind="plain" label="Вибрати інший файл" onPress={onPick} />
          </>
        )
      }
    />
  );
}
