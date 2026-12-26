import { type ReactNode, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Amount } from '@/components/amount';
import { Barcode } from '@/components/barcode';
import { Button, IconButton } from '@/components/button';
import { Calendar } from '@/components/calendar';
import { Card, List, Row } from '@/components/card';
import { Equation } from '@/components/equation';
import { Figure } from '@/components/figure';
import { Form, useForm } from '@/components/form';
import { Icon } from '@/components/icon';
import { CountryPicker } from '@/components/pickers';
import { Press } from '@/components/press';
import { FormScroll } from '@/components/scroll';
import { T } from '@/components/text';
import { country, type CountryCode } from '@/data/countries';
import { emptyData } from '@/domain/changes';
import { PermitFields, useStatusKind } from '@/features/family/status';
import { sayAnswer } from '@/domain/say';
import { LIMIT, WINDOW } from '@/domain/schengen';
import { countedStays, overview, type Status, tally, type Traveler, type Trip, tripEnd, tripStart, WARN_AT } from '@/domain/travel';
import { type Day, toISO } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { dateRange, dateSpan, dayMonth, days, plural } from '@/lib/uk';
import { demoData } from '@/state/demo';
import { useDraft } from '@/state/drafts';
import { useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { type FieldColors, HIT, radius, time, useLayout, useTheme } from '@/theme';
import { appear } from '@/theme/motion';

type Step = 'hello' | 'status' | 'trips' | 'answer';

/** Патерн: покрокова форма. Від першого дотику до власного числа: два питання, без реєстрації. */
export function WelcomeScreen() {
  const theme = useTheme();
  const today = useToday();
  const start = useStore((s) => s.start);
  const [step, setStep] = useState<Step>('hello');
  const [first] = useState(newId);
  // Поїздки згадують довго, тож уже введене чекає, навіть якщо застосунок закрили посеред знайомства.
  const { value, patch } = useDraft('welcome', { id: first, status: { kind: 'visaFree' }, trips: [] });
  const { id, status, trips } = value;
  const me: Traveler = { id, name: 'Я', child: false, status, passport: {} };

  return (
    <View role="main" style={{ flex: 1, backgroundColor: theme.paper }}>
      {step === 'hello' && <Hello onStart={() => setStep('status')} onDemo={() => start(demoData(today))} />}
      {step === 'status' && <StatusStep value={status} onChange={(next) => patch({ status: next })} onBack={() => setStep('hello')} onDone={() => setStep('trips')} />}
      {step === 'trips' && (
        <TripsStep me={me} trips={trips} onChange={(next) => patch({ trips: next })} today={today} onBack={() => setStep('status')} onDone={() => setStep('answer')} />
      )}
      {step === 'answer' && (
        <Answer me={me} trips={trips} today={today} onDone={() => start({ ...emptyData(), travelers: [me], activeId: id, trips })} onBack={() => setStep('trips')} />
      )}
    </View>
  );
}

function Hello({ onStart, onDemo }: { onStart: () => void; onDemo: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height, gutter, content } = useLayout();
  const room = Math.min(content - 8, 560);
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 24), paddingHorizontal: gutter + 4 }}>
      <Animated.View entering={appear} style={{ flex: 1, width: '100%', maxWidth: 560, marginHorizontal: 'auto', justifyContent: 'space-between', gap: 32 }}>
        <T v="h1" accessibilityRole="none">
          Їду
        </T>
        <View style={{ gap: 14 }}>
          <T v="lead">
            Без візи в Європі можна бути
          </T>
          <Figure width={room} height={height * 0.24}>
            90
          </Figure>
          <T v="lead">
            днів за будь-які 180
          </T>
          <View style={{ paddingTop: 14 }}>
            <Barcode
              stays={EXAMPLE}
              day={0}
              now={0}
              color={theme.ink}
              height={64}
              label="180 рисок, одна риска один день. Високі риски це дні в Шенгені"
            />
          </View>
        </View>
        <View style={{ gap: 20 }}>
          <T color={theme.sub}>
            {"«Їду» рахує дні кожному в родині, каже, чи можна їхати в ці дати, і показує, де краще перетнути кордон. Без реєстрації: усе лишається на телефоні."}
          </T>
          <View style={{ gap: 8 }}>
            <Button label="Порахувати мої дні" onPress={onStart} />
            <Button kind="plain" label="Спробувати з прикладом" onPress={onDemo} />
          </View>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const EXAMPLE = [
  { start: -168, end: -150 },
  { start: -121, end: -114 },
  { start: -92, end: -70 },
  { start: -41, end: -36 },
  { start: -12, end: -3 },
];

type FrameProps = {
  title: string;
  hint: string;
  children: ReactNode;
  footer: ReactNode;
  onBack: () => void;
  /** Навпроти стрілки «Назад». */
  aside?: ReactNode;
};

function Frame({ title, hint, children, footer, onBack, aside }: FrameProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Телефон боком: закріплена кнопка забрала б чверть екрана, тож вона їде разом із вмістом.
  const { gutter, low } = useLayout();
  return (
    <Animated.View entering={appear} style={{ flex: 1 }}>
      <FormScroll top={insets.top} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32, paddingHorizontal: gutter }}>
        <View style={{ width: '100%', maxWidth: 560, marginHorizontal: 'auto', gap: 24 }}>
          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <IconButton icon="arrow-left" label="Назад" onPress={onBack} />
              {aside}
            </View>
            <View style={{ gap: 4 }}>
              <T v="title">{title}</T>
              <T color={theme.sub}>{hint}</T>
            </View>
          </View>
          {children}
          {low && footer}
        </View>
      </FormScroll>
      {!low && (
        <View style={{ paddingHorizontal: gutter, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16), borderTopWidth: 1, borderTopColor: theme.line }}>
          <View style={{ width: '100%', maxWidth: 560, marginHorizontal: 'auto' }}>{footer}</View>
        </View>
      )}
    </Animated.View>
  );
}

const OPTIONS: { kind: Status['kind']; title: string; text: string }[] = [
  { kind: 'visaFree', title: 'Безвіз', text: 'Їжджу за біометричним паспортом. Дні рахуються в усьому Шенгені.' },
  { kind: 'protection', title: 'Тимчасовий захист', text: 'Є зараз або закінчився недавно. У країні захисту дні не рахуються.' },
  { kind: 'residence', title: 'Посвідка або віза D', text: 'Діє зараз або закінчилась недавно. У країні документа дні не рахуються.' },
];

type StatusProps = { value: Status; onChange: (status: Status) => void; onBack: () => void; onDone: () => void };

function StatusStep({ value, onChange, onBack, onDone }: StatusProps) {
  const theme = useTheme();
  const fields = useForm();
  const choose = useStatusKind(value, onChange);
  return (
    <Frame
      title="На якій підставі ти в Європі?"
      hint="Від цього залежить, які дні рахуються."
      onBack={onBack}
      footer={<Button label="Додати поїздки" onPress={() => fields.valid() && onDone()} />}
    >
      <View role="radiogroup" accessibilityLabel="Підстава для перебування" style={{ gap: 12 }}>
        {OPTIONS.map((o) => {
          const on = o.kind === value.kind;
          return (
            <Press
              key={o.kind}
              feel="tick"
              scale={0.985}
              accessibilityRole="radio"
              accessibilityLabel={`${o.title}. ${o.text}`}
              aria-checked={on}
              onPress={() => choose(o.kind)}
              style={{
                padding: 20,
                borderRadius: radius.xl,
                borderCurve: 'continuous',
                borderWidth: 2,
                borderColor: on ? theme.ink : 'transparent',
                backgroundColor: theme.card,
                flexDirection: 'row',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <T v="h2">{o.title}</T>
                <T color={theme.sub}>{o.text}</T>
              </View>
              <Icon name={on ? 'check-circle-fill' : 'circle-fill'} size={26} color={on ? theme.ink : theme.fillStrong} />
            </Press>
          );
        })}
      </View>
      {value.kind !== 'visaFree' && (
        <Form form={fields}>
          <PermitFields value={value} onChange={onChange} />
        </Form>
      )}
    </Frame>
  );
}

type TripsProps = { me: Traveler; trips: Trip[]; onChange: (trips: Trip[]) => void; today: Day; onBack: () => void; onDone: () => void };

/** Країна, день в'їзду, день виїзду, і так для кожної поїздки. Календар не рухається з місця, скільки б їх не додали. */
function TripsStep({ me, trips, onChange, today, onBack, onDone }: TripsProps) {
  const theme = useTheme();
  const { height } = useLayout();
  const [code, setCode] = useState<CountryCode>('PL');
  const [start, setStart] = useState<Day | null>(null);
  const stays = countedStays(trips, me, today);
  const { used } = overview(trips, me, today, today);

  const add = (from: Day, to: Day | null) => {
    haptic.stamp();
    onChange([...trips, { id: newId(), travelerIds: [me.id], country: code, start: toISO(from), end: to === null ? null : toISO(to) }]);
    setStart(null);
  };
  const been = trips.map((t) => ({ id: t.id, start: tripStart(t), end: tripEnd(t, today), name: country(t.country).name, code: t.country }));

  return (
    <Frame
      title="Поїздки за 180 днів"
      hint="Країни Шенгену. Дати можна буде виправити."
      onBack={onBack}
      aside={
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`Використано ${used} з ${LIMIT} днів`}>
          <Amount>{`${used} з ${LIMIT} днів`}</Amount>
        </View>
      }
      footer={
        start === null ? (
          <Button label={trips.length ? 'Показати, скільки лишилось' : 'Поїздок не було'} onPress={onDone} />
        ) : (
          <Button kind="secondary" label="Виїзду ще не було, я там" onPress={() => add(start, null)} />
        )
      }
    >
      <View style={{ gap: 16 }}>
        {height >= 760 && <Barcode stays={stays} day={today} now={today} color={theme.ink} height={44} label={`Використано ${used} з ${LIMIT} днів`} />}
        <CountryPicker row schengen value={code} onChange={setCode} />
        <View style={{ gap: 4 }}>
          {/* Висота рядка стала: інакше календар стрибав би під пальцем. */}
          <View style={{ height: HIT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T v="strong" accessibilityLiveRegion="polite">
              {start === null ? (trips.length ? "Ще поїздка: день в'їзду" : "Вибери день в'їзду") : 'Тепер день виїзду'}
            </T>
            {start !== null && (
              <Press
                onPress={() => setStart(null)}
                feel="tick"
                accessibilityLabel={`Скинути день в'їзду, ${dayMonth(start)}`}
                style={{ height: HIT, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16, paddingRight: 12, borderRadius: radius.full, backgroundColor: theme.fill }}
              >
                <T v="smallStrong">{`з ${dayMonth(start)}`}</T>
                <Icon name="x" size={16} />
              </Press>
            )}
          </View>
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
        </View>
        {trips.length > 0 && (
          <List>
            {trips.map((t) => (
              <Row
                key={t.id}
                title={country(t.country).name}
                subtitle={`${dateRange(tripStart(t), tripEnd(t, today))}, ${t.end === null ? 'ще там' : days(tripEnd(t, today) - tripStart(t) + 1)}`}
                trail={<IconButton icon="x" label={`Прибрати поїздку ${country(t.country).to}`} iconSize={18} onPress={() => onChange(trips.filter((x) => x.id !== t.id))} />}
              />
            ))}
          </List>
        )}
      </View>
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

function Answer({ me, trips, today, onDone, onBack }: { me: Traveler; trips: Trip[]; today: Day; onDone: () => void; onBack: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height, gutter, content } = useLayout();
  const o = overview(trips, me, today, today);
  const { rows, used, back, left } = tally(trips, me, today, today);
  const { headline, number, line } = sayAnswer(o, today, today);
  const rolling = useRoll(o.until === null ? null : number);
  const state = o.until !== null && rolling !== null && rolling > WARN_AT ? 'go' : o.state;
  const c = theme.field[state];
  const room = Math.min(content - 8, 560);
  const low = height < 760;
  const shown = rows.length > ROWS + 1 ? rows.slice(-ROWS) : rows;
  const rest = rows.slice(0, rows.length - shown.length);
  return (
    <Animated.View
      entering={appear}
      style={{ flex: 1, backgroundColor: c.bg, transitionProperty: 'backgroundColor', transitionDuration: time.slow }}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 24), paddingHorizontal: gutter + 4 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 560, marginHorizontal: 'auto', justifyContent: 'space-between', gap: 24 }}>
          <IconButton icon="arrow-left" label="Назад" color={c.ink} bg={c.chip} onPress={onBack} style={{ marginLeft: -4 }} />
          <View style={{ gap: 24 }}>
            <View accessible accessibilityRole="header" accessibilityLabel={`${headline} ${number} ${line}`} style={{ gap: 14 }}>
              <T v="lead" color={c.ink}>
                {headline}
              </T>
              <Figure color={c.ink} width={room} height={height * (low ? 0.2 : 0.24)}>
                {rolling ?? number}
              </Figure>
              <T v="lead" color={c.ink}>
                {line}
              </T>
            </View>
            {rows.length > 0 && (
              <View style={{ gap: 16 }}>
                <Barcode stays={countedStays(trips, me, today)} day={today} now={today} color={c.ink} height={low ? 40 : 52} label={`Використано ${used} з ${LIMIT} днів`} />
                {left !== null && <Equation used={used} back={back} left={left} state={o.state} on={c} />}
                <View style={{ gap: 4 }}>
                  {rest.length > 0 && (
                    <Line on={c} title={`Ще ${rest.length} ${plural(rest.length, 'поїздка', 'поїздки', 'поїздок')} до того`} value={days(rest.reduce((sum, r) => sum + r.days, 0))} />
                  )}
                  {shown.map(({ trip, days: n, counts }) => (
                    <Line
                      key={trip.id}
                      on={c}
                      title={`${country(trip.country).name}, ${trip.end === null ? `з ${dayMonth(tripStart(trip))}` : dateSpan(tripStart(trip), tripEnd(trip, today))}`}
                      value={!counts ? 'не рахуються' : n === 0 ? 'уже враховано' : days(n)}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
          <View style={{ gap: 16 }}>
            <T v="small" color={c.sub}>
              Колір екрана завжди відповідає: зелений можна, жовтий обережно, червоний стоп.
            </T>
            <Button on={c} label="Відкрити мій лічильник" onPress={onDone} />
          </View>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

function Line({ on, title, value }: { on: FieldColors; title: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${title}: ${value}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
      <T v="small" color={on.ink} style={{ flexShrink: 1 }}>
        {title}
      </T>
      <T v="smallStrong" color={on.ink}>
        {value}
      </T>
    </View>
  );
}
