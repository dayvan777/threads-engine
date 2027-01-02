import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Amount } from '@/components/amount';
import { Button } from '@/components/button';
import { Card, List, Section } from '@/components/card';
import { Dash } from '@/components/dash';
import { Icon } from '@/components/icon';
import { LinkRow } from '@/components/link';
import { SubPage } from '@/components/page';
import { Says } from '@/components/says';
import { T } from '@/components/text';
import { SPOOL } from '@/components/token';
import { article, type Block } from '@/data/guide';
import { legal } from '@/data/legal';
import { toDay } from '@/lib/dates';
import { dayMonthYear } from '@/lib/uk';
import { radius, useLayout, useTheme } from '@/theme';
import { COVER, type Thing } from './things';

/** Патерн: деталі. Стаття: спершу відповідь, потім подробиці, внизу джерела. */
export function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const item = article(id);
  const paper = legal(id);
  const page = item ?? paper;
  if (!page)
    return (
      <SubPage title="Такої статті немає">
        <Says mood="worry">Можливо, посилання застаріло. Усі статті є на екрані «Гід».</Says>
        <Button label="Відкрити гід" onPress={() => router.replace('/guide')} />
      </SubPage>
    );
  const cover = COVER[page.id];
  const color = SPOOL[cover.color].face;
  return (
    <SubPage
      title={page.title}
      note={item ? `Перевірено ${dayMonthYear(toDay(item.checked))}` : paper?.since && `Діє з ${dayMonthYear(toDay(paper.since))}`}
      cover={<Cover {...cover} title={page.title} />}
    >
      <View style={{ gap: 20 }}>
        <T v="lead">{page.lead}</T>
        {page.blocks.map((block, i) => (
          <Body key={i} block={block} color={color} />
        ))}
      </View>
      {item && (
        <Section title="Джерела">
          <List>
            {item.sources.map((s) => (
              <LinkRow key={s.url} title={s.title} subtitle={new URL(s.url).hostname.replace(/^www\./, '')} url={s.url} />
            ))}
          </List>
          <T v="small" color={theme.sub}>
            Це підказка, а не юридична консультація. Правила можуть змінитись, тому перед дорогою глянь на джерело.
          </T>
        </Section>
      )}
    </SubPage>
  );
}

/** Обкладинка з тієї ж тканини, що й клаптик статті в гіді. */
function Cover({ icon, color, title }: Thing & { title: string }) {
  const { face, edge, ink } = SPOOL[color];
  const [width, setWidth] = useState(0);
  const size = Math.min(148, width * 0.4);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: face,
        borderBottomWidth: 5,
        borderBottomColor: edge,
        paddingHorizontal: 24,
        paddingVertical: 20,
        gap: 4,
      }}
    >
      <View
        aria-hidden
        pointerEvents="none"
        style={{ alignSelf: 'flex-end', height: size, width: size, marginTop: -4, marginRight: -4, transform: [{ rotate: '8deg' }] }}
      >
        <Icon name={icon} size={size} color={edge} />
        <View style={{ position: 'absolute', left: 0, top: -5 }}>
          <Icon name={icon} size={size} color={ink} />
        </View>
      </View>
      <T v="title" color={ink}>
        {title}
      </T>
    </View>
  );
}

/** Ромбик замість крапки: найпростіший знак вишивки. Хрестик тут читався б як «не можна». */
const Rhomb = ({ color }: { color: string }) => (
  <Svg aria-hidden width={12} height={12} viewBox="0 0 12 12" style={{ marginTop: 6, marginHorizontal: 1 }}>
    <Path d="M6 1.4 10.6 6 6 10.6 1.4 6Z" fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

const PATCH = 34;

/** Кроки: жовті клаптики з числами, нанизані на одну нитку. */
function Steps({ items }: { items: string[] }) {
  const theme = useTheme();
  const { face, edge, ink } = theme.patch.yellow;
  return (
    <View role="list">
      {items.map((text, i) => (
        <View key={text} role="listitem" style={{ flexDirection: 'row', gap: 14 }}>
          <View style={{ width: PATCH, alignItems: 'center' }}>
            <View
              style={{
                width: PATCH,
                height: PATCH + 3,
                borderRadius: 11,
                borderCurve: 'continuous',
                backgroundColor: face,
                borderBottomWidth: 3,
                borderBottomColor: edge,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T v="strong" color={ink} maxFontSizeMultiplier={1.2}>
                {i + 1}
              </T>
            </View>
            {i < items.length - 1 && (
              <View style={{ flex: 1, width: 2, marginVertical: 3 }}>
                <Dash upright color={theme.faint} width={2} dash={[6, 5]} style={{ position: 'absolute', top: 0, bottom: 0 }} />
              </View>
            )}
          </View>
          <T style={{ flex: 1, paddingTop: 5, paddingBottom: i < items.length - 1 ? 18 : 0 }}>{text}</T>
        </View>
      ))}
    </View>
  );
}

function Body({ block, color }: { block: Block; color: string }) {
  const theme = useTheme();
  const { compact } = useLayout();
  switch (block.kind) {
    case 'text':
      return <T>{block.text}</T>;
    case 'head':
      return (
        <T v="h2" style={{ marginTop: 12 }}>
          {block.text}
        </T>
      );
    case 'note':
      return <Says>{block.text}</Says>;
    case 'steps':
      return <Steps items={block.items} />;
    case 'list':
      return (
        <View role="list" style={{ gap: 12 }}>
          {block.items.map((text) => (
            <View key={text} role="listitem" style={{ flexDirection: 'row', gap: 12 }}>
              <Rhomb color={color} />
              <T style={{ flex: 1 }}>{text}</T>
            </View>
          ))}
        </View>
      );
    case 'facts':
      return (
        <Card pad={0} style={{ flexDirection: compact ? 'column' : 'row' }}>
          {block.rows.map(([value, label], i) => (
            <View
              key={label}
              accessible
              accessibilityLabel={`${value}: ${label}`}
              style={{
                flex: compact ? undefined : 1,
                flexDirection: compact ? 'row' : 'column',
                alignItems: compact ? 'center' : undefined,
                gap: compact ? 16 : 8,
                paddingHorizontal: 20,
                paddingVertical: compact ? 14 : 20,
                borderColor: theme.line,
                borderTopWidth: compact && i > 0 ? 1 : 0,
                borderLeftWidth: !compact && i > 0 ? 1 : 0,
              }}
            >
              <View style={{ width: compact ? 132 : undefined }}>
                <Amount>{value}</Amount>
              </View>
              <T v="small" color={theme.sub} style={{ flex: compact ? 1 : undefined }}>
                {label}
              </T>
            </View>
          ))}
        </Card>
      );
    case 'table':
      return (
        <Card pad={0}>
          {block.rows.map(([name, value], i) => (
            <View
              key={name}
              style={{
                flexDirection: compact ? 'column' : 'row',
                gap: compact ? 2 : 24,
                paddingHorizontal: 20,
                paddingVertical: 14,
                borderTopWidth: i > 0 ? 1 : 0,
                borderTopColor: theme.line,
              }}
            >
              <T v="strong" style={{ width: compact ? undefined : 220 }}>
                {name}
              </T>
              <T color={theme.sub} style={{ flex: compact ? undefined : 1 }}>
                {value}
              </T>
            </View>
          ))}
        </Card>
      );
    case 'link':
      return (
        <List>
          <LinkRow
            icon="seal-check-fill"
            tone="blue"
            title={block.title}
            subtitle={new URL(block.url).hostname.replace(/^www\./, '')}
            url={block.url}
          />
        </List>
      );
    case 'links':
      return (
        <List>
          {block.rows.map(([title, note, url]) => (
            <LinkRow key={url} title={title} subtitle={note} url={url} />
          ))}
        </List>
      );
    case 'go':
      return (
        <Button kind="secondary" label={block.label} onPress={() => router.navigate(block.href)} style={{ alignSelf: 'flex-start' }} />
      );
  }
}
