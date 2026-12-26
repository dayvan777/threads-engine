import { router } from 'expo-router';
import { useRef } from 'react';
import { type ScrollViewInstance, View } from 'react-native';
import { Amount } from '@/components/amount';
import { Button, IconButton } from '@/components/button';
import { Card, List, Row, Section } from '@/components/card';
import { Icon } from '@/components/icon';
import { LinkRow } from '@/components/link';
import { Page } from '@/components/page';
import { Press } from '@/components/press';
import { Node, Rail } from '@/components/rail';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { ARTICLES, GROUPS, HOTLINES, upcomingChanges } from '@/data/guide';
import { sayPlan } from '@/domain/say';
import { checkTrip, currentTrip, nextTrip, type Trip } from '@/domain/travel';
import { toDay } from '@/lib/dates';
import { dayMonthSmart, days } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { radius, useLayout, useTheme } from '@/theme';
import { Checklist } from './checklist';

/** Патерн: список. Удома першими стоять збори, за кордоном допомога. */
export function GuideScreen() {
  const { wide } = useLayout();
  const today = useToday();
  const me = useActive();
  const trips = useStore((s) => s.trips);
  const away = currentTrip(trips, me, today) !== undefined;
  const next = nextTrip(trips, me, today);
  const scroll = useRef<ScrollViewInstance>(null);
  const helpAt = useRef(0);

  const packing = next ? <Packing key={next.id} trip={next} /> : away ? null : <NoTrip key="none" />;
  const help = (
    <View key="help" onLayout={(e) => (helpAt.current = e.nativeEvent.layout.y)}>
      <Help />
    </View>
  );
  const articles = GROUPS.map((group) => (
    <Section key={group.id} title={group.title}>
      <List>
        {ARTICLES.filter((a) => a.group === group.id).map((a) => (
          <Row key={a.id} icon={a.icon} title={a.title} onPress={() => router.push(`/article/${a.id}`)} />
        ))}
      </List>
    </Section>
  ));

  if (wide)
    return (
      <Page title="Гід">
        <View style={{ flexDirection: 'row', gap: 32, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 32 }}>
            {packing}
            {articles}
          </View>
          <View style={{ flex: 1, gap: 32 }}>
            {help}
            <Changes />
          </View>
        </View>
      </Page>
    );
  return (
    <Page
      title="Гід"
      scroller={scroll}
      actions={
        !away && (
          <Button
            kind="secondary"
            size="s"
            icon="first-aid"
            label="112"
            accessibilityHint="Показати екстрені номери"
            onPress={() => scroll.current?.scrollTo({ y: helpAt.current, animated: true })}
          />
        )
      }
    >
      {away ? [help, packing] : [packing, help]}
      {articles}
      <Changes />
    </Page>
  );
}

/** Скільки лишилось до поїздки, що заважає поїхати і що взяти. */
function Packing({ trip }: { trip: Trip }) {
  const theme = useTheme();
  const today = useToday();
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const { start, check, verdict } = checkTrip(trip, { trips, travelers, today });
  const left = start - today;
  const when = left === 1 ? 'Завтра' : days(left);
  const where = country(trip.country).to;
  const c = theme.field[verdict.state];
  const [first] = verdict.who;
  return (
    <Checklist
      trip={trip}
      head={
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 20, paddingRight: 12, paddingTop: 16 }}>
            <View accessible accessibilityLabel={`${when} ${where}`} style={{ flex: 1 }}>
              <Amount v="numL">{when}</Amount>
              <T v="h2" style={{ marginTop: -4 }}>
                {where}
              </T>
            </View>
            <IconButton icon="caret-right" label={`Відкрити поїздку ${where}`} onPress={() => router.push(`/trip?id=${trip.id}`)} />
          </View>
          {verdict.state !== 'go' && (
            <View style={{ backgroundColor: c.bg, padding: 16, paddingLeft: 20, marginBottom: 16, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="warning-circle-fill" size={20} color={c.ink} />
                <T v="strong" color={c.ink} style={{ flex: 1 }}>
                  {sayPlan(check).line}
                </T>
              </View>
              {verdict.why === 'passport' ? (
                <Button on={c} size="s" icon="identification-card" label={`Змінити паспорт: ${first.name}`} onPress={() => router.push(`/traveler?id=${first.id}`)} />
              ) : (
                <Button on={c} size="s" icon="calendar-dots" label="Підібрати інші дати" onPress={() => router.push(`/trip?id=${trip.id}`)} />
              )}
            </View>
          )}
        </>
      }
    />
  );
}

function NoTrip() {
  const theme = useTheme();
  return (
    <Section title="Збори">
      <Card style={{ gap: 16 }}>
        <T color={theme.sub}>{"Заплануй поїздку, і тут з'явиться список саме для неї: країна, транспорт, діти й паспорти."}</T>
        <Button kind="secondary" icon="calendar-plus" label="Перевірити дати" onPress={() => router.navigate('/plan')} />
      </Card>
    </Section>
  );
}

function Help() {
  const theme = useTheme();
  return (
    <Section title="Якщо щось сталося">
      <List>
        {HOTLINES.map((h) => (
          <LinkRow key={h.call} icon={h.icon} title={h.title} subtitle={h.subtitle} url={`tel:${h.call}`} />
        ))}
        <LinkRow icon="globe-hemisphere-west" title="Записатись до консула" subtitle="e-consul.gov.ua" url="https://e-consul.gov.ua" />
      </List>
      <T v="small" color={theme.sub}>
        Номери звірено з сайтами МЗС і ДПСУ 25 грудня 2026.
      </T>
    </Section>
  );
}

/** Правила міняються за розкладом, тому його видно наперед. */
function Changes() {
  const theme = useTheme();
  const today = useToday();
  const list = upcomingChanges(today);
  if (list.length === 0) return null;
  return (
    <Section title="Що зміниться" hint="Дати, після яких правила стануть іншими">
      <View>
        {list.map((c, i) => (
          <Press
            key={c.date + c.article}
            onPress={() => router.push(`/article/${c.article}`)}
            accessibilityLabel={`${c.label ?? dayMonthSmart(toDay(c.date), today)}: ${c.text}. Докладніше`}
            scale={0.99}
            style={{ flexDirection: 'row', gap: 12, minHeight: 64, borderRadius: radius.m }}
          >
            <Rail up={i > 0} down={i < list.length - 1}>
              <Node />
            </Rail>
            <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 10 }}>
              <T v="small" color={theme.sub}>
                {c.label ?? dayMonthSmart(toDay(c.date), today)}
              </T>
              <T v="strong">{c.text}</T>
            </View>
          </Press>
        ))}
      </View>
    </Section>
  );
}
