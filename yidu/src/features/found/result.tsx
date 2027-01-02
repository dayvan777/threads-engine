import { type ReactNode, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/button';
import { Field } from '@/components/controls';
import { Icon } from '@/components/icon';
import { PeoplePicker } from '@/components/pickers';
import { Stitched } from '@/components/stitched';
import { Road } from '@/components/road';
import { MAX, SkyPage } from '@/components/sky-page';
import { T } from '@/components/text';
import { emptyData } from '@/domain/changes';
import { sayShort } from '@/domain/say';
import { addFound, type Findings, type Found, type Span } from '@/domain/stays';
import { LIMIT } from '@/domain/schengen';
import { countedDays, overview } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { plural } from '@/lib/uk';
import { useLayout, useTheme } from '@/theme';
import { StayCard } from './stay-card';
import { type Origin, type Target, trips } from './target';
import { WORDS } from './words';

type Edits = Record<string, { on?: boolean; dates?: Span }>;

type Props = {
  origin: Origin;
  target: Target;
  findings: Findings;
  badge: boolean;
  today: Day;
  /** Після прикладу: куди йти по своє. */
  onOwn?: () => void;
  /** Що саме це джерело має сказати про знайдене. */
  children?: ReactNode;
};

/** Знайдене картками. Відповідь угорі рахує, що буде, якщо додати вибране. */
export function Result({ origin, target, findings: { found, known }, badge, today, onOwn = target.byHand, children }: Props) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const { gutter } = useLayout();
  const { me, travelers, trips: own, invented, first, alone } = target;
  const [edits, setEdits] = useState<Edits>({});
  const [who, setWho] = useState<string[]>([me.id]);
  const patch = (id: string, next: Edits[string]) => setEdits((all) => ({ ...all, [id]: { ...all[id], ...next } }));
  // Непевне саме не пришивається: біля кордону мапа може помилитись, а проїзд без днів нічого не змінить.
  const chosen = (f: Found) => edits[f.id]?.on ?? !(f.edge || (f.transit && countedDays(f.country, me, f) === 0));
  const picks = found.filter(chosen).map((f) => ({ ...f, ...edits[f.id]?.dates }));
  const locked = target.locked && picks.length > 1;
  const before = overview(own, me, today, today);
  let made = 0;
  const data = { ...emptyData(), travelers: [...travelers], trips: [...own] };
  const after = overview(addFound(data, picks, who, today, () => `new${made++}`).trips, me, today, today);

  const c = theme.field[after.state];
  const small = height < 720;
  const news = found.filter((f) => f.tripId === null).length;
  const fixes = found.length - news;
  const wrong = plural(fixes, 'неточну дату', 'неточні дати', 'неточних дат');
  const trip = own.length ? plural(news, 'нову поїздку', 'нові поїздки', 'нових поїздок') : plural(news, 'поїздку', 'поїздки', 'поїздок');
  const what = news === 0 ? [wrong] : [trip, ...(fixes ? [`і ${fixes} ${wrong}`] : [])];
  const inner = Math.min(width - gutter * 2, MAX - gutter * 2);
  const words = WORDS[origin];
  // Під час знайомства про рушник людина ще не чула, тож і слова прості, а рахунок той, що й на кроці.
  const count = first ? `використано ${after.used} з ${LIMIT} днів` : sayShort(after);
  const label = !picks.length
    ? 'Вибрати всі'
    : !first
      ? `Пришити ${trips(picks.length)}`
      : picks.length === 1
        ? 'Додати поїздку'
        : picks.length === found.length
          ? 'Додати всі'
          : `Додати ${trips(picks.length)}`;

  const all = () =>
    picks.length ? target.add(picks, who) : setEdits((was) => Object.fromEntries(found.map((f) => [f.id, { ...was[f.id], on: true }])));

  return (
    <SkyPage
      verdict={after.state}
      badge={badge}
      onBack={target.leave}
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
          {locked && (
            <T v="small" color={theme.sub} center style={{ paddingBottom: 8 }}>
              Усе одразу додає «Їду Плюс». По одній безкоштовно.
            </T>
          )}
          {invented ? (
            <Button icon={origin === 'photos' ? 'plus' : 'file-text'} label={words.own} onPress={onOwn} />
          ) : (
            <Button
              icon={!picks.length ? undefined : locked ? 'lock-simple-fill' : first ? 'plus' : 'needle'}
              label={label}
              feel={picks.length > 0 && !locked ? false : 'tap'}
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
            {`${picks.length ? `Якщо ${first ? 'додати' : 'пришити'} вибране` : 'Без цих поїздок'}: ${count}`}
          </T>
          {!first && sayShort(before) !== sayShort(after) && (
            <T v="small" color={theme.sub}>
              {`Зараз у застосунку: ${sayShort(before)}`}
            </T>
          )}
        </View>
      </View>
      {children}
      {travelers.length > 1 && (
        <Field label="Хто їздив">
          <PeoplePicker people={[...travelers]} value={who} onChange={setWho} />
        </Field>
      )}
      {found.map((f) => (
        <StayCard
          key={f.id}
          found={f}
          words={words}
          dates={edits[f.id]?.dates ?? f}
          on={chosen(f)}
          me={me}
          today={today}
          width={inner}
          onToggle={() => patch(f.id, { on: !chosen(f) })}
          onDates={(dates) => patch(f.id, { dates })}
          onAlone={alone && (() => (invented ? onOwn() : alone({ ...f, ...edits[f.id]?.dates }, who)))}
        />
      ))}
      <T v="small" color={theme.sub}>
        {`${known ? `Ще ${trips(known)} ${words.known}. ` : ''}${words.check}`}
      </T>
    </SkyPage>
  );
}
