import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { List, Row } from '@/components/card';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { type StyleId, STYLES } from '@/data/embroidery';
import { usePlus } from '@/state/plus';
import { useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';
import { Scrap } from './scrap';

const FAN: { id: StyleId; turn: string; x: number; y: number }[] = [
  { id: 'borshchiv', turn: '-13deg', x: 0, y: 14 },
  { id: 'podillia', turn: '-1deg', x: 30, y: 4 },
  { id: 'zakarpattia', turn: '12deg', x: 62, y: 12 },
];

/** Тихе запрошення до Плюса: лише там, де людина й так дивиться на вишивку. */
export function PlusCard() {
  const theme = useTheme();
  const { ink, ...cloth } = theme.patch.yellow;
  if (usePlus())
    return (
      <List>
        <Row
          icon="sparkle-fill"
          tone="yellow"
          title="Плюс твій"
          subtitle="Що відкрито і як керувати підпискою"
          onPress={() => router.push('/plus')}
        />
      </List>
    );
  return (
    <Press
      onPress={() => router.push('/plus')}
      accessibilityLabel="Їду Плюс. Усі вишивки, поїздки одним дотиком, вишиті віджети"
      patch={{ ...cloth, radius: radius.xl, inset: 6 }}
      face={{ minHeight: 132, paddingLeft: 22, paddingRight: 14, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <View style={{ flex: 1, gap: 6 }}>
        <T v="h1" color={ink}>
          Їду Плюс
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <T v="smallStrong" color={ink} style={{ flexShrink: 1 }}>
            Усі вишивки, поїздки одним дотиком, вишиті віджети
          </T>
          <Icon name="arrow-right" size={18} color={ink} />
        </View>
      </View>
      <View aria-hidden style={{ width: 124, height: 88 }}>
        {FAN.map(({ id, turn, x, y }) => (
          <View key={id} style={{ position: 'absolute', left: x, top: y, transform: [{ rotate: turn }] }}>
            <Patch id={id} size={58} />
          </View>
        ))}
      </View>
    </Press>
  );
}

function Patch({ id, size }: { id: StyleId; size: number }) {
  const style = STYLES.find((s) => s.id === id)!;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 15,
        borderCurve: 'continuous',
        backgroundColor: style.cloth,
        borderWidth: 2.5,
        borderColor: '#FFFFFF',
        overflow: 'hidden',
        boxShadow: '0px 3px 0px rgba(74,50,3,0.28)',
      }}
    >
      <Scrap style={style} size={size - 5} />
    </View>
  );
}

/** Рядок «Вишивка» в налаштуваннях: клаптик показує, чим вишито зараз. */
export function EmbroideryRow() {
  const id = useStore((s) => s.settings.embroidery);
  const style = useMemo(() => STYLES.find((s) => s.id === id) ?? STYLES[0], [id]);
  return (
    <Row
      lead={
        <View
          aria-hidden
          style={{ width: 36, height: 36, borderRadius: 11, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: style.cloth }}
        >
          <Scrap style={style} size={36} />
        </View>
      }
      title="Вишивка"
      subtitle={style.title}
      onPress={() => router.push('/embroidery')}
    />
  );
}
