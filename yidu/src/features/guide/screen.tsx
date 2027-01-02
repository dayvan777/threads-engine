import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { type ScrollViewInstance, View } from 'react-native';
import { Button } from '@/components/button';
import { Card, List, Section } from '@/components/card';
import { LinkRow } from '@/components/link';
import { Page } from '@/components/page';
import { Press } from '@/components/press';
import { Node, Rail } from '@/components/rail';
import { T } from '@/components/text';
import { Token } from '@/components/token';
import { type Article, ARTICLES, GROUPS, HOTLINES, upcomingChanges } from '@/data/guide';
import { currentTrip, nextTrip } from '@/domain/travel';
import { toDay } from '@/lib/dates';
import { dayMonthSmart } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { radius, useLayout, useTheme } from '@/theme';
import { Packing } from './packing';
import { Sack } from './sack';
import { COVER } from './things';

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
      <Covers items={ARTICLES.filter((a) => a.group === group.id)} />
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

function NoTrip() {
  const theme = useTheme();
  return (
    <Section title="Збори">
      <Card style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Sack packed={NOTHING} total={0} width={112} />
          <T color={theme.sub} style={{ flex: 1 }}>
            {"Заплануй поїздку, і тут з'явиться торба зі списком саме для неї: країна, транспорт, діти й паспорти."}
          </T>
        </View>
        <Button kind="secondary" icon="calendar-plus" label="Перевірити дати" onPress={() => router.navigate('/plan')} />
      </Card>
    </Section>
  );
}

const NOTHING: string[] = [];

/** Обкладинки статей плиткою: шукають оком за кольором і значком, а не читають список. */
function Covers({ items }: { items: readonly Article[] }) {
  const theme = useTheme();
  const { ink, ...cloth } = theme.patch.linen;
  const [width, setWidth] = useState(0);
  const count = Math.max(2, Math.floor(width / 190));
  const tile = Math.floor((width - 12 * (count - 1)) / count);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {items.map((a) => (
        <Press
          key={a.id}
          onPress={() => router.push(`/article/${a.id}`)}
          accessibilityLabel={a.title}
          style={{ width: tile > 0 ? tile : '48%' }}
          patch={{ ...cloth, radius: radius.l }}
          face={{ padding: 16, gap: 12, minHeight: 128 }}
        >
          <Token {...COVER[a.id]} size={42} />
          <T v="strong" color={ink}>
            {a.title}
          </T>
        </Press>
      ))}
    </View>
  );
}

function Help() {
  const theme = useTheme();
  return (
    <Section title="Якщо щось сталося">
      <List>
        {HOTLINES.map((h, i) => (
          <LinkRow
            key={h.call}
            icon={i === 0 ? 'first-aid-fill' : 'phone-fill'}
            tone={i === 0 ? 'red' : 'blue'}
            title={h.title}
            subtitle={h.subtitle}
            url={`tel:${h.call}`}
          />
        ))}
        <LinkRow
          icon="globe-hemisphere-west-fill"
          tone="green"
          title="Записатись до консула"
          subtitle="e-consul.gov.ua"
          url="https://e-consul.gov.ua"
        />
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
