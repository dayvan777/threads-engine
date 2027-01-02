import { router } from 'expo-router';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { AppState, Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Mood } from '@/art/stork';
import { Button, IconButton } from '@/components/button';
import { List, Row } from '@/components/card';
import { Field, Segmented } from '@/components/controls';
import { Icon } from '@/components/icon';
import { PeoplePicker } from '@/components/pickers';
import { ZIGZAG, Zigzag } from '@/components/scene';
import { leave } from '@/components/sheet';
import { Stitched } from '@/components/stitched';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { country } from '@/data/countries';
import { emptyData } from '@/domain/changes';
import { sayShort } from '@/domain/say';
import { addFound, type Depth, findTrips, type Found, SINCE, type Span } from '@/domain/stays';
import { countedDays, overview } from '@/domain/travel';
import { toISO, yearMonth } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { photoAccess, PHOTOS } from '@/lib/photos';
import { capitalize, MONTHS, plural } from '@/lib/uk';
import { demoData } from '@/state/demo';
import { useActive, useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { usePlus } from '@/state/plus';
import { pickData, useStore } from '@/state/store';
import { time, useLayout, useTheme, type Verdict } from '@/theme';
import { appear } from '@/theme/motion';
import { Falling, Line, Road, SIDE, Thread } from './road';
import { StayCard } from './stay-card';
import { useSearch } from './use-search';

const MAX = 560;
const trips = (n: number) => `${n} ${plural(n, 'поїздку', 'поїздки', 'поїздок')}`;
const byHand = () => router.push('/trip');

/** Патерн: один крок на екран. Пояснили, пошукали, показали знайдене; записує лише людина. */
export function PhotosScreen() {
  const today = useToday();
  const sample = useStore((s) => s.settings.sample);
  const own = { trips: useStore((s) => s.trips), travelers: useStore((s) => s.travelers) };
  const active = useActive();
  const demo = useMemo(() => demoData(today), [today]);
  /** У браузері фото немає: показуємо, як це виглядає, на вигаданій родині. Записати її поїздки нікуди. */
  const show = !sample && !PHOTOS;
  const data = show ? demo : own;
  const me = show ? demo.travelers[0] : active;
  const example = useMemo(() => (sample || show ? { trips: data.trips, me } : null), [sample, show, data.trips, me]);
  const search = useSearch(today, example);
  const { stage } = search;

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

  if (stage === 'search') return <Walk search={search} example={example !== null} />;
  if (stage === 'result')
    return <Result key={search.shots.length} search={search} data={data} me={me} show={show} example={example !== null} today={today} />;
  if (stage === 'denied')
    return (
      <Message
        mood="worry"
        title="Доступ до фото закрито"
        text="Без нього Клек поїздок не знайде. Відкрий Параметри, у розділі «Фото» вибери «Повний доступ» і повертайся."
        footer={
          <>
            <Button label="Відкрити Параметри" onPress={() => void Linking.openSettings()} />
            <Button kind="plain" label="Додати вручну" onPress={byHand} />
          </>
        }
      />
    );
  if (stage === 'broken')
    return (
      <Message
        mood="worry"
        title="Фото не відкрились"
        text="Телефон не віддав список знімків. Таке буває, коли бібліотека саме оновлюється."
        footer={
          <>
            <Button icon="arrow-counter-clockwise" label="Спробувати ще раз" onPress={() => void search.start()} />
            <Button kind="plain" label="Додати вручну" onPress={byHand} />
          </>
        }
      />
    );
  return <Start search={search} show={show} example={example !== null} />;
}

type Search = ReturnType<typeof useSearch>;

type FrameProps = {
  verdict?: Verdict;
  badge?: boolean;
  top: ReactNode;
  picture: ReactNode;
  /** Сказати більше нема чого: небо займає всю сторінку. */
  sky?: boolean;
  children?: ReactNode;
  footer: ReactNode;
};

/** Угорі сторінки кольорове поле з краєвидом, нижче папір, а головна дія завжди під пальцем. */
function Frame({ verdict = 'go', badge, top, picture, sky, children, footer }: FrameProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const { width } = useWindowDimensions();
  const c = theme.field[verdict];
  const tint = { backgroundColor: c.bg, transitionProperty: 'backgroundColor', transitionDuration: time.slow } as const;
  return (
    <Animated.View role="main" entering={appear} style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: sky ? 0 : 24 }}>
        <Animated.View
          style={[{ paddingTop: insets.top + 8, marginBottom: ZIGZAG }, sky && { flexGrow: 1, justifyContent: 'space-between' }, tint]}
        >
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: '100%', height: 800 }, tint]} />
          <View style={{ paddingHorizontal: gutter + 4, width: '100%', maxWidth: MAX, marginHorizontal: 'auto', gap: 14, zIndex: 1 }}>
            <Bar badge={badge} verdict={verdict} />
            {top}
          </View>
          {picture}
          <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
            <Zigzag color={theme.scene[verdict].road} width={width} />
          </View>
        </Animated.View>
        {children && (
          <View
            style={{
              width: '100%',
              maxWidth: MAX,
              marginHorizontal: 'auto',
              paddingHorizontal: gutter,
              paddingTop: sky ? 12 : 20,
              paddingBottom: sky ? 12 : 0,
              gap: 20,
            }}
          >
            {children}
          </View>
        )}
      </ScrollView>
      <View
        style={[
          { backgroundColor: theme.paper, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) },
          (!sky || !!children) && { borderTopWidth: 1.5, borderTopColor: theme.line },
        ]}
      >
        <View style={{ width: '100%', maxWidth: MAX, marginHorizontal: 'auto', paddingHorizontal: gutter, gap: 4 }}>{footer}</View>
      </View>
    </Animated.View>
  );
}

function Bar({ badge, verdict = 'go' }: { badge?: boolean; verdict?: Verdict }) {
  const c = useTheme().field[verdict];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton icon="arrow-left" label="Назад" on={c} onPress={leave} />
      {badge && (
        <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: c.chip }}>
          <T v="smallStrong" color={c.ink}>
            Приклад
          </T>
        </View>
      )}
    </View>
  );
}

function Start({ search, show, example }: { search: Search; show: boolean; example: boolean }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const c = theme.field.go;
  const small = height < 720;
  const snap = small ? 52 : 66;
  const land = small ? 62 : 96;
  return (
    <Frame
      badge={example}
      top={
        <View style={{ gap: 8 }}>
          <T v="title" color={c.ink}>
            Знайти поїздки у фото
          </T>
          <T v="lead" color={c.ink}>
            {show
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
          <Button icon="magnifying-glass" label={show ? 'Подивитись на прикладі' : 'Шукати поїздки'} onPress={() => void search.start()} />
          <Button kind="plain" label="Додати вручну" onPress={byHand} />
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
    </Frame>
  );
}

const GAP = 8;

/** Пошук: Клек іде назад у часі, нитка лягає, а знайдені країни падають нашивками. */
function Walk({ search, example }: { search: Search; example: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const { width, height } = useWindowDimensions();
  const c = theme.field.go;
  const scene = theme.scene.go;
  const { year, month } = yearMonth(search.day);
  const inner = Math.min(width - gutter * 2 - 8, MAX - 8);
  const { lands } = search;
  const patch = height < 720 ? 52 : lands.length > 20 ? 50 : search.depth === 'europe' || lands.length > 9 ? 62 : 88;
  // Сітка рівна й від лівого краю: нова нашивка не посуває решту.
  const cols = Math.floor((inner + GAP) / (patch + SIDE + GAP));
  const last = lands.at(-1);
  return (
    <View role="main" style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 8, overflow: 'hidden' }}>
      <View style={{ width: '100%', maxWidth: MAX, marginHorizontal: 'auto', paddingHorizontal: gutter + 4, gap: 14, zIndex: 1 }}>
        <Bar badge={example} />
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Шукаємо поїздки"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(search.done * 100) }}
          style={{ gap: 10 }}
        >
          <T v="lead" color={c.ink}>
            Клек іде твоїми знімками
          </T>
          <T v="title" color={c.ink}>
            {`${capitalize(MONTHS[month - 1])} ${year}`}
          </T>
          <Thread done={search.done} width={inner} ink={c.ink} faint={c.line} />
        </View>
      </View>
      <View
        style={{
          flex: 1,
          width: cols * (patch + SIDE + GAP) - GAP,
          marginHorizontal: 'auto',
          paddingTop: 20,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignContent: 'flex-start',
          gap: GAP,
          zIndex: 1,
        }}
      >
        {lands.map((code) => (
          <Falling key={code} code={code} size={patch} ink={c.ink} />
        ))}
      </View>
      {/* Для VoiceOver: нову країну чути, щойно вона знайшлась. */}
      <View accessibilityLiveRegion="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
        <T>{last ? country(last).name : ''}</T>
      </View>
      <Road
        width={width}
        colors={scene}
        walking={search.done < 1}
        mood={search.done < 1 ? 'ok' : 'happy'}
        cheer={lands.length}
        size={height < 720 ? 92 : 124}
        land={height < 720 ? 92 : 150}
      />
      <View
        style={{ backgroundColor: scene.road, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: Math.max(insets.bottom, 16) + 4 }}
      >
        <View style={{ width: '100%', maxWidth: MAX, marginHorizontal: 'auto' }}>
          <Button on={c} kind="secondary" label="Досить, покажи знайдене" onPress={search.stop} />
        </View>
      </View>
    </View>
  );
}

type Edits = Record<string, { on?: boolean; dates?: Span }>;

function Result({
  search,
  data,
  me,
  show,
  example,
  today,
}: {
  search: Search;
  data: Pick<ReturnType<typeof demoData>, 'trips' | 'travelers'>;
  me: ReturnType<typeof useActive>;
  show: boolean;
  example: boolean;
  today: number;
}) {
  const theme = useTheme();
  const plus = usePlus();
  const { width, height } = useWindowDimensions();
  const { gutter } = useLayout();
  const [edits, setEdits] = useState<Edits>({});
  const [who, setWho] = useState<string[]>([me.id]);
  const { found, known, shots } = useMemo(
    () => findTrips(search.shots, { trips: data.trips, me, today, since: SINCE[search.depth](today) }),
    [search.shots, search.depth, data.trips, me, today],
  );
  const patch = (id: string, next: Edits[string]) => setEdits((all) => ({ ...all, [id]: { ...all[id], ...next } }));
  // Непевне саме не пришивається: біля кордону мапа може помилитись, а проїзд без днів нічого не змінить.
  const chosen = (f: Found) => edits[f.id]?.on ?? !(f.edge || (f.transit && countedDays(f.country, me, f) === 0));
  const picks = found.filter(chosen).map((f) => ({ ...f, ...edits[f.id]?.dates }));
  const before = overview(data.trips, me, today, today);
  let made = 0;
  const after = overview(addFound({ ...emptyData(), ...data }, picks, who, today, () => `new${made++}`).trips, me, today, today);

  if (found.length === 0) return <Nothing search={search} known={known} shots={shots} example={example} />;

  const c = theme.field[after.state];
  const small = height < 720;
  const news = found.filter((f) => f.tripId === null).length;
  const fixes = found.length - news;
  const wrong = plural(fixes, 'неточну дату', 'неточні дати', 'неточних дат');
  const what =
    news === 0 ? [wrong] : [plural(news, 'нову поїздку', 'нові поїздки', 'нових поїздок'), ...(fixes ? [`і ${fixes} ${wrong}`] : [])];
  const inner = Math.min(width - gutter * 2, MAX - gutter * 2);

  const write = (list: readonly Found[], text: string) => {
    const was = pickData(useStore.getState());
    useStore.getState().restore(addFound(was, list, who, today, newId));
    haptic.sew();
    showToast(text, () => useStore.getState().restore(was));
  };
  const all = () => {
    if (picks.length === 0) return setEdits((was) => Object.fromEntries(found.map((f) => [f.id, { ...was[f.id], on: true }])));
    if (!plus) return router.push('/plus?from=photos');
    write(picks, `Пришито ${trips(picks.length)}`);
    router.dismissTo('/passport');
  };
  const alone = (f: Found) => {
    const picked = { ...f, ...edits[f.id]?.dates };
    if (show) return byHand();
    if (f.tripId !== null) return write([picked], `Дати поїздки ${country(f.country).to} виправлено`);
    useStore
      .getState()
      .keepDraft('trip', { country: f.country, who, start: toISO(picked.start), end: f.open ? null : toISO(picked.end), open: f.open });
    router.push('/trip?from=photos');
  };

  return (
    <Frame
      verdict={after.state}
      badge={example}
      top={
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={`Клек знайшов ${news || fixes} ${what.join(' ')}`}
          style={{ gap: 10, paddingRight: 92 }}
        >
          <T v="lead" color={c.ink}>
            Клек знайшов
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Stitched colors={theme.scene[after.state]} width={160} height={small ? 78 : 100} sew>
              {news || fixes}
            </Stitched>
            <View style={{ flex: 1 }}>
              {what.map((line) => (
                <T key={line} v="lead" color={c.ink}>
                  {line}
                </T>
              ))}
            </View>
          </View>
        </View>
      }
      picture={
        <Road
          bare
          dip={32}
          width={width}
          colors={theme.scene[after.state]}
          land={small ? 92 : 104}
          size={small ? 104 : 124}
          mood={after.state === 'stop' ? 'worry' : 'happy'}
          cheer={picks.length}
          place={width > 700 ? 0.62 : 0.82}
        />
      }
      footer={
        <>
          {!plus && picks.length > 0 && !show && (
            <T v="small" color={theme.sub} center style={{ paddingBottom: 8 }}>
              Усе одразу додає «Їду Плюс». По одній безкоштовно.
            </T>
          )}
          {show ? (
            <Button icon="plus" label="Додати свою поїздку" onPress={byHand} />
          ) : (
            <Button
              icon={picks.length === 0 ? undefined : plus ? 'needle' : 'lock-simple-fill'}
              label={picks.length === 0 ? 'Вибрати всі' : `Пришити ${trips(picks.length)}`}
              feel={picks.length > 0 && plus ? false : 'tap'}
              onPress={all}
            />
          )}
        </>
      }
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name={after.state === 'go' ? 'check-circle-fill' : 'warning-circle-fill'} size={22} color={theme.text[after.state]} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="strong" accessibilityLiveRegion="polite">
            {`${picks.length ? 'Якщо пришити вибране' : 'Без цих поїздок'}: ${sayShort(after)}`}
          </T>
          {sayShort(before) !== sayShort(after) && (
            <T v="small" color={theme.sub}>
              {`Зараз у застосунку: ${sayShort(before)}`}
            </T>
          )}
        </View>
      </View>
      {search.limited && <Limited search={search} />}
      {data.travelers.length > 1 && (
        <Field label="Хто їздив">
          <PeoplePicker people={[...data.travelers]} value={who} onChange={setWho} />
        </Field>
      )}
      {found.map((f) => (
        <StayCard
          key={f.id}
          found={f}
          dates={edits[f.id]?.dates ?? f}
          on={chosen(f)}
          me={me}
          today={today}
          width={inner}
          onToggle={() => patch(f.id, { on: !chosen(f) })}
          onDates={(dates) => patch(f.id, { dates })}
          onAlone={() => alone(f)}
        />
      ))}
      <T v="small" color={theme.sub}>
        {`${known ? `Ще ${trips(known)} зі знімків уже записано. ` : ''}Фото, яке прислали, теж може мати чуже місце: перевір, чи все це справді твоє.`}
      </T>
    </Frame>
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

function Nothing({ search, known, shots, example }: { search: Search; known: number; shots: number; example: boolean }) {
  const [title, text, mood]: [string, string, Mood] = known
    ? [
        'Усе вже записано',
        search.limited ? 'Вибрані знімки збіглися з твоїми поїздками.' : 'Знімки збіглися з твоїми поїздками, жодної не пропущено.',
        'happy',
      ]
    : shots
      ? ['Поїздок не видно', 'За цей час усі знімки з місцем зроблено вдома.', 'ok']
      : ['Знімків із місцем немає', 'Може, для Камери вимкнено геолокацію або знімки лежать на іншому телефоні.', 'worry'];
  const deeper = search.depth === 'count';
  return (
    <Message
      badge={example}
      mood={mood}
      title={title}
      text={text}
      footer={
        <>
          {deeper ? (
            <Button icon="magnifying-glass" label="Пошукати за 3 роки" onPress={() => void search.start('europe')} />
          ) : (
            <Button icon="plus" label="Додати вручну" onPress={byHand} />
          )}
          {deeper ? (
            <Button kind="plain" label="Додати вручну" onPress={byHand} />
          ) : (
            <Button kind="plain" label="Повернутись" onPress={leave} />
          )}
        </>
      }
    >
      {search.limited ? <Limited search={search} /> : null}
    </Message>
  );
}

function Message({
  mood,
  title,
  text,
  badge,
  children,
  footer,
}: {
  mood: Mood;
  title: string;
  text: string;
  badge?: boolean;
  children?: ReactNode;
  footer: ReactNode;
}) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const c = theme.field.go;
  return (
    <Frame
      sky
      badge={badge}
      top={
        <View style={{ gap: 8 }}>
          <T v="title" color={c.ink}>
            {title}
          </T>
          <T v="lead" color={c.ink}>
            {text}
          </T>
        </View>
      }
      picture={
        <View style={{ marginTop: 16 }}>
          <Road
            width={width}
            colors={theme.scene.go}
            land={height < 720 ? 136 : undefined}
            size={height < 720 ? 132 : 176}
            mood={mood}
            cheer={mood === 'happy' ? 1 : 0}
            place={width > 700 ? 0.5 : 0.36}
          />
        </View>
      }
      footer={footer}
    >
      {children}
    </Frame>
  );
}
