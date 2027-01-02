import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { T } from '@/components/text';
import { Line } from '@/features/found/line';
import type { Origin } from '@/features/found/target';
import { Trail } from '@/features/timeline/trail';
import { PHOTOS } from '@/lib/photos';
import { useWidth } from '@/lib/width';
import { useLayout, useTheme } from '@/theme';

/** Бібліотека фото є лише в телефоні: у браузері обіцяємо тільки те, що працює. */
const sources = (): { origin: Origin; icon: 'images' | 'map-trifold'; label: string }[] => [
  ...(PHOTOS ? [{ origin: 'photos', icon: 'images', label: 'Знайти у фото' } as const] : []),
  { origin: 'timeline', icon: 'map-trifold', label: 'Взяти з Google Карт' },
];

type Props = { onFind: (origin: Origin) => void };

/** Поїздки можна не згадувати. Що саме читаємо, кажемо тут, до дотику: далі одразу спитає телефон. */
export function FindCard({ onFind }: Props) {
  const theme = useTheme();
  const { content } = useLayout();
  const [width, onLayout] = useWidth(Math.min(content, 560) - 3);
  const c = theme.field.go;
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      <View onLayout={onLayout} style={{ backgroundColor: c.bg, paddingTop: 12, paddingBottom: PHOTOS ? 0 : 12 }}>
        {PHOTOS ? <Line width={width} ink={c.ink} size={46} /> : <Trail width={width} ink={c.ink} size={42} />}
      </View>
      <View style={{ padding: 16, gap: 12 }}>
        <T>
          {PHOTOS
            ? 'Клек складе поїздки зі знімків. Читаємо лише місце й час, самих фото не відкриваємо, з телефона нічого не йде.'
            : 'Якщо Google Карти записували, де ти буваєш, Клек складе з цього поїздки.'}
        </T>
        <View style={{ gap: 10 }}>
          {sources().map(({ origin, icon, label }, i) => (
            <Button key={origin} kind={i ? 'secondary' : 'primary'} icon={icon} label={label} onPress={() => onFind(origin)} />
          ))}
        </View>
      </View>
    </Card>
  );
}

/** Те саме двома малими кнопками: поїздки вже є, і головні тепер вони. */
export function FindMore({ onFind }: Props) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {sources().map(({ origin, icon, label }) => (
        <Button key={origin} size="s" kind="secondary" icon={icon} label={label} onPress={() => onFind(origin)} />
      ))}
    </View>
  );
}
