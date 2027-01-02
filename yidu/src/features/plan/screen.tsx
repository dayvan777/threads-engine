import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brow } from '@/components/brow';
import { Button, IconButton } from '@/components/button';
import { type CalendarTrip, MonthList, type Note, type Range } from '@/components/calendar';
import { Card, STITCHED } from '@/components/card';
import { Field } from '@/components/controls';
import { Icon } from '@/components/icon';
import { Land } from '@/components/land';
import { useBarHeight, useTabInset } from '@/components/page';
import { CountryPicker, PeoplePicker } from '@/components/pickers';
import { Press } from '@/components/press';
import { FormScroll } from '@/components/scroll';
import { T } from '@/components/text';
import { Weave } from '@/components/weave';
import { country, type CountryCode, isCountryCode } from '@/data/countries';
import { sayIfLeft, sayRoom } from '@/domain/say';
import { checkPlan, groupRoom, stillIn, type Traveler, type Trip, tripEnd, tripStart, untilOf, WARN_AT } from '@/domain/travel';
import { addMonths, type Day, monthStart, toISO, yearMonth } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { capitalize, dateSpan, dayMonth, dayMonthSmart, days, MONTHS } from '@/lib/uk';
import { useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { HIT, radius, useLayout, useTheme } from '@/theme';
import { Finder } from './finder';
import { PeopleAnswer, VerdictCard } from './verdict';

const WEB = process.env.EXPO_OS === 'web';
/** Далі ніхто не планує, а паспорти й правила ще зміняться. */
const HORIZON = 18;
const NONE: Range = { start: null, end: null };

const monthsBetween = (from: Day, to: Day) => {
  const a = yearMonth(from);
  const b = yearMonth(to);
  return (b.year - a.year) * 12 + b.month - a.month;
};

/** Патерн: календар. Два дотики по датах, і відповідь стоїть поруч разом із виправленнями. */
export function PlanScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = useTabInset();
  const bar = useBarHeight();
  const { height } = useWindowDimensions();
  const { wide, gutter } = useLayout();
  const today = useToday();
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const saveTrip = useStore((s) => s.saveTrip);

  const [code, setCode] = useState<CountryCode>('PL');
  // З картки країни сюди приходять уже з вибраною країною.
  const { country: asked } = useLocalSearchParams<{ country?: string }>();
  const [heard, setHeard] = useState<string>();
  if (asked !== heard) {
    setHeard(asked);
    if (isCountryCode(asked)) setCode(asked);
  }
  const [ids, setIds] = useState<string[]>([]);
  const [picked, setPicked] = useState(NONE);
  // Опівночі вибраний сьогоднішній день стає вчорашнім, і поїхати ним уже не вийде.
  const { start, end } = picked.start !== null && picked.start < today ? NONE : picked;
  const [months, setMonths] = useState(2);
  const [dock, setDock] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  /** Де торкнулись дня виїзду. */
  const touched = useRef(0);

  const count = Math.min(HORIZON, Math.max(months, monthsBetween(today, end ?? start ?? today) + 1));
  const who = useMemo(() => {
    const chosen = travelers.filter((t) => ids.includes(t.id));
    // Нікого не вибирали, або вибраних уже видалили.
    return chosen.length > 0 ? chosen : travelers;
  }, [travelers, ids]);
  const rooms = useMemo(
    () => groupRoom({ trips, travelers: who, country: code, from: today, to: addMonths(monthStart(today), count) - 1, today }),
    [trips, who, code, today, count],
  );
  const busy = useMemo(
    (): CalendarTrip[] =>
      trips
        .filter((t) => who.some((p) => t.travelerIds.includes(p.id)) && tripEnd(t, today) >= today - 6)
        .sort((a, b) => tripStart(a) - tripStart(b))
        .map((t) => ({ id: t.id, start: tripStart(t), end: tripEnd(t, today), name: country(t.country).name, code: t.country })),
    [trips, who, today],
  );
  const input = { trips, travelers: who, country: code, today };
  /** До якого дня можна всім разом, якщо в'їхати у вибраний день. */
  const until = start === null ? undefined : untilOf(rooms?.[start - today], start);
  const check = start !== null && end !== null ? checkPlan({ ...input, start, end }) : null;

  const clear = () => setPicked(NONE);
  const pick = (day: Day, y = 0) => {
    if (start === null || end !== null || day < start) setPicked({ start: day, end: null });
    else {
      setPicked({ start, end: day });
      touched.current = y;
      haptic[checkPlan({ ...input, start, end: day }).ok ? 'success' : 'warning']();
    }
  };
  const apply = (from: Day, to: Day) => {
    touched.current = 0;
    setPicked({ start: from, end: to });
  };
  const save = () => {
    if (start === null || end === null) return;
    const trip: Trip = {
      id: newId(),
      travelerIds: who.map((t) => t.id),
      country: code,
      start: toISO(start),
      end: toISO(end),
      transport: 'bus',
    };
    saveTrip(trip);
    clear();
    showToast(`Поїздку ${country(code).to} збережено`, () => useStore.getState().removeTrip(trip.id));
    router.push(`/trip?id=${trip.id}`);
  };
  /** Відповідь виїхала знизу: день, якого щойно торкнулись, лишається видимим над нею. */
  const onDock = (size: number) => {
    setDock(size);
    const hidden = touched.current + 40 - (height - bar - 8 - size);
    if (touched.current > 0 && hidden > 0) scroll.current?.scrollTo({ y: offset.current + hidden, animated: true });
    touched.current = 0;
  };

  const note = (day: Day): Note | null => {
    if (start !== null || !rooms || day < today) return null;
    const left = rooms[day - today].days;
    if (left === 0) return { text: '', say: "в'їхати не можна", off: true };
    if (left === Infinity) return { text: '', say: 'без обмежень' };
    const before = day === today ? 0 : rooms[day - today - 1].days;
    return { text: String(left), say: `можна ${days(left)}`, tone: left <= WARN_AT ? 'warn' : left > before ? 'strong' : undefined };
  };
  const aside = (month: Day) => {
    if (start !== null || !rooms) return null;
    const list = rooms.slice(Math.max(0, month - today), addMonths(month, 1) - today);
    return list.every((r) => r.days === 0) ? (
      <T v="smallStrong" color={theme.text.stop}>
        {"в'їхати не можна"}
      </T>
    ) : null;
  };

  const head = ((): { title: string; line: string } => {
    const free = `${capitalize(country(code).in)} дні не рахуються`;
    if (start === null)
      return {
        title: "Коли в'їжджаєш?",
        line: rooms ? sayRoom(rooms, today, who.length, stillIn(trips, who, today, today + rooms.length - 1)) : free,
      };
    if (end !== null) return { title: dateSpan(start, end), line: `${days(end - start + 1)} разом із днями в'їзду та виїзду` };
    if (!rooms) return { title: 'Коли виїжджаєш?', line: free };
    const room = rooms[start - today];
    const line =
      until != null
        ? `Можна до ${dayMonthSmart(until, today)}, це ${days(room.days)}${sayIfLeft(stillIn(trips, who, today, start - 1))}`
        : until === undefined || room.why === 'passport'
          ? sayRoom([room], start, who.length)
          : `${dayMonth(start)} ${who.length > 1 ? 'всім разом ' : ''}в'їхати ще не можна`;
    return { title: 'Коли виїжджаєш?', line };
  })();

  const calendar = (
    <Card pad={0} style={{ paddingTop: 16, paddingBottom: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingLeft: 16, paddingRight: 8, minHeight: 52 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h2" accessibilityLiveRegion="polite">
            {head.title}
          </T>
          <T v="small" color={theme.sub}>
            {head.line}
          </T>
        </View>
        {start !== null && (
          <IconButton icon="x" kind="ghost" label="Скинути дати" iconSize={20} onPress={clear} style={{ marginTop: -4 }} />
        )}
      </View>
      {/* Стоїть завжди: якби зникало з першим дотиком, місяці стрибнули б під пальцем. */}
      <Press
        row
        accessibilityHint="Відкриває читання квитка"
        onPress={() => router.push('/ticket')}
        style={{ minHeight: HIT, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <Icon name="ticket" size={20} color={theme.text.go} />
        <T v="smallStrong" color={theme.text.go} style={STITCHED}>
          Є квиток? Дати прочитаються самі
        </T>
      </Press>
      <View style={{ paddingHorizontal: 8 }}>
        <MonthList
          value={{ start, end }}
          onPick={pick}
          today={today}
          allowedUntil={until}
          trips={busy}
          min={today}
          count={count}
          note={note}
          aside={aside}
        />
      </View>
      {count < HORIZON && (
        <View style={{ paddingHorizontal: 16 }}>
          <Button
            kind="secondary"
            size="s"
            label={`Показати ${MONTHS[yearMonth(addMonths(monthStart(today), count)).month - 1].toLocaleLowerCase('uk')}`}
            onPress={() => setMonths(count + 1)}
          />
        </View>
      )}
    </Card>
  );

  const verdict = check && start !== null && end !== null && (
    <VerdictCard
      check={check}
      start={start}
      end={end}
      onFix={(f) => (f.kind === 'dates' ? apply(f.start, f.end) : setIds(f.ids))}
      onSave={save}
      onReset={clear}
    />
  );
  const details =
    check && start !== null && end !== null ? (
      <>
        <PeopleAnswer check={check} start={start} end={end} today={today} />
        {!check.ok && <Button icon="calendar-check" label="Зберегти як чернетку" kind="secondary" onPress={save} />}
      </>
    ) : (
      <Finder trips={trips} who={who} country={code} today={today} onPick={apply} />
    );

  /** Скільки знизу закривають вкладки і відповідь. */
  const under = bottom + (check && !wide ? dock + 8 : 0);
  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <FormScroll
        ref={scroll}
        top={insets.top}
        under={under}
        contentInsetAdjustmentBehavior="never"
        scrollEventThrottle={32}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
        }}
        contentContainerStyle={{
          paddingTop: insets.top + (wide ? 32 : 20),
          paddingBottom: under,
          paddingHorizontal: gutter,
        }}
      >
        <View style={{ width: '100%', maxWidth: 1120, marginHorizontal: 'auto', gap: 16 }}>
          <T v="title">Чи можна їхати?</T>
          {wide ? (
            <View style={{ flexDirection: 'row', gap: 32 }}>
              <View style={{ flex: 1.5, gap: 16 }}>
                <Party people={travelers} who={who} code={code} onCode={setCode} onWho={setIds} />
                {calendar}
              </View>
              <View style={{ flex: 1, minWidth: 300 }}>
                {/* Відповідь лишається поруч, поки гортаєш місяці. */}
                <View style={[{ gap: 16 }, WEB && ({ position: 'sticky', top: 32 } as object)]}>
                  {verdict}
                  {details}
                </View>
              </View>
            </View>
          ) : (
            <>
              <Party people={travelers} who={who} code={code} onCode={setCode} onWho={setIds} />
              {calendar}
              <View style={{ gap: 16, paddingTop: 16 }}>{details}</View>
            </>
          )}
        </View>
      </FormScroll>
      <Brow />
      {/* Щоб між відповіддю і вкладками не миготіли рядки, які гортаються під ними. */}
      {!wide && verdict && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bar + 8 + dock / 2, backgroundColor: theme.paper }} />
      )}
      {!wide && verdict && (
        <View
          pointerEvents="box-none"
          onLayout={(e) => onDock(e.nativeEvent.layout.height)}
          style={{ position: 'absolute', left: gutter, right: gutter, bottom: bar + 8, maxWidth: 560, marginHorizontal: 'auto' }}
        >
          {verdict}
        </View>
      )}
    </View>
  );
}

type PartyProps = {
  people: Traveler[];
  who: Traveler[];
  code: CountryCode;
  onCode: (code: CountryCode) => void;
  onWho: (ids: string[]) => void;
};

/** Куди і з ким: один рядок, поки не треба змінити. Для всіх країн Шенгену відповідь однакова. */
function Party({ people, who, code, onCode, onWho }: PartyProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const names = people.length > 1 ? who.map((t) => t.name).join(', ') : '';
  const { ink, ...patch } = theme.patch.linen;
  return (
    <View style={{ gap: 12 }}>
      <Press
        onPress={() => setOpen(!open)}
        aria-expanded={open}
        accessibilityLabel={[country(code).name, names].filter(Boolean).join(', ')}
        accessibilityHint="Змінити країну і склад"
        patch={{ ...patch, radius: radius.l }}
        face={{ minHeight: 64, paddingLeft: 14, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}
      >
        <Land code={code} size={42} />
        <View style={{ flex: 1, paddingVertical: 10 }}>
          <T v="h3" color={ink}>
            {country(code).name}
          </T>
          {names !== '' && (
            <T v="small" color={theme.sub} numberOfLines={1}>
              {names}
            </T>
          )}
        </View>
        <Icon name={open ? 'caret-up' : 'caret-down'} size={18} />
      </Press>
      {open && (
        <Card style={{ gap: 20 }}>
          <Field label="Куди">
            <CountryPicker value={code} onChange={onCode} />
          </Field>
          {people.length > 1 && (
            <Field label="Хто їде">
              <PeoplePicker people={people} value={who.map((t) => t.id)} onChange={onWho} />
            </Field>
          )}
          <Button kind="secondary" size="s" label="Показати дати" onPress={() => setOpen(false)} />
        </Card>
      )}
    </View>
  );
}
