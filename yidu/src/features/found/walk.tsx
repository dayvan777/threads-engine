import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brow } from '@/components/brow';
import { Button } from '@/components/button';
import { Road } from '@/components/road';
import { Bar, MAX } from '@/components/sky-page';
import { T } from '@/components/text';
import { country, type CountryCode } from '@/data/countries';
import { type Day, yearMonth } from '@/lib/dates';
import { capitalize, MONTHS } from '@/lib/uk';
import { useLayout, useTheme } from '@/theme';
import { Falling, SIDE, Thread } from './line';
import type { Origin } from './target';
import { WORDS } from './words';

const GAP = 8;

type Props = {
  origin: Origin;
  /** До якого дня дійшли. Поки файл не відкрився, його немає. */
  day: Day | null;
  done: number;
  /** Країни в тому порядку, у якому знайшлись. */
  lands: readonly CountryCode[];
  /** Дивимось на роки назад: країн буде багато, тож нашивки одразу менші. */
  deep: boolean;
  badge: boolean;
  stop: string;
  onStop: () => void;
  onBack: () => void;
};

/** Пошук: Клек іде дорогою, нитка лягає, а знайдені країни падають нашивками. */
export function Walk({ origin, day, done, lands, deep, badge, stop, onStop, onBack }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  const { width, height } = useWindowDimensions();
  const c = theme.field.go;
  const scene = theme.scene.go;
  const inner = Math.min(width - gutter * 2 - 8, MAX - 8);
  const patch = height < 720 ? 52 : lands.length > 20 ? 50 : deep || lands.length > 9 ? 62 : 88;
  // Сітка рівна й від лівого краю: нова нашивка не посуває решту.
  const cols = Math.floor((inner + GAP) / (patch + SIDE + GAP));
  const last = lands.at(-1);
  const when = day === null ? null : yearMonth(day);
  return (
    <View role="main" style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 8, overflow: 'hidden' }}>
      <View style={{ width: '100%', maxWidth: MAX, marginHorizontal: 'auto', paddingHorizontal: gutter + 4, gap: 14, zIndex: 1 }}>
        <Bar badge={badge} onBack={onBack} />
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Шукаємо поїздки"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(done * 100)}
          style={{ gap: 10 }}
        >
          <T v="lead" color={c.ink}>
            {WORDS[origin].walk}
          </T>
          <T v="title" color={c.ink}>
            {when ? `${capitalize(MONTHS[when.month - 1])} ${when.year}` : 'Відкриваємо файл'}
          </T>
          <Thread done={done} width={inner} ink={c.ink} faint={c.line} />
        </View>
      </View>
      <View
        style={{
          flex: 1,
          width: cols * (patch + SIDE + GAP) - GAP,
          marginHorizontal: 'auto',
          paddingTop: 20,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignContent: 'flex-start',
          gap: GAP,
          zIndex: 1,
        }}
      >
        {lands.map((code) => (
          <Falling key={code} code={code} size={patch} ink={c.ink} />
        ))}
      </View>
      {/* Для VoiceOver: нову країну чути, щойно вона знайшлась. */}
      <View accessibilityLiveRegion="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
        <T>{last ? country(last).name : ''}</T>
      </View>
      <Road
        width={width}
        colors={scene}
        walking={done < 1}
        mood={done < 1 ? 'ok' : 'happy'}
        cheer={lands.length}
        size={height < 720 ? 92 : 124}
        land={height < 720 ? 92 : 150}
      />
      <View
        style={{ backgroundColor: scene.road, paddingHorizontal: gutter, paddingTop: 4, paddingBottom: Math.max(insets.bottom, 16) + 4 }}
      >
        <View style={{ width: '100%', maxWidth: MAX, marginHorizontal: 'auto' }}>
          <Button on={c} kind="secondary" label={stop} onPress={onStop} />
        </View>
      </View>
      <Brow sky={c} />
    </View>
  );
}
