import { useEffect, useMemo } from 'react';
import { AppState, Linking, useWindowDimensions, View } from 'react-native';
import type { Mood } from '@/art/stork';
import { Button } from '@/components/button';
import { List, Row } from '@/components/card';
import { Field, Segmented } from '@/components/controls';
import { Road } from '@/components/road';
import { Message, SkyPage } from '@/components/sky-page';
import { T } from '@/components/text';
import { type Depth, findTrips, SINCE } from '@/domain/stays';
import { Result } from '@/features/found/result';
import { Line } from '@/features/found/line';
import { type Target, useOwn } from '@/features/found/target';
import { Walk } from '@/features/found/walk';
import { photoAccess, PHOTOS } from '@/lib/photos';
import { useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { useSearch } from './use-search';

/** Патерн: один крок на екран. Пояснили, пошукали, показали знайдене; записує лише людина. */
export function PhotosScreen() {
  const today = useToday();
  const sample = useStore((s) => s.settings.sample);
  /** У браузері фото немає: показуємо, як це виглядає, на вигаданій родині. Записати її поїздки нікуди. */
  const show = !sample && !PHOTOS;
  const target = useOwn('photos', show);
  const { trips, me } = target;
  const example = useMemo(() => (sample || show ? { trips, me } : null), [sample, show, trips, me]);
  const search = useSearch(today, example);
  if (search.stage === 'start') return <Start search={search} target={target} example={example !== null} />;
  return <PhotosFlow search={search} target={target} example={example !== null} />;
}

type Search = ReturnType<typeof useSearch>;
type Props = { search: Search; target: Target; example: boolean };

/** Усе після дотику «Шукати»: дозвіл, дорога, знайдене. Так само працює під час знайомства. */
export function PhotosFlow({ search, target, example }: Props) {
  const { stage } = search;
  const { byHand, leave } = target;

  // Доступ могли відкрити в Параметрах: повернулись, і шукаємо далі.
  useEffect(() => {
    if (stage !== 'denied') return;
    const back = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') return;
      const access = await photoAccess();
      if (access === 'all' || access === 'limited') void search.start();
    });
    return () => back.remove();
    // Слухаємо, лише поки доступ закрито.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  if (stage === 'search')
    return (
      <Walk
        origin="photos"
        day={search.day}
        done={search.done}
        lands={search.lands}
        deep={search.depth === 'europe'}
        badge={example}
        stop="Досить, покажи знайдене"
        onStop={search.stop}
        onBack={leave}
      />
    );
  if (stage === 'result') return <Findings key={search.shots.length} search={search} target={target} example={example} />;
  const denied = stage === 'denied';
  return (
    <Message
      mood="worry"
      title={denied ? 'Доступ до фото закрито' : 'Фото не відкрились'}
      text={
        denied
          ? 'Без нього Клек поїздок не знайде. Відкрий Параметри, у розділі «Фото» вибери «Повний доступ» і повертайся.'
          : 'Телефон не віддав список знімків. Таке буває, коли бібліотека саме оновлюється.'
      }
      onBack={leave}
      footer={
        <>
          {denied ? (
            <Button label="Відкрити Параметри" onPress={() => void Linking.openSettings()} />
          ) : (
            <Button icon="arrow-counter-clockwise" label="Спробувати ще раз" onPress={() => void search.start()} />
          )}
          <Button kind="plain" label="Додати вручну" onPress={byHand} />
        </>
      }
    />
  );
}

function Start({ search, target, example }: Props) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const c = theme.field.go;
  const small = height < 720;
  const snap = small ? 52 : 66;
  const land = small ? 62 : 96;
  return (
    <SkyPage
      badge={example}
      onBack={target.leave}
      top={
        <View style={{ gap: 8 }}>
          <T v="title" color={c.ink}>
            Знайти поїздки у фото
          </T>
          <T v="lead" color={c.ink}>
            {target.invented
              ? 'Клек складе їх із місця й часу знімків. У браузері фото немає, тож дивись на вигаданих.'
              : 'Клек складе їх із місця й часу знімків.'}
          </T>
        </View>
      }
      picture={
        <View style={{ marginTop: 14 }}>
          <View style={{ zIndex: 1, marginBottom: small ? -46 : -58 }}>
            <Line width={width} ink={c.ink} size={snap} />
          </View>
          <Road
            bare
            width={width}
            colors={theme.scene.go}
            land={land + (small ? 30 : 44)}
            size={small ? 66 : 88}
            mood="wow"
            place={width > 700 ? 0.5 : 0.24}
          />
        </View>
      }
      footer={
        <>
          <Button
            icon="magnifying-glass"
            label={target.invented ? 'Подивитись на прикладі' : 'Шукати поїздки'}
            onPress={() => void search.start()}
          />
          <Button kind="plain" label="Додати вручну" onPress={target.byHand} />
        </>
      }
    >
      <List>
        <Row icon="map-pin-fill" tone="blue" title="Читаємо лише місце й час" subtitle="Самих фото не відкриваємо" />
        <Row
          icon="lock-simple-fill"
          tone="yellow"
          title="З телефона нічого не йде"
          subtitle="Клек рахує просто тут, навіть без інтернету"
        />
        <Row icon="needle-fill" tone="red" title="Записуєш лише ти" subtitle="Спершу покажемо знайдене й спитаємо" />
      </List>
      <Field
        label="За який час шукати"
        hint={
          search.depth === 'count'
            ? 'Рівно стільки днів бачить правило 90/180.'
            : 'Щоб на «Моїй Європі» були всі країни. Шукатимемо трохи довше.'
        }
      >
        <Segmented<Depth>
          label="За який час шукати"
          value={search.depth}
          onChange={search.setDepth}
          options={[
            { value: 'count', label: '180 днів' },
            { value: 'europe', label: '3 роки' },
          ]}
        />
      </Field>
      {!example && (
        <T v="small" color={theme.sub}>
          Далі телефон спитає про доступ до Фото. Вибери повний: з окремими знімками частина поїздок загубиться.
        </T>
      )}
    </SkyPage>
  );
}

function Findings({ search, target, example }: Props) {
  const today = useToday();
  const { shots, depth, limited } = search;
  const { trips, me } = target;
  const findings = useMemo(() => findTrips(shots, { trips, me, today, since: SINCE[depth](today) }), [shots, depth, trips, me, today]);
  if (findings.found.length === 0)
    return <Nothing search={search} target={target} example={example} known={findings.known} shots={findings.shots} />;
  return (
    <Result origin="photos" target={target} findings={findings} badge={example} today={today}>
      {limited && <Limited search={search} />}
    </Result>
  );
}

/** Відкрито лише частину знімків: чесно кажемо, чим це загрожує, і даємо виправити. */
function Limited({ search }: { search: Search }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <T v="small" color={theme.sub}>
        Видно лише вибрані знімки, тому щось могло загубитись.
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button size="s" kind="secondary" icon="images" label="Вибрати ще знімки" onPress={search.pickMore} />
        <Button size="s" kind="secondary" icon="arrow-counter-clockwise" label="Шукати знову" onPress={() => void search.start()} />
      </View>
    </View>
  );
}

function Nothing({ search, target, example, known, shots }: Props & { known: number; shots: number }) {
  const [title, text, mood]: [string, string, Mood] = known
    ? [
        'Усе вже записано',
        search.limited ? 'Вибрані знімки збіглися з твоїми поїздками.' : 'Знімки збіглися з твоїми поїздками, жодної не пропущено.',
        'happy',
      ]
    : shots
      ? ['Поїздок не видно', 'За цей час усі знімки з місцем зроблено вдома.', 'ok']
      : ['Знімків із місцем немає', 'Може, для Камери вимкнено геолокацію або знімки лежать на іншому телефоні.', 'worry'];
  const { byHand, leave, go } = target;
  const deeper = search.depth === 'count' && !target.first;
  return (
    <Message
      badge={example}
      mood={mood}
      title={title}
      text={text}
      onBack={leave}
      footer={
        <>
          {deeper ? (
            <Button icon="magnifying-glass" label="Пошукати за 3 роки" onPress={() => void search.start('europe')} />
          ) : (
            <Button icon="map-trifold" label="Взяти з Google Карт" onPress={() => go('timeline')} />
          )}
          <Button kind="plain" label="Додати вручну" onPress={byHand} />
        </>
      }
    >
      {search.limited ? <Limited search={search} /> : null}
    </Message>
  );
}
