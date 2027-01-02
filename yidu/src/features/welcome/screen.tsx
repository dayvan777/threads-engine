import { type ReactNode, useEffect, useState } from 'react';
import { type GestureResponderEvent, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LAND, sunRise } from '@/art/scene';
import { Amount } from '@/components/amount';
import { Brow, useSky } from '@/components/brow';
import { Button, Chip, Chips, IconButton } from '@/components/button';
import { Calendar } from '@/components/calendar';
import { Card, List, Row, Section } from '@/components/card';
import { Dash } from '@/components/dash';
import { Equation } from '@/components/equation';
import { useFlood } from '@/components/flood';
import { Form, useForm } from '@/components/form';
import { Icon } from '@/components/icon';
import { CountryPatch } from '@/components/land';
import { Logo, logoHeight } from '@/components/logo';
import { CountryPicker } from '@/components/pickers';
import { Press } from '@/components/press';
import { Node } from '@/components/rail';
import { Rushnyk } from '@/components/rushnyk';
import { Says } from '@/components/says';
import { Scene, ZIGZAG, Zigzag } from '@/components/scene';
import { FormScroll } from '@/components/scroll';
import { Stitched } from '@/components/stitched';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { country, type CountryCode } from '@/data/countries';
import { REGIONS, type StyleId, styleOf } from '@/data/embroidery';
import { emptyData } from '@/domain/changes';
import { passportOf } from '@/domain/passport';
import { FIRST, regionStyles } from '@/domain/plus';
import { addFound } from '@/domain/stays';
import { KindCards, PermitFields } from '@/features/family/status';
import { type Target, trips as tripsWord } from '@/features/found/target';
import { rowOf } from '@/features/passport/cloth';
import { PhotosFlow } from '@/features/photos/screen';
import { useSearch } from '@/features/photos/use-search';
import { Preview } from '@/features/rushnyk/picker';
import { TimelineFlow } from '@/features/timeline/screen';
import { sayAnswer } from '@/domain/say';
import { LIMIT, WINDOW } from '@/domain/schengen';
import { overview, type Status, tally, type Traveler, type Trip, tripEnd, tripStart, WARN_AT } from '@/domain/travel';
import { type Day, toISO } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { dateRange, dateSpan, dayMonth, days, plural } from '@/lib/uk';
import { demoData } from '@/state/demo';
import { useDraft } from '@/state/drafts';
import { useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { HIT, radius, time, useLayout, useTheme } from '@/theme';
import { FindCard, FindMore } from './find';

type Step = 'hello' | 'status' | 'trips' | 'kin' | 'answer';

/** Патерн: покрокова форма. Від першого дотику до власного числа: три питання, без реєстрації. */
export function WelcomeScreen() {
  const theme = useTheme();
  const today = useToday();
  const start = useStore((s) => s.start);
  const [step, setStep] = useState<Step>('hello');
  const [first] = useState(newId);
  const [kin, setKin] = useState<Kin>({ region: null, embroidery: FIRST });
  // Поїздки згадують довго, тож уже введене чекає, навіть якщо застосунок закрили посеред знайомства.
  const { value, patch } = useDraft('welcome', { id: first, status: { kind: 'visaFree' }, trips: [] });
  const { id, status, trips } = value;
  const me: Traveler = { id, name: 'Я', child: false, status, passport: {} };
  const { layer, flood } = useFlood();
  const photos = useSearch(today, null);
  const [maps, setMaps] = useState(false);
  /** Скільки поїздок принесла остання розвідка. */
  const [found, setFound] = useState(0);
  const back = () => {
    photos.reset();
    setMaps(false);
  };
  /** Знайдене лягає в чернетку цього кроку: до «Рушаймо!» нічого ще не записано. */
  const target: Target = {
    me,
    travelers: [me],
    trips,
    first: true,
    add(picks) {
      patch({ trips: addFound({ ...emptyData(), travelers: [me], trips }, picks, [id], today, newId).trips });
      haptic.sew();
      setFound(picks.length);
      back();
    },
    go(origin) {
      back();
      if (origin === 'timeline') setMaps(true);
      else void photos.start();
    },
    byHand: back,
    leave: back,
  };
  const begin = () => {
    const data = emptyData();
    start({ ...data, travelers: [me], activeId: id, trips, settings: { ...data.settings, ...kin } });
  };

  if (photos.stage !== 'start') return <PhotosFlow search={photos} target={target} example={false} />;
  if (maps) return <TimelineFlow target={target} />;
  return (
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper }}>
      {step === 'hello' && (
        <Hello onStart={(e) => flood(theme.patch.yellow.face, e, () => setStep('status'))} onDemo={() => start(demoData(today))} />
      )}
      {step === 'status' && (
        <StatusStep
          value={status}
          onChange={(next) => patch({ status: next })}
          onBack={() => setStep('hello')}
          onDone={() => setStep('trips')}
        />
      )}
      {step === 'trips' && (
        <TripsStep
          me={me}
          trips={trips}
          found={found}
          onFind={target.go}
          onChange={(next) => {
            setFound(0);
            patch({ trips: next });
          }}
          today={today}
          onBack={() => setStep('status')}
          onDone={() => setStep('kin')}
        />
      )}
      {step === 'kin' && <KinStep value={kin} onChange={setKin} onBack={() => setStep('trips')} onDone={() => setStep('answer')} />}
      {step === 'answer' && (
        <Answer
          me={me}
          trips={trips}
          kin={kin}
          today={today}
          onDone={(e) => flood(theme.patch.yellow.face, e, begin)}
          onBack={() => setStep('kin')}
        />
      )}
      {layer}
    </View>
  );
}

/** Скільки Клек летить і шиє назву. */
const FLIGHT = 1700;
const KLEK = 118;

/** Клек прилітає, на льоту зшиває назву і сідає на дорогу. */
function Hello({ onStart, onDemo }: { onStart: (event?: GestureResponderEvent) => void; onDemo: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const calm = useReducedMotion();
  const { width: full } = useWindowDimensions();
  const { height, gutter, content, low } = useLayout();
  const c = theme.field.go;
  const scene = theme.scene.go;
  // Невисоке вікно: усе тісніше, щоб обидві кнопки лишились на екрані.
  const tight = low || height < 720;
  const logo = Math.min(content * 0.86, 460, height * (tight ? 0.33 : 0.42));
  const [landed, setLanded] = useState(calm);
  const t = useSharedValue(calm ? 1 : 0);
  const parked = useSharedValue(180);
  useEffect(() => {
    if (calm) return;
    t.set(withDelay(80, withTiming(1, { duration: FLIGHT, easing: Easing.inOut(Easing.quad) })));
    const timer = setTimeout(() => {
      setLanded(true);
      haptic.stamp();
    }, FLIGHT + 80);
    return () => clearTimeout(timer);
  }, [calm, t]);

  const klek = storkSize(KLEK);
  const seat = full * 0.47 - klek.feet;
  const top = insets.top + (tight ? 14 : Math.max(32, height * 0.07));
  // Летить уздовж назви, а в кінці круто сідає на дорогу.
  const flight = useAnimatedStyle(() => {
    const p = t.get();
    const x = -klek.width + (seat + klek.width) * Math.min(1, p * 1.12);
    const up = (1 - p ** 3) * -(height * 0.46);
    return { transform: [{ translateX: x }, { translateY: up + Math.sin(p * 14) * 5 * (1 - p) }, { rotate: `${(1 - p) * -10}deg` }] };
  });
  const sewn = useAnimatedStyle(() => ({ width: Math.max(0, Math.min(1, (t.get() - 0.14) / 0.6)) * (logo + 4) }));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flexGrow: 1, paddingTop: top }}>
          <View style={{ alignItems: 'center', gap: tight ? 8 : 20, paddingHorizontal: gutter + 4 }}>
            <View accessible accessibilityRole="header" accessibilityLabel="Їду" style={{ width: logo, height: logoHeight(logo) }}>
              <Animated.View style={[{ overflow: 'hidden' }, sewn]}>
                <Logo width={logo} />
              </Animated.View>
            </View>
            <T v={low ? 'h2' : 'h1'} center color={c.ink} style={{ maxWidth: low ? 800 : full >= 700 ? 560 : 380 }}>
              Скільки ще можна бути в Європі, і чи можна їхати
            </T>
          </View>
        </View>
        <View style={{ height: LAND }}>
          <Scene colors={scene} width={full} x={parked} />
          <Animated.View style={[{ position: 'absolute', left: 0, bottom: klek.ground - klek.height - 6, marginLeft: 0 }, flight]}>
            <Stork size={KLEK} fly={!landed} mood={landed ? 'happy' : 'ok'} cheer={landed && !calm ? 1 : 0} />
          </Animated.View>
        </View>
        <View
          style={{
            backgroundColor: scene.road,
            paddingTop: 18,
            paddingHorizontal: gutter + 4,
            paddingBottom: Math.max(insets.bottom, 20),
            alignItems: 'center',
          }}
        >
          <Dash color={scene.onRoad} opacity={0.4} width={3} dash={[16, 11]} style={{ position: 'absolute', left: 0, right: 0, top: 8 }} />
          <View style={{ width: '100%', maxWidth: 480, gap: 4, marginTop: 10 }}>
            <Button kind="go" label="Порахувати мої дні" onPress={onStart} />
            <Button kind="plain" on={{ ...c, ink: scene.onRoad }} label="Спробувати з прикладом" onPress={onDemo} />
            <T v="small" center color={theme.patch.navy.ink} style={{ opacity: 0.86 }}>
              Без реєстрації. Ділитись даними чи ні, вирішуєш ти
            </T>
          </View>
        </View>
      </ScrollView>
      <Brow sky={c} />
    </View>
  );
}

type FrameProps = {
  title: string;
  /** Що каже Клек: питання або що робити зараз. */
  says: string;
  /** Щоразу, як число міняється, Клек підстрибує. */
  cheer?: number;
  /** Який це крок із трьох. */
  step: number;
  children: ReactNode;
  footer: ReactNode;
  onBack: () => void;
  /** Навпроти стрілки «Назад». */
  aside?: ReactNode;
};

const STEPS = 3;

/** Нитка знайомства: пройдені кроки пришито, далі голка чекає. */
function Thread({ step }: { step: number }) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Крок ${step} з ${STEPS}`}
      style={{ flex: 1, maxWidth: 150, height: HIT, flexDirection: 'row', alignItems: 'center' }}
    >
      {Array.from({ length: STEPS }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', flex: i ? 1 : undefined }}>
          {i > 0 && (
            <Dash
              round
              color={i < step ? theme.patch.blue.face : theme.faint}
              opacity={i < step ? 1 : 0.5}
              width={3}
              dash={[5, 6]}
              style={{ flex: 1, marginHorizontal: 4 }}
            />
          )}
          {i < step ? (
            <Node state="go" main={i === step - 1} />
          ) : (
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: radius.full,
                borderWidth: 1.8,
                borderStyle: 'dashed',
                borderColor: theme.faint,
              }}
            />
          )}
        </View>
      ))}
    </View>
  );
}

function Frame({ title, says, cheer, step, children, footer, onBack, aside }: FrameProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Телефон боком: закріплена кнопка забрала б чверть екрана, тож вона їде разом із вмістом.
  const { gutter, low } = useLayout();
  return (
    <View style={{ flex: 1 }}>
      <Weave />
      <FormScroll top={insets.top} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32, paddingHorizontal: gutter }}>
        <View style={{ width: '100%', maxWidth: 560, marginHorizontal: 'auto', gap: 24 }}>
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <IconButton icon="arrow-left" label="Назад" onPress={onBack} />
              <Thread step={step} />
              <View style={{ minWidth: HIT, alignItems: 'flex-end' }}>{aside}</View>
            </View>
            <T v="title">{title}</T>
            <Says live cheer={cheer}>
              {says}
            </Says>
          </View>
          {children}
          {low && footer}
        </View>
      </FormScroll>
      {!low && (
        <View
          style={{
            paddingHorizontal: gutter,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 16),
            borderTopWidth: 1.5,
            borderTopColor: theme.line,
            backgroundColor: theme.paper,
          }}
        >
          <View style={{ width: '100%', maxWidth: 560, marginHorizontal: 'auto' }}>{footer}</View>
        </View>
      )}
      <Brow />
    </View>
  );
}

type StatusProps = { value: Status; onChange: (status: Status) => void; onBack: () => void; onDone: () => void };

function StatusStep({ value, onChange, onBack, onDone }: StatusProps) {
  const fields = useForm();
  return (
    <Frame
      step={1}
      title="Твоя підстава"
      says="На якій підставі ти в Європі? Від цього залежить, які дні рахувати."
      onBack={onBack}
      footer={<Button label="Додати поїздки" onPress={() => fields.valid() && onDone()} />}
    >
      <KindCards value={value} onChange={onChange} />
      {value.kind !== 'visaFree' && (
        <Form form={fields}>
          <PermitFields value={value} onChange={onChange} />
        </Form>
      )}
    </Frame>
  );
}

type TripsProps = {
  me: Traveler;
  trips: Trip[];
  /** Скільки з них щойно знайшлось. */
  found: number;
  onFind: Target['go'];
  onChange: (trips: Trip[]) => void;
  today: Day;
  onBack: () => void;
  onDone: () => void;
};

/**
 * Поїздки знаходяться самі або людина ставить їх у календарі: країна, день в'їзду, день виїзду.
 * Що вже було, лежить згори, а поставлене щойно лягає під календар: він не рухається з місця, скільки б їх не додали.
 */
function TripsStep({ me, trips, found, onFind, onChange, today, onBack, onDone }: TripsProps) {
  const theme = useTheme();
  const [code, setCode] = useState<CountryCode>('PL');
  const [start, setStart] = useState<Day | null>(null);
  const [early] = useState(() => new Set(trips.map((t) => t.id)));
  const ready = trips.filter((t) => early.has(t.id)).sort((a, b) => tripStart(b) - tripStart(a));
  const { used } = overview(trips, me, today, today);

  const add = (from: Day, to: Day | null) => {
    haptic.stamp();
    onChange([...trips, { id: newId(), travelerIds: [me.id], country: code, start: toISO(from), end: to === null ? null : toISO(to) }]);
    setStart(null);
  };
  const been = trips.map((t) => ({
    id: t.id,
    start: tripStart(t),
    end: tripEnd(t, today),
    name: country(t.country).name,
    code: t.country,
  }));

  const says = found
    ? `Додано ${tripsWord(found)}. Усе\u00a0правильно?`
    : ready.length
      ? 'Ось твої поїздки. Усе\u00a0правильно?'
      : 'Можна не згадувати: пошукаю\u00a0сам';
  const remove = (trip: Trip) => onChange(trips.filter((t) => t.id !== trip.id));
  return (
    <Frame
      step={2}
      title="Поїздки за 180 днів"
      says={says}
      cheer={trips.length}
      onBack={onBack}
      aside={
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`Використано ${used} з ${LIMIT} днів`}>
          <Amount>{`${used} з ${LIMIT}`}</Amount>
        </View>
      }
      footer={
        start === null ? (
          <Button
            kind={trips.length ? 'primary' : 'secondary'}
            label={trips.length ? 'Вибрати вишивку' : 'Поїздок не було'}
            onPress={onDone}
          />
        ) : (
          <Button kind="secondary" label="Виїзду ще не було, я там" onPress={() => add(start, null)} />
        )
      }
    >
      {ready.length ? <TripList trips={ready} today={today} onRemove={remove} /> : <FindCard onFind={onFind} />}
      <Section title={ready.length ? 'Бракує якоїсь?' : 'Або познач у календарі'}>
        <View style={{ gap: 16 }}>
          {ready.length > 0 && <FindMore onFind={onFind} />}
          <View style={{ minHeight: HIT, marginVertical: -8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T accessibilityLiveRegion="polite" style={{ flex: 1 }}>
              {start === null ? "Вибери країну й день в'їзду" : 'Тепер день виїзду'}
            </T>
            {start !== null && (
              <Press
                onPress={() => setStart(null)}
                feel="tick"
                accessibilityLabel={`Скинути день в'їзду, ${dayMonth(start)}`}
                style={{
                  height: HIT,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingLeft: 14,
                  paddingRight: 10,
                  borderRadius: radius.full,
                  backgroundColor: theme.fillStrong,
                }}
              >
                <T v="smallStrong">{`з ${dayMonth(start)}`}</T>
                <Icon name="x" size={16} />
              </Press>
            )}
          </View>
          <CountryPicker row schengen value={code} onChange={setCode} />
          <Card pad={12}>
            <Calendar
              value={{ start, end: null }}
              onPick={(day) => (start === null || day < start ? setStart(day) : add(start, day))}
              today={today}
              trips={been}
              min={today - WINDOW + 1}
              max={today}
            />
          </Card>
          <TripList trips={trips.filter((t) => !early.has(t.id))} today={today} onRemove={remove} />
        </View>
      </Section>
    </Frame>
  );
}

function TripList({ trips, today, onRemove }: { trips: Trip[]; today: Day; onRemove: (trip: Trip) => void }) {
  if (trips.length === 0) return null;
  return (
    <List>
      {trips.map((t) => (
        <Row
          key={t.id}
          lead={<CountryPatch code={t.country} size={40} />}
          title={country(t.country).name}
          subtitle={`${dateRange(tripStart(t), tripEnd(t, today))}, ${t.end === null ? 'ще там' : days(tripEnd(t, today) - tripStart(t) + 1)}`}
          trail={
            <IconButton
              kind="ghost"
              icon="x"
              label={`Прибрати поїздку ${country(t.country).to}`}
              iconSize={18}
              onPress={() => onRemove(t)}
            />
          }
        />
      ))}
    </List>
  );
}

export type Kin = { region: string | null; embroidery: StyleId };

/** «Звідки твій рід?» Один дотик, і рушник поїздок стає своїм. */
function KinStep({
  value,
  onChange,
  onBack,
  onDone,
}: {
  value: Kin;
  onChange: (kin: Kin) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const theme = useTheme();
  const style = styleOf(value.embroidery);
  const own = regionStyles(value.region);
  const choose = (name: string) => {
    haptic.tick();
    onChange({ region: name, embroidery: regionStyles(name)[0] ?? value.embroidery });
  };
  return (
    <Frame
      step={3}
      title="Звідки твій рід?"
      says="Кожна поїздка лягає смугою на твій рушник. Вишию її візерунком твого краю."
      cheer={value.region ? REGIONS.findIndex((r) => r.name === value.region) + 1 : 0}
      onBack={onBack}
      footer={
        <Button
          label={value.region ? 'Показати, скільки лишилось' : 'Пропустити'}
          kind={value.region ? 'primary' : 'secondary'}
          onPress={onDone}
        />
      }
    >
      <View style={{ gap: 8 }}>
        <Preview style={style} />
        <T v="small" color={theme.sub} accessibilityLiveRegion="polite">
          {value.region && !own.length
            ? 'Орьнек, орнамент кримських татар, має малювати кримськотатарський художник. Ми його шукаємо, а поки відкрили тобі всі вишивки.'
            : style.label}
        </T>
      </View>
      <Chips label="Край">
        {REGIONS.map((r) => (
          <Chip key={r.name} label={r.name} selected={r.name === value.region} onPress={() => choose(r.name)} />
        ))}
      </Chips>
    </Frame>
  );
}

/** Скільки поїздок розписати під числом: решту згортаємо в один рядок. */
const ROWS = 3;

/** Число сповзає від 90 до відповіді: видно, що сталось із лімітом. */
function useRoll(to: number | null) {
  const still = useReducedMotion();
  const [n, setN] = useState(still || to === null ? to : LIMIT);
  useEffect(() => {
    if (still || to === null || to === LIMIT) return;
    let frame = 0;
    let began = 0;
    const step = (at: number) => {
      began ||= at;
      const p = Math.min(1, Math.max(0, (at - began - 300) / 900));
      setN(Math.round(LIMIT + (to - LIMIT) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
      else haptic.success();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [still, to]);
  return n;
}

type AnswerProps = {
  me: Traveler;
  trips: Trip[];
  kin: Kin;
  today: Day;
  onDone: (event?: GestureResponderEvent) => void;
  onBack: () => void;
};

function Answer({ me, trips, kin, today, onDone, onBack }: AnswerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: full } = useWindowDimensions();
  const { height, gutter, content, low } = useLayout();
  const o = overview(trips, me, today, today);
  const { rows, used, back, left } = tally(trips, me, today, today);
  const { headline, number, line } = sayAnswer(o, today, today);
  const rolling = useRoll(o.until === null ? null : number);
  const state = o.until !== null && rolling !== null && rolling > WARN_AT ? 'go' : o.state;
  const c = theme.field[state];
  const scene = theme.scene[state];
  const parked = useSharedValue(420);
  const room = Math.min(content - 8, 560);
  const settled = rolling === null || rolling === number;
  const view = passportOf(trips, me, today);
  const shown = rows.length > ROWS + 1 ? rows.slice(-ROWS) : rows;
  const rest = rows.slice(0, rows.length - shown.length);
  const klek = storkSize(96);
  const sky = useSky();
  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <ScrollView onScroll={sky.onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 32 }}>
        <Animated.View
          onLayout={sky.onLayout}
          style={{
            backgroundColor: c.bg,
            paddingTop: insets.top + 8,
            transitionProperty: 'backgroundColor',
            transitionDuration: time.slow,
          }}
        >
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: '100%', height: 600, backgroundColor: c.bg }} />
          <View style={{ width: '100%', maxWidth: 568, marginHorizontal: 'auto', paddingHorizontal: gutter + 4, gap: 14, zIndex: 1 }}>
            <IconButton icon="arrow-left" label="Назад" on={c} onPress={onBack} style={{ marginLeft: -4, alignSelf: 'flex-start' }} />
            <View accessible accessibilityRole="header" accessibilityLabel={`${headline} ${number} ${line}`} style={{ gap: 14 }}>
              <T v="lead" color={c.ink}>
                {headline}
              </T>
              <Stitched colors={scene} width={room} height={height * (low ? 0.3 : 0.18)}>
                {rolling ?? number}
              </Stitched>
              <T v="lead" color={c.ink}>
                {line}
              </T>
            </View>
          </View>
          <View style={{ height: 158 }}>
            <Scene colors={scene} width={full} x={parked} sun={sunRise(rolling ?? 0)} />
            <View style={{ position: 'absolute', left: full * 0.36, bottom: klek.ground - klek.height - 6 }}>
              <Stork size={96} mood={settled ? (state === 'go' ? 'happy' : 'worry') : 'wow'} cheer={settled ? 1 : 0} />
            </View>
          </View>
          <View style={{ height: 18, backgroundColor: scene.road }} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
            <Zigzag color={scene.road} width={full} />
          </View>
        </Animated.View>
        <View
          style={{ width: '100%', maxWidth: 568, marginHorizontal: 'auto', paddingHorizontal: gutter, paddingTop: ZIGZAG + 24, gap: 24 }}
        >
          {rows.length > 0 && (
            <Card style={{ gap: 16 }}>
              {left !== null && <Equation used={used} back={back} left={left} state={o.state} />}
              <View style={{ gap: 6 }}>
                {rest.length > 0 && (
                  <Line
                    title={`Ще ${rest.length} ${plural(rest.length, 'поїздка', 'поїздки', 'поїздок')} до того`}
                    value={days(rest.reduce((sum, r) => sum + r.days, 0))}
                  />
                )}
                {shown.map(({ trip, days: n, counts }) => (
                  <Line
                    key={trip.id}
                    title={`${country(trip.country).name}, ${trip.end === null ? `з ${dayMonth(tripStart(trip))}` : dateSpan(tripStart(trip), tripEnd(trip, today))}`}
                    value={!counts ? 'не рахуються' : n === 0 ? 'уже враховано' : days(n)}
                  />
                ))}
              </View>
            </Card>
          )}
          {view.sewn.length > 0 && (
            <Section title="Твій рушник">
              <Rushnyk
                rows={view.sewn.slice(0, ROWS).map(rowOf)}
                style={styleOf(kin.embroidery)}
                width={Math.min(full - gutter * 2, 568 - gutter * 2)}
                sew
              />
            </Section>
          )}
          <Says mood="talk">Небо завжди відповідає: синє можна, бурштинове обережно, червоне стоп.</Says>
        </View>
      </ScrollView>
      <View
        style={{
          paddingHorizontal: gutter,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 16),
          borderTopWidth: 1.5,
          borderTopColor: theme.line,
          backgroundColor: theme.paper,
        }}
      >
        <View style={{ width: '100%', maxWidth: 560, marginHorizontal: 'auto' }}>
          <Button kind="go" label="Рушаймо!" onPress={onDone} />
        </View>
      </View>
      <Brow sky={sky.over && c} />
    </View>
  );
}

function Line({ title, value }: { title: string; value: string }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`${title}: ${value}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
      <T v="small" color={theme.sub} style={{ flexShrink: 1 }}>
        {title}
      </T>
      <T v="smallStrong">{value}</T>
    </View>
  );
}
