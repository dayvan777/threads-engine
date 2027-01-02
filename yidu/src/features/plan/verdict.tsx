import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { signArt } from '@/art/props';
import { at } from '@/art/shape';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { useOpen } from '@/components/sheet';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { sayPerson, sayPlan } from '@/domain/say';
import { type PersonCheck, type PlanCheck, planVerdict, tripEnd, tripStart } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { dateRange, days, dayMonth } from '@/lib/uk';
import { type FieldColors, radius, time, useTheme } from '@/theme';
import { rise, sink } from '@/theme/motion';

export type Fix =
  | { kind: 'dates'; label: string; start: Day; end: Day }
  /** У поїздці лишаються тільки ці люди. */
  | { kind: 'people'; label: string; ids: string[]; out: string }
  | { kind: 'passport'; label: string; id: string };

/** Готові виправлення: людина не рахує сама, а вибирає. */
export function planFixes(check: PlanCheck, start: Day, end: Day): Fix[] {
  if (check.ok) return [];
  const fixes: Fix[] = [];
  if (check.lastGood !== null && check.lastGood < end)
    fixes.push({ kind: 'dates', label: `Повернутись ${dayMonth(check.lastGood)}`, start, end: check.lastGood });
  if (check.shiftTo !== null)
    fixes.push({ kind: 'dates', label: `Поїхати ${dayMonth(check.shiftTo)}`, start: check.shiftTo, end: check.shiftTo + (end - start) });
  if (fixes.length > 0) return fixes;
  // Датами вже не допомогти: лишається паспорт або склад.
  const [refused, others] = [true, false].map((bad) => check.people.filter((p) => p.refused === bad).map((p) => p.traveler));
  for (const { name, id } of refused) fixes.push({ kind: 'passport', label: `Змінити паспорт: ${name}`, id });
  const out = refused.map((t) => t.name).join(', ');
  if (refused.length > 0 && others.length > 0)
    fixes.push({ kind: 'people', label: `Прибрати з поїздки: ${out}`, ids: others.map((t) => t.id), out });
  return fixes;
}

type OnFix = (fix: Exclude<Fix, { kind: 'passport' }>) => void;

function FixButton({ fix, onFix, ...look }: { fix: Fix; onFix: OnFix; on?: FieldColors; kind?: 'primary' | 'secondary' }) {
  const open = useOpen();
  return (
    <Button
      {...look}
      size="s"
      icon={fix.kind === 'passport' ? 'identification-card' : undefined}
      label={fix.label}
      feel={fix.kind === 'passport' ? undefined : 'success'}
      onPress={() => (fix.kind === 'passport' ? open(`/traveler?id=${fix.id}`) : onFix(fix))}
      style={{ flexGrow: 1 }}
    />
  );
}

/** Клек стоїть на кнопці відповіді: радіє, хвилюється або тримає знак «стоп». */
const PERCH = 68;
const HOLD_SIGN = [at(286, 40, signArt, { scale: 0.95 })];
const MOOD = { go: 'happy', warn: 'worry', stop: 'worry' } as const;

/** Відповідь на вибрані дати разом із тим, що з нею можна зробити просто зараз. */
export function VerdictCard({
  check,
  start,
  end,
  onFix,
  onSave,
  onReset,
}: {
  check: PlanCheck;
  start: Day;
  end: Day;
  onFix: OnFix;
  onSave: () => void;
  onReset: () => void;
}) {
  const theme = useTheme();
  const { state } = planVerdict(check);
  const c = theme.field[state];
  const say = sayPlan(check);
  const fixes = planFixes(check, start, end);
  return (
    <Animated.View
      testID="verdict"
      entering={rise}
      exiting={sink}
      style={{
        gap: 14,
        padding: 16,
        paddingBottom: 18,
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        backgroundColor: c.bg,
        boxShadow: `0px 5px 0px ${c.chipEdge}, ${theme.shadow}`,
        marginBottom: 5,
      }}
    >
      <View style={{ paddingLeft: 4, paddingRight: 96, minHeight: 52, gap: 2, justifyContent: 'center' }}>
        <T v="h2" color={c.ink} accessibilityLiveRegion="polite">
          {state === 'stop' ? say.line : say.title}
        </T>
        <T v="smallStrong" color={c.sub}>
          {days(end - start + 1)}
        </T>
        {/* Стоїть на кнопці, а не над карткою: числа календаря лишаються видимі. */}
        <View style={{ position: 'absolute', right: 8, bottom: -13, height: storkSize(PERCH).ground }}>
          <Stork
            size={PERCH}
            mood={MOOD[state]}
            cheer={state === 'go' ? start + end : 0}
            held={state === 'stop' ? HOLD_SIGN : undefined}
            flip={state !== 'stop'}
          />
        </View>
      </View>
      {state !== 'stop' ? (
        <Button on={c} icon="calendar-check" label="Зберегти поїздку" feel="success" onPress={onSave} />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {fixes.map((fix) => (
            <FixButton key={fix.label} fix={fix} on={c} onFix={onFix} />
          ))}
          {fixes.length === 0 && <Button on={c} size="s" label="Вибрати інші дати" onPress={onReset} />}
        </View>
      )}
    </Animated.View>
  );
}

type AnswerProps = {
  check: PlanCheck;
  start: Day;
  end: Day;
  today: Day;
  /** Показати відповідь заголовком над людьми. */
  title?: boolean;
};

/** Кожному свій рядок: скільки днів лишиться після поїздки або що заважає. Спершу ті, кому не можна. */
export function PeopleAnswer({ check, start, end, today, title }: AnswerProps) {
  const theme = useTheme();
  const c = theme.field[planVerdict(check).state];
  const trouble = (p: PersonCheck) => (!p.ok || p.refused ? 0 : p.leave || p.passport.length > 0 ? 1 : 2);
  const people = [...check.people].sort((a, b) => trouble(a) - trouble(b));
  const overlap = check.people.find((p) => p.overlaps)?.overlaps;
  return (
    <View style={{ gap: 12 }}>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        {title && (
          <Animated.View
            accessibilityLiveRegion="polite"
            style={{
              paddingHorizontal: 20,
              paddingVertical: 16,
              gap: 2,
              backgroundColor: c.bg,
              transitionProperty: 'backgroundColor',
              transitionDuration: time.base,
            }}
          >
            <T v="h2" color={c.ink}>
              {sayPlan(check).title}
            </T>
            <T v="small" color={c.sub}>{`${dateRange(start, end)}, ${days(end - start + 1)}`}</T>
          </Animated.View>
        )}
        {people.map((p, i) => (
          <View key={p.traveler.id}>
            {i > 0 && <View style={{ height: 1, marginLeft: 20, backgroundColor: theme.line }} />}
            <Person person={p} state={(['stop', 'warn', 'go'] as const)[trouble(p)]} />
          </View>
        ))}
      </Card>
      {overlap && (
        <T v="small" color={theme.sub}>
          {`У ці дні вже записана поїздка ${country(overlap.country).to}, ${dateRange(tripStart(overlap), tripEnd(overlap, today))}. Спільні дні рахуються один раз.`}
        </T>
      )}
    </View>
  );
}

function Person({ person: p, state }: { person: PersonCheck; state: 'go' | 'warn' | 'stop' }) {
  const theme = useTheme();
  const numbers = state !== 'stop' && p.counts;
  const lines = sayPerson(p);
  return (
    <View
      accessible
      accessibilityLabel={`${p.traveler.name}: ${lines.join(', ')}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 14, minHeight: 72 }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong">{p.traveler.name}</T>
        {/* Число днів стоїть справа, тому в рядку лише пояснення. */}
        {(numbers ? ['лишиться після поїздки', ...lines.slice(1)] : lines).map((line) => (
          <T key={line} v="small" color={state === 'stop' ? theme.text.stop : theme.sub}>
            {line}
          </T>
        ))}
      </View>
      {numbers ? (
        <T v="numL" style={{ letterSpacing: -1.5 }}>
          {p.leftAfter}
        </T>
      ) : (
        <Icon name={state === 'stop' ? 'x-circle-fill' : 'check-circle-fill'} size={36} color={theme.dot[state]} />
      )}
    </View>
  );
}

/** Що можна зробити, щоб поїздка стала можливою. */
export function Fixes({ check, start, end, onFix }: { check: PlanCheck; start: Day; end: Day; onFix: OnFix }) {
  const theme = useTheme();
  const { why, state, who } = planVerdict(check);
  if (state === 'go') return null;
  // Сумнів щодо паспорта поїздці не заважає, тому і дія тут одна: перевірити дату.
  const list: Fix[] =
    state === 'warn' && why === 'passport'
      ? [{ kind: 'passport', label: `Змінити паспорт: ${who[0].name}`, id: who[0].id }]
      : planFixes(check, start, end);
  if (list.length === 0) return null;
  return (
    <View style={{ gap: 12 }}>
      {list[0].kind === 'passport' && state === 'stop' ? (
        <T color={theme.sub}>Інші дати тут не допоможуть, потрібен новий паспорт. Уже є новий? Зміни дату, і відповідь оновиться.</T>
      ) : (
        list[0].kind === 'dates' && <T v="smallStrong">Що можна зробити</T>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {list.map((fix, i) => (
          <FixButton key={fix.label} fix={fix} kind={i === 0 && fix.kind === 'dates' ? 'primary' : 'secondary'} onFix={onFix} />
        ))}
      </View>
    </View>
  );
}
