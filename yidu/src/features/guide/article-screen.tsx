import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Button } from '@/components/button';
import { Card, List, Section } from '@/components/card';
import { Icon } from '@/components/icon';
import { LinkRow } from '@/components/link';
import { SubPage } from '@/components/page';
import { T } from '@/components/text';
import { article, type Block } from '@/data/guide';
import { toDay } from '@/lib/dates';
import { dayMonthYear } from '@/lib/uk';
import { radius, useLayout, useTheme } from '@/theme';

/** Патерн: деталі. Стаття: спершу відповідь, потім подробиці, внизу джерела. */
export function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const item = article(id);
  if (!item)
    return (
      <SubPage title="Такої статті немає">
        <View style={{ gap: 16 }}>
          <T color={theme.sub}>Можливо, посилання застаріло. Усі статті є на екрані «Гід».</T>
          <Button label="Відкрити гід" onPress={() => router.replace('/guide')} />
        </View>
      </SubPage>
    );
  return (
    <SubPage title={item.title} note={`Перевірено ${dayMonthYear(toDay(item.checked))}`}>
      <View style={{ gap: 20 }}>
        <T v="lead">
          {item.lead}
        </T>
        {item.blocks.map((block, i) => (
          <Body key={i} block={block} />
        ))}
      </View>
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
    </SubPage>
  );
}

function Body({ block }: { block: Block }) {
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
      return (
        <View style={{ flexDirection: 'row', gap: 12, padding: 16, borderRadius: radius.l, borderCurve: 'continuous', backgroundColor: theme.fillStrong }}>
          <Icon name="info" size={22} />
          <T style={{ flex: 1 }}>{block.text}</T>
        </View>
      );
    case 'list':
    case 'steps':
      return (
        <View role="list" style={{ gap: 12 }}>
          {block.items.map((text, i) => (
            <View key={text} role="listitem" style={{ flexDirection: 'row', gap: 12 }}>
              {block.kind === 'steps' ? (
                <View style={{ width: 26, height: 26, borderRadius: radius.full, backgroundColor: theme.ink, alignItems: 'center', justifyContent: 'center' }}>
                  <T v="smallStrong" color={theme.paper}>
                    {i + 1}
                  </T>
                </View>
              ) : (
                <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 9, marginHorizontal: 4, backgroundColor: theme.ink }} />
              )}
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
          <LinkRow icon="seal-check" title={block.title} subtitle={new URL(block.url).hostname} url={block.url} />
        </List>
      );
    case 'go':
      return <Button kind="secondary" label={block.label} onPress={() => router.navigate(block.href)} style={{ alignSelf: 'flex-start' }} />;
  }
}
